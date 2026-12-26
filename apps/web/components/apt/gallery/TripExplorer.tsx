import { lazy, Suspense, useMemo, useState } from "react";
import { Play } from "lucide-react";
import type { TripPackage } from "@/data/trips";
import { decodeLine, type LonLat } from "@/lib/fieldMap";
import { isPlaced, mediaThumb, tripFileUrl, tripMedia, type MediaFilter, type TripMedia } from "@/lib/trips";
import { cn } from "@/lib/utils";
import { BasemapPicker } from "./BasemapPicker";
import type { Basemap } from "./galleryMap";
import { TripElevation } from "./TripElevation";
import { TripViewer } from "./TripViewer";

// The map library is large, so the rest of the page does not wait for it.
const TripMapCanvas = lazy(() => import("./TripMapCanvas"));

const FOCUS = "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring";

/** A trip's map, elevation, photos and videos. One filter covers the map and the pictures below. */
export function TripExplorer({ slug, trip }: { slug: string; trip: TripPackage }) {
  const [filter, setFilter] = useState<MediaFilter>("all");
  const [basemap, setBasemap] = useState<Basemap>("dark");
  const [openId, setOpenId] = useState<string | null>(null);
  // What Previous and Next step through: everything shown, or only what one map icon holds.
  const [viewing, setViewing] = useState<TripMedia[]>([]);
  const [cursor, setCursor] = useState<LonLat | null>(null);

  const all = useMemo(() => tripMedia(trip), [trip]);
  const media = useMemo(() => all.filter((item) => filter === "all" || item.kind === filter), [all, filter]);
  const placed = useMemo(() => media.filter(isPlaced), [media]);
  const lines = useMemo(() => trip.route.lines.map(decodeLine), [trip]);

  const count = (kind: MediaFilter) => (kind === "all" ? all.length : all.filter((item) => item.kind === kind).length);
  const filters: { id: MediaFilter; label: string }[] = [
    { id: "all", label: "All" },
    { id: "photo", label: "Photos" },
    { id: "video", label: "Videos" },
  ];
  const open = (items: TripMedia[], id: string) => {
    setViewing(items);
    setOpenId(id);
  };
  const mixed = count("photo") > 0 && count("video") > 0;
  const hasMap = lines.length > 0 || all.some(isPlaced);
  const unplaced = media.length - placed.length;

  return (
    <div className="space-y-6">
      <div className="overflow-hidden rounded-lg border border-border bg-card">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border p-3">
          {mixed ? (
            <div role="group" aria-label="Show" className="flex flex-wrap gap-2">
              {filters.map(({ id, label }) => (
                <button
                  key={id}
                  type="button"
                  aria-pressed={filter === id}
                  onClick={() => setFilter(id)}
                  className={cn(
                    "min-h-9 rounded-md border border-border px-3 text-sm font-medium transition-colors",
                    FOCUS,
                    filter === id ? "bg-background text-foreground" : "text-muted-foreground hover:text-foreground",
                  )}
                >
                  {label} ({count(id)})
                </button>
              ))}
            </div>
          ) : (
            <h2 className="text-sm font-medium text-foreground">Route</h2>
          )}
          {hasMap && <BasemapPicker value={basemap} onChange={setBasemap} />}
        </div>
        {hasMap ? (
          <div className="h-[24rem] bg-muted/50 lg:h-[32rem]">
            <Suspense fallback={<p role="status" className="p-4 text-sm text-muted-foreground">Loading map…</p>}>
              <TripMapCanvas
                slug={slug}
                type={trip.type}
                lines={lines}
                media={placed}
                basemap={basemap}
                cursor={cursor}
                onOpen={(items) => open(items, items[0].id)}
              />
            </Suspense>
          </div>
        ) : (
          <p className="p-4 text-sm text-muted-foreground">The route of this trip is kept private, so there is no map.</p>
        )}
        <TripElevation route={trip.route} onPoint={setCursor} />
        {hasMap && (trip.route.partial || unplaced > 0) && (
          <div className="space-y-1 border-t border-border p-4 text-sm text-muted-foreground">
            {trip.route.partial && (
              <p>Parts of the route are left out for privacy. The totals above cover the whole trip.</p>
            )}
            {unplaced > 0 && (
              <p>
                {unplaced} of {media.length} below {unplaced === 1 ? "is" : "are"} not on the map, because the place is
                private or not known.
              </p>
            )}
          </div>
        )}
      </div>

      {media.length > 0 && (
        <section aria-label="Photos and videos">
          <ul className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-4">
            {media.map((item) => {
              const thumb = mediaThumb(item);
              return (
                <li key={item.id}>
                  <button
                    type="button"
                    aria-label={`Open ${item.kind}: ${item.label}`}
                    onClick={() => open(media, item.id)}
                    className={cn("block w-full rounded-md text-left", FOCUS)}
                  >
                    <span className="relative block aspect-[4/3] overflow-hidden rounded-md border border-border bg-muted">
                      {thumb && (
                        <img src={tripFileUrl(slug, thumb)} alt="" loading="lazy" decoding="async" className="h-full w-full object-cover" />
                      )}
                      {item.kind === "video" && (
                        <span className="absolute bottom-2 left-2 rounded-full bg-card p-2 text-foreground">
                          <Play aria-hidden className="h-4 w-4" />
                        </span>
                      )}
                    </span>
                    {item.caption && <span className="mt-1 block text-sm text-muted-foreground">{item.caption}</span>}
                  </button>
                </li>
              );
            })}
          </ul>
        </section>
      )}

      <TripViewer slug={slug} media={viewing} openId={openId} onOpen={setOpenId} />
    </div>
  );
}
