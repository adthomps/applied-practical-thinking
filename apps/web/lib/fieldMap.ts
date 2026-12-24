import type { FieldItem, FieldMapLayer, FieldPlace, FieldRoute } from "@/data/fieldMap";

export type LonLat = [lon: number, lat: number];
export type Bounds = [west: number, south: number, east: number, north: number];

const ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_";

/**
 * Decodes a line stored as latitude/longitude steps of 0.00001 degrees. It is the encoded
 * polyline format with a base64url alphabet, so it holds no backslashes or quotes.
 */
export function decodeLine(encoded: string): LonLat[] {
  const points: LonLat[] = [];
  let lat = 0;
  let lon = 0;
  let index = 0;
  const step = () => {
    let value = 0;
    let shift = 0;
    let chunk: number;
    do {
      chunk = ALPHABET.indexOf(encoded[index++] ?? "");
      if (chunk < 0) throw new Error("Invalid route line");
      value |= (chunk & 31) << shift;
      shift += 5;
    } while (chunk >= 32);
    return value & 1 ? ~(value >> 1) : value >> 1;
  };
  while (index < encoded.length) {
    lat += step();
    lon += step();
    points.push([lon / 1e5, lat / 1e5]);
  }
  return points;
}

export const isRoute = (item: FieldItem): item is FieldRoute => item.layer === "hike";

export function itemPoints(item: FieldItem): LonLat[] {
  return isRoute(item) ? item.lines.flatMap(decodeLine) : [[item.lon, item.lat]];
}

export function boundsOf(items: readonly FieldItem[]): Bounds | null {
  const points = items.flatMap(itemPoints);
  if (!points.length) return null;
  const lons = points.map((p) => p[0]);
  const lats = points.map((p) => p[1]);
  return [Math.min(...lons), Math.min(...lats), Math.max(...lons), Math.max(...lats)];
}

export function routesGeoJson(routes: readonly FieldRoute[]) {
  return {
    type: "FeatureCollection" as const,
    features: routes.map((route) => ({
      type: "Feature" as const,
      properties: { id: route.id },
      geometry: { type: "MultiLineString" as const, coordinates: route.lines.map(decodeLine) },
    })),
  };
}

export function placesGeoJson(places: readonly FieldPlace[]) {
  return {
    type: "FeatureCollection" as const,
    features: places.map((place) => ({
      type: "Feature" as const,
      properties: { id: place.id, layer: place.layer },
      geometry: { type: "Point" as const, coordinates: [place.lon, place.lat] as LonLat },
    })),
  };
}

export function visibleItems<T extends FieldItem>(
  items: readonly T[],
  layers: ReadonlySet<FieldMapLayer>,
): T[] {
  return items.filter((item) => layers.has(item.layer));
}

/** "2.6 mi · 509 ft climb · 1 h 41 min", with only the parts that are known. */
export function routeStats(route: FieldRoute): string {
  const parts: string[] = [];
  if (route.distanceMi !== undefined) parts.push(`${route.distanceMi.toFixed(1)} mi`);
  if (route.climbFt !== undefined) parts.push(`${route.climbFt.toLocaleString("en-US")} ft climb`);
  if (route.durationMin !== undefined) {
    const hours = Math.floor(route.durationMin / 60);
    const minutes = route.durationMin % 60;
    parts.push([hours ? `${hours} h` : "", minutes ? `${minutes} min` : ""].filter(Boolean).join(" "));
  }
  return parts.join(" · ");
}

/** "Dec 20, 2025". The date has no time zone, so it is formatted as UTC. */
export function routeDate(date: string): string {
  return new Date(`${date}T00:00:00Z`).toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  });
}

/** "220 70% 61%" (an APT token) as a colour the map renderer can parse. */
export function tokenColor(token: string): string {
  return `hsl(${token.trim().split(/\s+/).join(", ")})`;
}
