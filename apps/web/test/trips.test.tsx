import { createRequire } from "module";
import fs from "fs";
import os from "os";
import path from "path";
import { renderToString } from "react-dom/server";
import { StaticRouter } from "react-router-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { TripExplorer } from "@/components/apt/gallery/TripExplorer";
import { TripList } from "@/components/apt/gallery/TripList";
import type { TripPackage } from "@/data/trips";
import { groupNearby, heightProfile, tripFacts } from "@/lib/trips";

// The canvas needs WebGL, which the test environment does not have.
vi.mock("@/components/apt/gallery/TripMapCanvas", () => ({ default: () => <div>canvas</div> }));

const require = createRequire(import.meta.url);
const { buildTrips } = require("../scripts/build-trips.cjs");

/** A made-up trip: Google's documented polyline example in the base64url alphabet. */
const LINE = [..."_p~iF~ps|U_ulLnnqC_mqNvxq`@"]
  .map((c) => "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_"[c.charCodeAt(0) - 63])
  .join("");
const trip: TripPackage = {
  format: "apt-trip",
  version: 1,
  type: "hike",
  title: "Example Loop",
  date: "2026-03-14",
  stats: { distanceM: 8046.72, durationMin: 120, climbM: 100 },
  route: { partial: true, lines: [LINE], heights: { above: "sea", lines: [[100, 200, 150]] } },
  photos: [
    { file: "photos/01.jpg", thumb: "photos/01-small.jpg", caption: "At the top", lat: 38.5, lon: -120.2 },
    { file: "photos/03.jpg", thumb: "photos/03-small.jpg" },
  ],
  videos: [{ file: "videos/01.mp4", poster: "videos/01.jpg" }],
};

const JPEG = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0, 4, 0, 0, 0xff, 0xda]);
const JPEG_WITH_EXIF = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0, 4, 0, 0, 0xff, 0xe1, 0, 4, 0, 0, 0xff, 0xda]);

describe("build-trips", () => {
  let root: string;
  let paths: { tripsRoot: string; publicRoot: string; indexPath: string };

  const write = (file: string, bytes: Buffer | string) => {
    const target = path.join(paths.tripsRoot, file);
    fs.mkdirSync(path.dirname(target), { recursive: true });
    fs.writeFileSync(target, bytes);
  };
  const addTrip = (folder: string, content: object = trip) => {
    write(`${folder}/trip.json`, JSON.stringify(content));
    for (const file of ["photos/01.jpg", "photos/01-small.jpg", "photos/03.jpg", "photos/03-small.jpg", "videos/01.jpg"]) {
      write(`${folder}/${file}`, JPEG);
    }
    write(`${folder}/videos/01.mp4`, "video");
    write(`${folder}/index.html`, "stand-alone page");
  };

  beforeEach(() => {
    root = fs.mkdtempSync(path.join(os.tmpdir(), "apt-trips-"));
    paths = { tripsRoot: path.join(root, "trips"), publicRoot: path.join(root, "public"), indexPath: path.join(root, "index.json") };
    fs.mkdirSync(paths.tripsRoot);
    return () => fs.rmSync(root, { recursive: true, force: true });
  });

  it("publishes listed files only and lists the newest trip first", () => {
    addTrip("older");
    addTrip("newer", { ...trip, date: "2026-04-01" });
    const index = buildTrips(paths);
    expect(index.map((entry: { slug: string }) => entry.slug)).toEqual(["newer", "older"]);
    expect(index[0]).toMatchObject({ cover: "photos/01-small.jpg", photoCount: 2, videoCount: 1 });
    expect(fs.existsSync(path.join(paths.publicRoot, "older/photos/03.jpg"))).toBe(true);
    expect(fs.existsSync(path.join(paths.publicRoot, "older/index.html"))).toBe(false);

    fs.rmSync(path.join(paths.tripsRoot, "older"), { recursive: true });
    buildTrips(paths);
    expect(fs.existsSync(path.join(paths.publicRoot, "older"))).toBe(false);
  });

  it("reads each trip of a several-trips export", () => {
    write("spring/map.json", "{}");
    addTrip("spring/one");
    addTrip("spring/two");
    expect(buildTrips(paths)).toHaveLength(2);
    addTrip("one");
    expect(() => buildTrips(paths)).toThrow(/same folder name/);
  });

  it.each<[string, () => void, RegExp]>([
    ["camera details in a photo", () => write("a/photos/01.jpg", JPEG_WITH_EXIF), /photos\/01\.jpg still holds camera details/],
    ["a place in a video", () => write("a/videos/01.mp4", Buffer.from("..\xa9xyz\0\x12\x15\xc7+33.6-116.3/", "latin1")), /videos\/01\.mp4 still holds/],
    ["a missing photo", () => fs.rmSync(path.join(paths.tripsRoot, "a/photos/03.jpg")), /photos\/03\.jpg is missing/],
    ["a file over the host's limit", () => write("a/videos/01.mp4", Buffer.alloc(25 * 1024 * 1024 + 1)), /larger than 25 MiB/],
    ["a newer format", () => write("a/trip.json", JSON.stringify({ ...trip, version: 2 })), /version 1/],
    [
      "a path outside the trip",
      () => write("a/trip.json", JSON.stringify({ ...trip, photos: [{ file: "../x.jpg", thumb: "photos/01.jpg" }] })),
      /unexpected file/,
    ],
  ])("stops the build for %s and publishes nothing", (_name, spoil, message) => {
    addTrip("a");
    spoil();
    expect(() => buildTrips(paths)).toThrow(message);
    expect(fs.existsSync(paths.publicRoot)).toBe(false);
  });
});

describe("trip page", () => {
  it("groups icons that would overlap", () => {
    const at = (item: string, x: number) => ({ item, x, y: 0 });
    expect(groupNearby([at("a", 0), at("b", 100), at("c", 10)], 34)).toEqual([["a", "c"], ["b"]]);
  });

  it("adds no distance or height across a hidden part of the route", () => {
    const [first, second] = heightProfile({ partial: true, lines: [LINE, LINE], heights: { above: "sea", lines: [[1, 2, 3], [4, 5, 6]] } });
    expect(first.map((p) => p.heightM)).toEqual([1, 2, 3]);
    expect(second[0].distanceM).toBe(first[2].distanceM);
  });

  it("shows only the totals that are known", () => {
    expect(tripFacts("hike", trip.stats)).toEqual([
      { label: "Distance", value: "5.0 mi" },
      { label: "Total time", value: "2 h" },
      { label: "Climb", value: "328 ft" },
    ]);
  });

  it("offers the media filter and explains what is left out", () => {
    const html = renderToString(<TripExplorer slug="example" trip={trip} />).replace(/<!-- -->/g, "");
    expect(html).toContain("Photos (2)");
    expect(html).toContain("Videos (1)");
    expect(html).toContain("Parts of the route are left out for privacy");
    expect(html).toContain("2 of 3 below are not on the map");
    expect(html).toContain("/content/trips/example/photos/01-small.jpg");
  });

  it("links each trip, and shows nothing when there are none", () => {
    const entry = { slug: "example", type: "hike" as const, title: "Example Loop", stats: trip.stats, photoCount: 1, videoCount: 0 };
    const html = renderToString(<StaticRouter location="/"><TripList trips={[entry]} /></StaticRouter>);
    expect(html).toContain('href="/about/visual-gallery/trips/example"');
    expect(html).toContain("1 photo");
    expect(renderToString(<TripList trips={[]} />)).toBe("");
  });
});
