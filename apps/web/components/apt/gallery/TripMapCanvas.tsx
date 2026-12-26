import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Camera, Play } from "lucide-react";
import maplibregl from "maplibre-gl";
import type { TripPackage } from "@/data/trips";
import { tokenColor, type LonLat } from "@/lib/fieldMap";
import { groupNearby, mediaCount, mediaThumb, tripBounds, tripFileUrl, type PlacedMedia } from "@/lib/trips";
import { createGalleryMap, type Basemap, type GalleryMap, type MapStatus } from "./galleryMap";
import { MapStatusNote } from "./MapStatusNote";

interface TripMapCanvasProps {
  slug: string;
  type: TripPackage["type"];
  lines: LonLat[][];
  media: PlacedMedia[];
  basemap: Basemap;
  /** A point of the route to mark, while the elevation chart is explored. */
  cursor: LonLat | null;
  /** Opens the photos and videos behind one icon. */
  onOpen: (items: PlacedMedia[]) => void;
}

interface Pin {
  items: PlacedMedia[];
  el: HTMLDivElement;
}

/** Icons closer than this on screen, in pixels, share one icon. */
const PIN_SPACING = 34;

function MediaPin({ slug, items, onOpen }: { slug: string; items: PlacedMedia[]; onOpen: (items: PlacedMedia[]) => void }) {
  const [first] = items;
  const Icon = items.every((item) => item.kind === "video") ? Play : Camera;
  const thumb = mediaThumb(first);
  const videoCount = items.filter((item) => item.kind === "video").length;
  const label =
    items.length > 1
      ? `Open ${mediaCount({ photoCount: items.length - videoCount, videoCount }).replace(" · ", " and ")} taken near here`
      : `Open ${first.kind}: ${first.label}`;
  return (
    <button
      type="button"
      aria-label={label}
      onClick={() => onOpen(items)}
      className="group relative flex h-8 w-8 items-center justify-center rounded-full border-2 border-background bg-primary text-primary-foreground shadow-elevation-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-foreground"
    >
      <Icon aria-hidden className="h-4 w-4" />
      {items.length > 1 && (
        <span className="absolute -right-2 -top-2 min-w-5 rounded-full border border-border bg-card px-1 text-center text-xs font-semibold text-foreground">
          {items.length}
        </span>
      )}
      {thumb && (
        <img
          src={tripFileUrl(slug, thumb)}
          alt=""
          loading="lazy"
          className="pointer-events-none absolute bottom-full mb-2 hidden w-36 max-w-none rounded-md border border-border group-hover:block group-focus-visible:block"
        />
      )}
    </button>
  );
}

export default function TripMapCanvas(props: TripMapCanvasProps) {
  const { slug, media, basemap, cursor, onOpen } = props;
  const container = useRef<HTMLDivElement>(null);
  const galleryMap = useRef<GalleryMap | null>(null);
  const cursorMarker = useRef<maplibregl.Marker | null>(null);
  const latest = useRef(props);
  latest.current = props;
  const [status, setStatus] = useState<MapStatus>("loading");
  const [pins, setPins] = useState<Pin[]>([]);

  const drawRoute = () => {
    const map = galleryMap.current?.map;
    const el = container.current;
    if (!map || !el || map.getSource("route")) return;
    const css = getComputedStyle(el);
    const color = (name: string) => tokenColor(css.getPropertyValue(name));
    const layout = { "line-join": "round", "line-cap": "round" } as const;
    map.addSource("route", {
      type: "geojson",
      data: {
        type: "Feature",
        properties: {},
        geometry: { type: "MultiLineString", coordinates: latest.current.lines },
      },
    });
    map.addLayer({ id: "route-casing", type: "line", source: "route", layout, paint: { "line-color": color("--background"), "line-width": 7, "line-opacity": 0.7 } });
    map.addLayer({ id: "route", type: "line", source: "route", layout, paint: { "line-color": color(latest.current.type === "flight" ? "--chart-5" : "--success"), "line-width": 4 } });
  };

  useEffect(() => {
    if (!container.current) return;
    galleryMap.current = createGalleryMap({
      container: container.current,
      basemap: latest.current.basemap,
      bounds: tripBounds(latest.current.lines, latest.current.media),
      ownSources: ["route"],
      onStyle: drawRoute,
      onStatus: setStatus,
    });
    return () => {
      galleryMap.current?.map.remove();
      galleryMap.current = null;
      cursorMarker.current = null;
    };
    // The map is created once for a trip; later changes go through the effects below.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    galleryMap.current?.setBasemap(basemap);
  }, [basemap]);

  // Photo and video icons. They are grouped again at each zoom, so close ones come apart.
  useEffect(() => {
    const map = galleryMap.current?.map;
    if (!map) return;
    let markers: maplibregl.Marker[] = [];
    const place = () => {
      markers.forEach((marker) => marker.remove());
      const onScreen = media.map((item) => ({ item, ...map.project([item.lon, item.lat]) }));
      const next = groupNearby<PlacedMedia>(onScreen, PIN_SPACING).map((items) => ({ items, el: document.createElement("div") }));
      markers = next.map(({ items, el }) => {
        const marker = new maplibregl.Marker({ element: el }).setLngLat([items[0].lon, items[0].lat]).addTo(map);
        // The button inside is the control, so the wrapper must not be announced as one too.
        el.removeAttribute("aria-label");
        el.removeAttribute("role");
        el.removeAttribute("tabindex");
        return marker;
      });
      setPins(next);
    };
    place();
    map.on("zoomend", place);
    map.on("resize", place);
    return () => {
      map.off("zoomend", place);
      map.off("resize", place);
      markers.forEach((marker) => marker.remove());
    };
  }, [media]);

  useEffect(() => {
    const map = galleryMap.current?.map;
    if (!map) return;
    if (!cursor) {
      cursorMarker.current?.remove();
      return;
    }
    if (!cursorMarker.current) {
      const el = document.createElement("div");
      el.className = "h-4 w-4 rounded-full border-2 border-background bg-foreground";
      cursorMarker.current = new maplibregl.Marker({ element: el });
    }
    cursorMarker.current.setLngLat(cursor).addTo(map);
  }, [cursor]);

  return (
    <div className="relative h-full w-full">
      <div ref={container} className="h-full w-full" data-testid="trip-map-canvas" />
      {pins.map(({ items, el }) => createPortal(<MediaPin slug={slug} items={items} onOpen={onOpen} />, el, items[0].id))}
      <MapStatusNote status={status} unsupported="This browser cannot show the map. The photos and videos are below." />
    </div>
  );
}
