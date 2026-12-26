import { useEffect, useRef, useState } from "react";
import type { GeoJSONSource, Map as MapLibreMap, MapLayerMouseEvent } from "maplibre-gl";
import type { FieldItem, FieldPlace, FieldRoute } from "@/data/fieldMap";
import { boundsOf, placesGeoJson, routesGeoJson, tokenColor } from "@/lib/fieldMap";
import { createGalleryMap, type Basemap, type GalleryMap, type MapStatus } from "./galleryMap";
import { MapStatusNote } from "./MapStatusNote";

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
  const galleryMap = useRef<GalleryMap | null>(null);
  const mapRef = useRef<MapLibreMap | null>(null);
  const latest = useRef(props);
  latest.current = props;
  const [status, setStatus] = useState<MapStatus>("loading");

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
    const created = createGalleryMap({
      container: container.current,
      basemap: latest.current.basemap,
      bounds: boundsOf([...latest.current.routes, ...latest.current.places]),
      ownSources: ["routes", "places"],
      onStyle: draw,
      onStatus: setStatus,
    });
    if (!created) return;
    const { map } = created;
    galleryMap.current = created;
    mapRef.current = map;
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
      galleryMap.current = null;
      mapRef.current = null;
    };
    // The map is created once; later changes go through the effects below.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    galleryMap.current?.setBasemap(basemap);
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
      <MapStatusNote status={status} unsupported="This browser cannot show the map. The list has every route and spot." />
    </div>
  );
}
