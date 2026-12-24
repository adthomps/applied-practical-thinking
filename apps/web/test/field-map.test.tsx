import { readFileSync } from "node:fs";
import path from "node:path";
import { renderToString } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { FieldMap } from "@/components/apt/gallery/FieldMap";
import { fieldPlaces, fieldRoutes } from "@/data/fieldMap";
import { boundsOf, decodeLine, routeDate, routeStats, tokenColor, visibleItems } from "@/lib/fieldMap";

// The canvas needs WebGL, which the test environment does not have.
vi.mock("@/components/apt/gallery/FieldMapCanvas", () => ({ default: () => <div>canvas</div> }));

describe("field map data", () => {
  it("decodes the standard polyline example", () => {
    // Google's documented example, with each character moved to the base64url alphabet.
    const encoded = [..."_p~iF~ps|U_ulLnnqC_mqNvxq`@"]
      .map((c) => "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_"[c.charCodeAt(0) - 63])
      .join("");
    expect(decodeLine(encoded)).toEqual([[-120.2, 38.5], [-120.95, 40.7], [-126.453, 43.252]]);
    expect(() => decodeLine("!")).toThrow();
  });

  it("keeps every item in the Coachella Valley with a unique id", () => {
    const items = [...fieldRoutes, ...fieldPlaces];
    expect(new Set(items.map((i) => i.id)).size).toBe(items.length);
    const [west, south, east, north] = boundsOf(items)!;
    expect(west).toBeGreaterThan(-116.45);
    expect(east).toBeLessThan(-116.25);
    expect(south).toBeGreaterThan(33.6);
    expect(north).toBeLessThan(33.75);
  });

  it("publishes no wildlife sightings", () => {
    expect(JSON.stringify([fieldRoutes, fieldPlaces])).not.toMatch(/sheep|sighting/i);
  });

  it("formats details, leaving out what is unknown", () => {
    expect(routeStats(fieldRoutes.find((r) => r.id === "ridge-trail-may-2026")!)).toBe("2.6 mi · 509 ft climb · 1 h 41 min");
    expect(routeStats(fieldRoutes.find((r) => r.id === "living-desert-loop")!)).toBe("");
    expect(routeDate("2025-12-20")).toBe("Dec 20, 2025");
    expect(tokenColor(" 220 70% 61%")).toBe("hsl(220, 70%, 61%)");
    expect(visibleItems(fieldPlaces, new Set(["point"]))).toHaveLength(8);
  });
});

it("lists every route and spot as text beside the map", () => {
  const html = renderToString(<FieldMap />);
  for (const item of [...fieldRoutes, ...fieldPlaces]) expect(html).toContain(item.title);
});

it("loads no Google frame and allows the map hosts", () => {
  const headers = readFileSync(path.resolve(__dirname, "../public/_headers"), "utf8");
  expect(headers).not.toContain("google.com");
  expect(headers).toMatch(/connect-src[^;]*tiles\.openfreemap\.org https:\/\/basemap\.nationalmap\.gov/);
});
