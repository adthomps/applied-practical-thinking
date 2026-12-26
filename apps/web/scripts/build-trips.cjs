#!/usr/bin/env node
// Checks the trips in content/trips (folders exported by APT Media Manager), copies their files
// to public/content/trips and writes data/trips-index.json. A trip with a problem stops the build,
// so the site that is already live stays up instead of losing the trip.
const fs = require('fs');
const path = require('path');

const TRIPS_ROOT = path.join(__dirname, '../content/trips');
const PUBLIC_TRIPS_ROOT = path.join(__dirname, '../public/content/trips');
const INDEX_PATH = path.join(__dirname, '../data/trips-index.json');
// Cloudflare Pages refuses a deployment that has a larger file.
const MAX_BYTES = 25 * 1024 * 1024;

const FOLDER_NAME = /^[a-z0-9][a-z0-9-]{0,79}$/;
const PHOTO_FILE = /^photos\/[a-z0-9-]+\.jpg$/;
const VIDEO_FILE = /^videos\/[a-z0-9-]+\.mp4$/;
const POSTER_FILE = /^videos\/[a-z0-9-]+\.jpg$/;

/** True when a JPEG has an EXIF or XMP block, which can hold the place and time it was taken. */
function jpegHasCameraDetails(bytes) {
  let at = 2;
  while (at + 4 <= bytes.length && bytes[at] === 0xff) {
    const marker = bytes[at + 1];
    if (marker === 0xda) return false;
    if (marker === 0xe1) return true;
    at += 2 + bytes.readUInt16BE(at + 2);
  }
  return false;
}

/** True when an MP4 has the location that phones and drones write. */
function videoHasLocation(bytes) {
  if (bytes.includes('com.apple.quicktime.location')) return true;
  const tag = Buffer.from([0xa9, 0x78, 0x79, 0x7a]); // "©xyz", then 4 bytes, then "+33.6..."
  for (let at = bytes.indexOf(tag); at >= 0; at = bytes.indexOf(tag, at + 1)) {
    if (/^[+-]\d/.test(bytes.toString('latin1', at + 8, at + 10))) return true;
  }
  return false;
}

function isJpeg(bytes) {
  return bytes[0] === 0xff && bytes[1] === 0xd8;
}

/** The media files a trip lists, or an error naming the first one that is not allowed. */
function listedFiles(trip) {
  const files = [];
  const add = (file, pattern) => {
    if (typeof file !== 'string' || !pattern.test(file)) throw new Error(`trip.json lists an unexpected file: ${file}`);
    files.push(file);
  };
  for (const photo of trip.photos) {
    add(photo.file, PHOTO_FILE);
    add(photo.thumb, PHOTO_FILE);
  }
  for (const video of trip.videos ?? []) {
    add(video.file, VIDEO_FILE);
    if (video.poster !== undefined) add(video.poster, POSTER_FILE);
  }
  return [...new Set(files)];
}

function readTrip(folder) {
  const name = path.basename(folder);
  if (!FOLDER_NAME.test(name)) throw new Error('the folder name may only have lower-case letters, digits and hyphens');
  const tripPath = path.join(folder, 'trip.json');
  if (!fs.existsSync(tripPath)) throw new Error('trip.json is missing');
  const trip = JSON.parse(fs.readFileSync(tripPath, 'utf8'));
  if (trip.format !== 'apt-trip' || trip.version !== 1) throw new Error('trip.json is not a version 1 apt-trip file');
  if (trip.type !== 'hike' && trip.type !== 'flight') throw new Error(`unknown trip type: ${trip.type}`);
  if (!trip.title || !Number.isFinite(trip.stats?.distanceM)) throw new Error('trip.json has no title or distance');
  if (trip.date !== undefined && !/^\d{4}-\d{2}-\d{2}$/.test(trip.date)) throw new Error(`invalid date: ${trip.date}`);
  if (!Array.isArray(trip.route?.lines) || !Array.isArray(trip.photos)) throw new Error('trip.json has no route or photos');

  const files = listedFiles(trip);
  for (const file of files) {
    const filePath = path.join(folder, file);
    if (!fs.existsSync(filePath)) throw new Error(`${file} is missing`);
    const bytes = fs.readFileSync(filePath);
    if (bytes.length > MAX_BYTES) throw new Error(`${file} is larger than 25 MiB, which Cloudflare Pages refuses`);
    if (file.endsWith('.jpg') && !isJpeg(bytes)) throw new Error(`${file} is not a JPEG`);
    if (file.endsWith('.jpg') ? jpegHasCameraDetails(bytes) : videoHasLocation(bytes)) {
      throw new Error(`${file} still holds camera details, such as where it was taken. Export the trip again`);
    }
  }
  return { slug: name, folder, trip, files };
}

function subfolders(root) {
  if (!fs.existsSync(root)) return [];
  return fs
    .readdirSync(root, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => path.join(root, entry.name));
}

/** Every trip folder. An export of several trips is a folder with map.json and one folder per trip. */
function tripFolders(root) {
  return subfolders(root).flatMap((folder) =>
    fs.existsSync(path.join(folder, 'map.json'))
      ? subfolders(folder).filter((inner) => fs.existsSync(path.join(inner, 'trip.json')))
      : [folder],
  );
}

function toIndexEntry({ slug, trip }) {
  const videos = trip.videos ?? [];
  return {
    slug,
    type: trip.type,
    title: trip.title,
    date: trip.date,
    place: trip.place,
    story: trip.story,
    stats: trip.stats,
    cover: trip.photos[0]?.thumb ?? videos.find((video) => video.poster)?.poster,
    photoCount: trip.photos.length,
    videoCount: videos.length,
  };
}

function buildTrips({ tripsRoot = TRIPS_ROOT, publicRoot = PUBLIC_TRIPS_ROOT, indexPath = INDEX_PATH } = {}) {
  const trips = [];
  const problems = [];
  for (const folder of tripFolders(tripsRoot)) {
    try {
      const trip = readTrip(folder);
      if (trips.some((other) => other.slug === trip.slug)) throw new Error('another trip has the same folder name');
      trips.push(trip);
    } catch (error) {
      problems.push(`- content/trips/${path.relative(tripsRoot, folder).replace(/\\/g, '/')}: ${error.message}`);
    }
  }
  if (problems.length > 0) throw new Error(`These trips cannot be published:\n${problems.join('\n')}`);

  // Rebuilt from nothing, so a removed trip or photo does not stay public.
  fs.rmSync(publicRoot, { recursive: true, force: true });
  for (const { slug, folder, files } of trips) {
    for (const file of ['trip.json', ...files]) {
      const target = path.join(publicRoot, slug, file);
      fs.mkdirSync(path.dirname(target), { recursive: true });
      fs.copyFileSync(path.join(folder, file), target);
    }
  }

  // Newest first; trips without a date go last.
  const index = trips
    .map(toIndexEntry)
    .sort((a, b) => (b.date ?? '').localeCompare(a.date ?? '') || a.slug.localeCompare(b.slug));
  fs.writeFileSync(indexPath, `${JSON.stringify(index, null, 2)}\n`);
  return index;
}

if (require.main === module) {
  try {
    console.log(`Published ${buildTrips().length} trip(s)`);
  } catch (error) {
    console.error(error.message);
    process.exit(1);
  }
}

module.exports = { buildTrips };
