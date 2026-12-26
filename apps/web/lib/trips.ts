import type { TripIndexEntry, TripPackage, TripPhoto, TripStats, TripVideo } from "@/data/trips";
import { decodeLine, type Bounds, type LonLat } from "@/lib/fieldMap";

const M_PER_MILE = 1609.344;
const FT_PER_M = 3.28084;

export const tripPath = (slug: string) => `/about/visual-gallery/trips/${slug}`;
export const tripFileUrl = (slug: string, file: string) => `/content/trips/${slug}/${file}`;

export const feet = (metres: number) => `${Math.round(metres * FT_PER_M).toLocaleString("en-US")} ft`;
export const miles = (metres: number) => `${(metres / M_PER_MILE).toFixed(1)} mi`;

function duration(minutes: number): string {
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  return [hours ? `${hours} h` : "", rest || !hours ? `${rest} min` : ""].filter(Boolean).join(" ");
}

export function tripFacts(type: TripPackage["type"], stats: TripStats): { label: string; value: string }[] {
  const facts = [{ label: "Distance", value: miles(stats.distanceM) }];
  if (stats.durationMin !== undefined) facts.push({ label: "Total time", value: duration(stats.durationMin) });
  if (stats.movingMin !== undefined) facts.push({ label: "Moving time", value: duration(stats.movingMin) });
  if (stats.climbM !== undefined) facts.push({ label: "Climb", value: feet(stats.climbM) });
  if (stats.highestM !== undefined) {
    facts.push({ label: type === "flight" ? "Highest above take-off" : "Highest point", value: feet(stats.highestM) });
  }
  return facts;
}

/** "12 photos · 1 video", leaving out what the trip does not have. */
export function mediaCount({ photoCount, videoCount }: Pick<TripIndexEntry, "photoCount" | "videoCount">): string {
  const count = (n: number, word: string) => (n ? `${n} ${word}${n === 1 ? "" : "s"}` : "");
  return [count(photoCount, "photo"), count(videoCount, "video")].filter(Boolean).join(" · ");
}

export type TripMedia = { id: string; label: string } & (({ kind: "photo" } & TripPhoto) | ({ kind: "video" } & TripVideo));
export type PlacedMedia = TripMedia & { lat: number; lon: number };
export type MediaFilter = "all" | TripMedia["kind"];

export function tripMedia(trip: TripPackage): TripMedia[] {
  return [
    ...trip.photos.map((photo, i) => ({
      ...photo,
      kind: "photo" as const,
      id: `photo-${i + 1}`,
      label: photo.caption ?? `Photo ${i + 1}`,
    })),
    ...(trip.videos ?? []).map((video, i) => ({
      ...video,
      kind: "video" as const,
      id: `video-${i + 1}`,
      label: video.caption ?? `Video ${i + 1}`,
    })),
  ];
}

export const mediaThumb = (media: TripMedia) => (media.kind === "photo" ? media.thumb : media.poster);

export const isPlaced = (media: TripMedia): media is PlacedMedia => media.lat !== undefined && media.lon !== undefined;

export function tripBounds(lines: readonly LonLat[][], media: readonly PlacedMedia[]): Bounds | null {
  const points = [...lines.flat(), ...media.map((m): LonLat => [m.lon, m.lat])];
  if (!points.length) return null;
  const lons = points.map((p) => p[0]);
  const lats = points.map((p) => p[1]);
  return [Math.min(...lons), Math.min(...lats), Math.max(...lons), Math.max(...lats)];
}

/** Puts items that would overlap on screen together, so each one can still be opened. */
export function groupNearby<T>(items: readonly { item: T; x: number; y: number }[], distance: number): T[][] {
  const groups: { x: number; y: number; items: T[] }[] = [];
  for (const { item, x, y } of items) {
    const near = groups.find((group) => Math.hypot(group.x - x, group.y - y) < distance);
    if (near) near.items.push(item);
    else groups.push({ x, y, items: [item] });
  }
  return groups.map((group) => group.items);
}

export interface HeightPoint {
  /** Metres along the parts of the route that are shown. */
  distanceM: number;
  heightM: number;
  at: LonLat;
}

function metresBetween([lonA, latA]: LonLat, [lonB, latB]: LonLat): number {
  const rad = Math.PI / 180;
  const x = (lonB - lonA) * rad * Math.cos(((latA + latB) / 2) * rad);
  return Math.hypot(x, (latB - latA) * rad) * 6_371_000;
}

/** Heights along each shown part of the route. A hidden part between two adds no distance. */
export function heightProfile(route: TripPackage["route"]): HeightPoint[][] {
  if (!route.heights) return [];
  let distanceM = 0;
  return route.lines.map((line, i) =>
    decodeLine(line).flatMap((at, j, points) => {
      if (j > 0) distanceM += metresBetween(points[j - 1], at);
      const heightM = route.heights?.lines[i]?.[j];
      return heightM === undefined ? [] : [{ distanceM, heightM, at }];
    }),
  );
}
