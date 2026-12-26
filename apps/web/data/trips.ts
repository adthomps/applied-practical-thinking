import tripsIndex from "./trips-index.json";

/** `trip.json` as APT Media Manager writes it (its src/domain/trip-share.ts), version 1. */
export interface TripPackage {
  format: "apt-trip";
  version: 1;
  type: "hike" | "flight";
  title: string;
  /** Day of the trip, yyyy-mm-dd. */
  date?: string;
  place?: string;
  story?: string;
  stats: TripStats;
  route: {
    /** Some of the route was left out for privacy. */
    partial: boolean;
    /** Encoded lines; see decodeLine in lib/fieldMap.ts. */
    lines: string[];
    /** Heights in metres for each point of each line. */
    heights?: { above: "sea" | "takeoff"; lines: number[][] };
  };
  photos: TripPhoto[];
  videos?: TripVideo[];
}

/** Totals of the whole trip, including the parts of the route left out. */
export interface TripStats {
  distanceM: number;
  durationMin?: number;
  movingMin?: number;
  climbM?: number;
  /** Above sea level on a hike, above take-off on a flight. */
  highestM?: number;
}

interface TripMediaFile {
  file: string;
  width?: number;
  height?: number;
  caption?: string;
  /** Left out when the place is private or not known. */
  lat?: number;
  lon?: number;
}

export interface TripPhoto extends TripMediaFile {
  thumb: string;
}

export interface TripVideo extends TripMediaFile {
  poster?: string;
  durationS?: number;
}

/** One trip in the generated index; see scripts/build-trips.cjs. */
export interface TripIndexEntry {
  slug: string;
  type: TripPackage["type"];
  title: string;
  date?: string;
  place?: string;
  story?: string;
  stats: TripStats;
  cover?: string;
  photoCount: number;
  videoCount: number;
}

export const trips = tripsIndex as TripIndexEntry[];
