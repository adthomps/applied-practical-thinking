import { lazy, Suspense, useMemo, useState } from "react";
import { ExternalLink } from "lucide-react";
import { cn } from "@/lib/utils";
import { fieldPlaces, fieldRoutes, type FieldItem, type FieldMapLayer } from "@/data/fieldMap";
import { isRoute, routeDate, routeStats, visibleItems } from "@/lib/fieldMap";
import type { Basemap } from "./FieldMapCanvas";

// The map library is large, so it loads only when the Maps tab is opened.
const FieldMapCanvas = lazy(() => import("./FieldMapCanvas"));

const LAYERS: { id: FieldMapLayer; label: string; swatch: string }[] = [
  { id: "hike", label: "Hikes", swatch: "h-1 w-4 rounded-full bg-success" },
  { id: "flight", label: "Drone spots", swatch: "h-2.5 w-2.5 rounded-full bg-[hsl(var(--chart-5))]" },
  { id: "point", label: "Key points", swatch: "h-2.5 w-2.5 rounded-full bg-warning" },
];

const BASEMAPS: { id: Basemap; label: string }[] = [
  { id: "dark", label: "Dark" },
  { id: "satellite", label: "Satellite" },
  { id: "topo", label: "Topographic" },
];

const ITEMS: FieldItem[] = [...fieldRoutes, ...fieldPlaces];

const FOCUS = "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring";

function ItemDetails({ item }: { item: FieldItem }) {
  if (isRoute(item)) {
    const stats = routeStats(item);
    return (
      <>
        <span className="block">{[item.location, item.date && routeDate(item.date)].filter(Boolean).join(" · ")}</span>
        {stats && <span className="block">{stats}</span>}
      </>
    );
  }
  return (
    <>
      <span className="block">{item.location}</span>
      {item.note && <span className="block">{item.note}</span>}
    </>
  );
}

export function FieldMap() {
  const [layers, setLayers] = useState<ReadonlySet<FieldMapLayer>>(new Set(LAYERS.map((l) => l.id)));
  const [basemap, setBasemap] = useState<Basemap>("dark");
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const routes = useMemo(() => visibleItems(fieldRoutes, layers), [layers]);
  const places = useMemo(() => visibleItems(fieldPlaces, layers), [layers]);
  const selected = useMemo(
    () => [...routes, ...places].find((item) => item.id === selectedId) ?? null,
    [routes, places, selectedId],
  );

  const toggleLayer = (id: FieldMapLayer) => {
    const next = new Set(layers);
    if (!next.delete(id)) next.add(id);
    setLayers(next);
  };

  return (
    <div className="overflow-hidden rounded-lg border border-border bg-card">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border p-3">
        <div role="group" aria-label="Show on map" className="flex flex-wrap gap-2">
          {LAYERS.map((layer) => {
            const on = layers.has(layer.id);
            return (
              <button
                key={layer.id}
                type="button"
                aria-pressed={on}
                onClick={() => toggleLayer(layer.id)}
                className={cn(
                  "inline-flex min-h-9 items-center gap-2 rounded-md border border-border px-3 text-sm font-medium transition-colors",
                  FOCUS,
                  on ? "bg-background text-foreground" : "text-muted-foreground line-through hover:text-foreground",
                )}
              >
                <span aria-hidden className={cn(layer.swatch, !on && "opacity-40")} />
                {layer.label} ({ITEMS.filter((item) => item.layer === layer.id).length})
              </button>
            );
          })}
        </div>
        <div role="group" aria-label="Map style" className="flex rounded-md border border-border bg-muted/40 p-1">
          {BASEMAPS.map((option) => (
            <button
              key={option.id}
              type="button"
              aria-pressed={basemap === option.id}
              onClick={() => setBasemap(option.id)}
              className={cn(
                "min-h-7 rounded px-3 text-sm font-medium transition-colors",
                FOCUS,
                basemap === option.id ? "bg-background text-foreground" : "text-muted-foreground hover:text-foreground",
              )}
            >
              {option.label}
            </button>
          ))}
        </div>
      </div>

      <div className="grid lg:grid-cols-[minmax(0,1fr)_20rem]">
        <div className="h-[24rem] bg-muted/50 lg:h-[36rem]">
          <Suspense fallback={<p role="status" className="p-4 text-sm text-muted-foreground">Loading map…</p>}>
            <FieldMapCanvas
              routes={routes}
              places={places}
              selected={selected}
              basemap={basemap}
              onSelect={setSelectedId}
            />
          </Suspense>
        </div>

        <div className="flex max-h-[24rem] flex-col border-t border-border lg:h-[36rem] lg:max-h-none lg:border-l lg:border-t-0">
          {selected && (
            <div aria-live="polite" className="border-b border-border p-4">
              <h3 className="font-semibold text-foreground">{selected.title}</h3>
              <div className="mt-1 text-sm text-muted-foreground">
                <ItemDetails item={selected} />
              </div>
              {!isRoute(selected) && selected.youtubeId && (
                <a
                  href={`https://www.youtube.com/watch?v=${selected.youtubeId}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={cn("mt-2 inline-flex items-center gap-1.5 rounded text-sm font-medium text-primary hover:underline", FOCUS)}
                >
                  Watch the flight
                  <ExternalLink aria-hidden className="h-3.5 w-3.5" />
                </a>
              )}
            </div>
          )}
          <div className="min-h-0 flex-1 overflow-y-auto p-2">
            {routes.length + places.length === 0 && (
              <p className="p-2 text-sm text-muted-foreground">Nothing is shown. Turn on hikes, drone spots or key points above.</p>
            )}
            {LAYERS.filter((layer) => layers.has(layer.id)).map((layer) => (
              <section key={layer.id} aria-label={layer.label} className="mb-3">
                <h4 className="px-2 py-1 text-sm font-semibold text-foreground">{layer.label}</h4>
                <ul>
                  {ITEMS.filter((item) => item.layer === layer.id).map((item) => (
                    <li key={item.id}>
                      <button
                        type="button"
                        aria-pressed={item.id === selectedId}
                        onClick={() => setSelectedId(item.id === selectedId ? null : item.id)}
                        className={cn(
                          "w-full rounded-md px-2 py-1.5 text-left text-sm transition-colors",
                          FOCUS,
                          item.id === selectedId ? "bg-accent text-accent-foreground" : "text-muted-foreground hover:bg-accent/50 hover:text-foreground",
                        )}
                      >
                        {item.title}
                        {isRoute(item) && item.date && <span className="block text-xs text-muted-foreground">{routeDate(item.date)}</span>}
                      </button>
                    </li>
                  ))}
                </ul>
              </section>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
