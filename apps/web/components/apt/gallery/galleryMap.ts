import maplibregl from "maplibre-gl";
import type { StyleSpecification } from "maplibre-gl";
// The self-contained worker file, served as is. MapLibre 6 ships its worker as modules, which
// Vite 4 breaks when it bundles them ("e is not defined"), so this stays on version 5 for now.
import workerUrl from "maplibre-gl/dist/maplibre-gl-csp-worker.js?url";
import "maplibre-gl/dist/maplibre-gl.css";
import type { Bounds } from "@/lib/fieldMap";

maplibregl.setWorkerUrl(workerUrl);

export type Basemap = "dark" | "satellite" | "topo";
export type MapStatus = "loading" | "ready" | "background-failed" | "unsupported";

const usgs = (service: string): StyleSpecification => ({
  version: 8,
  sources: {
    base: {
      type: "raster",
      tiles: [
        `https://basemap.nationalmap.gov/arcgis/rest/services/${service}/MapServer/tile/{z}/{y}/{x}`,
      ],
      tileSize: 256,
      // The service has no tiles past 16; the map enlarges level 16 beyond that.
      maxzoom: 16,
      attribution: "Map: USGS The National Map",
    },
  },
  layers: [{ id: "base", type: "raster", source: "base" }],
});

const STYLES: Record<Basemap, string | StyleSpecification> = {
  dark: "https://tiles.openfreemap.org/styles/dark",
  satellite: usgs("USGSImageryOnly"),
  topo: usgs("USGSTopo"),
};

// Shown when a map background cannot load, so the routes and spots still appear.
const NO_BACKGROUND: StyleSpecification = { version: 8, sources: {}, layers: [] };

export interface GalleryMap {
  map: maplibregl.Map;
  setBasemap: (basemap: Basemap) => void;
}

interface GalleryMapOptions {
  container: HTMLElement;
  basemap: Basemap;
  bounds: Bounds | null;
  /** Sources drawn by the caller, whose tiles do not mean the background has loaded. */
  ownSources: readonly string[];
  /** Runs after each style change, which removes the caller's layers. */
  onStyle: () => void;
  onStatus: (update: (now: MapStatus) => MapStatus) => void;
}

/** The map shared by the gallery's field map and trip pages, or null when it cannot be shown. */
export function createGalleryMap(options: GalleryMapOptions): GalleryMap | null {
  const { container, bounds, ownSources, onStyle, onStatus } = options;
  let shown = options.basemap;
  let styleLoaded = false;
  let map: maplibregl.Map;
  try {
    map = new maplibregl.Map({
      container,
      style: STYLES[shown],
      bounds: bounds ?? undefined,
      fitBoundsOptions: { padding: 48, maxZoom: 15 },
      // The page keeps scrolling over the map; zooming needs Ctrl, two fingers or the buttons.
      cooperativeGestures: true,
      attributionControl: { compact: true },
    });
  } catch {
    onStatus(() => "unsupported");
    return null;
  }
  map.addControl(new maplibregl.NavigationControl({ showCompass: false }), "top-right");
  map.addControl(new maplibregl.FullscreenControl(), "top-right");
  map.addControl(new maplibregl.ScaleControl({ unit: "imperial" }), "bottom-left");
  map.on("style.load", () => {
    styleLoaded = true;
    onStyle();
    onStatus((now) => (now === "background-failed" ? now : "ready"));
  });
  map.on("error", () => {
    onStatus(() => "background-failed");
    if (styleLoaded) return;
    styleLoaded = true;
    map.setStyle(NO_BACKGROUND, { diff: false });
  });
  // One failed tile is not a failed map: clear the message once background tiles arrive.
  map.on("sourcedata", (event) => {
    if (event.tile && !ownSources.includes(event.sourceId)) onStatus(() => "ready");
  });
  return {
    map,
    setBasemap: (basemap) => {
      if (basemap === shown) return;
      shown = basemap;
      styleLoaded = false;
      onStatus(() => "loading");
      map.setStyle(STYLES[basemap], { diff: false });
    },
  };
}
