import { useEffect, useRef, useState } from "react";
import maplibregl from "maplibre-gl";
import type { GeoJSONSource, MapLayerMouseEvent, StyleSpecification } from "maplibre-gl";
// The self-contained worker file, served as is. MapLibre 6 ships its worker as modules, which
// Vite 4 breaks when it bundles them ("e is not defined"), so this stays on version 5 for now.
import workerUrl from "maplibre-gl/dist/maplibre-gl-csp-worker.js?url";
import "maplibre-gl/dist/maplibre-gl.css";
import type { FieldItem, FieldPlace, FieldRoute } from "@/data/fieldMap";
import { boundsOf, placesGeoJson, routesGeoJson, tokenColor } from "@/lib/fieldMap";

maplibregl.setWorkerUrl(workerUrl);

export type Basemap = "dark" | "satellite" | "topo";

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

interface FieldMapCanvasProps {
  routes: FieldRoute[];
  places: FieldPlace[];
  selected: FieldItem | null;
  basemap: Basemap;
  onSelect: (id: string | null) => void;
}

const HIT_LAYERS = ["places", "routes-hit"];

export default function FieldMapCanvas(props: FieldMapCanvasProps) {
  const { routes, places, selected, basemap } = props;
  const container = useRef<HTMLDivElement>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);
  const latest = useRef(props);
  latest.current = props;
  const shownBasemap = useRef(basemap);
  const styleLoaded = useRef(false);
  const [status, setStatus] = useState<"loading" | "ready" | "background-failed" | "unsupported">("loading");

  // Draws the current routes and places; the layers are added again after each style change.
  const draw = () => {
    const map = mapRef.current;
    const el = container.current;
    if (!map || !el || !map.getStyle()) return;
    const now = latest.current;
    const id = now.selected?.id ?? "";
    const routeData = routesGeoJson(now.routes);
    const placeData = placesGeoJson(now.places);
    const routeSource = map.getSource("routes") as GeoJSONSource | undefined;
    if (routeSource) {
      routeSource.setData(routeData);
      (map.getSource("places") as GeoJSONSource).setData(placeData);
    } else {
      const css = getComputedStyle(el);
      const color = (name: string) => tokenColor(css.getPropertyValue(name));
      const line = { "line-join": "round", "line-cap": "round" } as const;
      map.addSource("routes", { type: "geojson", data: routeData });
      map.addSource("places", { type: "geojson", data: placeData });
      map.addLayer({ id: "routes-casing", type: "line", source: "routes", layout: line, paint: { "line-color": color("--background"), "line-width": 6, "line-opacity": 0.7 } });
      map.addLayer({ id: "routes", type: "line", source: "routes", layout: line, paint: { "line-color": color("--success"), "line-width": 3 } });
      map.addLayer({ id: "routes-selected-casing", type: "line", source: "routes", layout: line, paint: { "line-color": color("--foreground"), "line-width": 9 } });
      map.addLayer({ id: "routes-selected", type: "line", source: "routes", layout: line, paint: { "line-color": color("--primary"), "line-width": 5 } });
      // A wide invisible line, so a thin route is easy to click or tap.
      map.addLayer({ id: "routes-hit", type: "line", source: "routes", layout: line, paint: { "line-color": color("--foreground"), "line-width": 18, "line-opacity": 0 } });
      map.addLayer({
        id: "places",
        type: "circle",
        source: "places",
        paint: {
          "circle-radius": 7,
          "circle-color": ["match", ["get", "layer"], "flight", color("--chart-5"), color("--warning")],
          "circle-stroke-color": color("--background"),
          "circle-stroke-width": 2,
        },
      });
      map.addLayer({
        id: "places-selected",
        type: "circle",
        source: "places",
        paint: { "circle-radius": 11, "circle-opacity": 0, "circle-stroke-color": color("--primary"), "circle-stroke-width": 4 },
      });
    }
    for (const layer of ["routes-selected-casing", "routes-selected", "places-selected"]) {
      map.setFilter(layer, ["==", ["get", "id"], id]);
    }
  };

  const frame = (animate: boolean) => {
    const map = mapRef.current;
    const now = latest.current;
    const bounds = boundsOf(now.selected ? [now.selected] : [...now.routes, ...now.places]);
    if (!map || !bounds) return;
    const still = !animate || window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    map.fitBounds(bounds, { padding: 48, maxZoom: 15, duration: still ? 0 : 600 });
  };

  useEffect(() => {
    if (!container.current) return;
    let map: maplibregl.Map;
    try {
      map = new maplibregl.Map({
        container: container.current,
        style: STYLES[latest.current.basemap],
        bounds: boundsOf([...latest.current.routes, ...latest.current.places]) ?? undefined,
        fitBoundsOptions: { padding: 48 },
        // The page keeps scrolling over the map; zooming needs Ctrl, two fingers or the buttons.
        cooperativeGestures: true,
        attributionControl: { compact: true },
      });
    } catch {
      setStatus("unsupported");
      return;
    }
    mapRef.current = map;
    map.addControl(new maplibregl.NavigationControl({ showCompass: false }), "top-right");
    map.addControl(new maplibregl.FullscreenControl(), "top-right");
    map.addControl(new maplibregl.ScaleControl({ unit: "imperial" }), "bottom-left");
    map.on("style.load", () => {
      styleLoaded.current = true;
      draw();
      setStatus((now) => (now === "background-failed" ? now : "ready"));
    });
    map.on("error", () => {
      setStatus("background-failed");
      if (styleLoaded.current) return;
      styleLoaded.current = true;
      map.setStyle(NO_BACKGROUND, { diff: false });
    });
    // One failed tile is not a failed map: clear the message once background tiles arrive.
    map.on("sourcedata", (event) => {
      if (event.tile && event.sourceId !== "routes" && event.sourceId !== "places") setStatus("ready");
    });
    map.on("click", (event: MapLayerMouseEvent) => {
      const hitLayers = HIT_LAYERS.filter((layer) => map.getLayer(layer));
      const hit = map.queryRenderedFeatures(event.point, { layers: hitLayers })[0];
      latest.current.onSelect(hit ? String(hit.properties.id) : null);
    });
    for (const layer of HIT_LAYERS) {
      map.on("mouseenter", layer, () => (map.getCanvas().style.cursor = "pointer"));
      map.on("mouseleave", layer, () => (map.getCanvas().style.cursor = ""));
    }
    return () => {
      map.remove();
      mapRef.current = null;
    };
    // The map is created once; later changes go through the effects below.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || shownBasemap.current === basemap) return;
    shownBasemap.current = basemap;
    styleLoaded.current = false;
    setStatus("loading");
    map.setStyle(STYLES[basemap], { diff: false });
  }, [basemap]);

  useEffect(() => {
    if (mapRef.current?.getSource("routes")) draw();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [routes, places, selected]);

  useEffect(() => {
    if (selected) frame(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selected]);

  return (
    <div className="relative h-full w-full">
      <div ref={container} className="h-full w-full" data-testid="field-map-canvas" />
      {status !== "ready" && (
        <p role="status" className="absolute left-3 top-3 max-w-[70%] rounded-md border border-border bg-card px-3 py-2 text-sm text-muted-foreground">
          {status === "loading" && "Loading map…"}
          {status === "background-failed" && "The map background did not load. Try another map style."}
          {status === "unsupported" && "This browser cannot show the map. The list has every route and spot."}
        </p>
      )}
    </div>
  );
}
