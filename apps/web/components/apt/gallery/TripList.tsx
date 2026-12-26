import { BrowseCard } from "@/components/apt/BrowseCard";
import { AptTag } from "@/components/apt/AptTag";
import type { TripIndexEntry } from "@/data/trips";
import { routeDate } from "@/lib/fieldMap";
import { mediaCount, miles, tripFileUrl, tripPath } from "@/lib/trips";

export function TripList({ trips }: { trips: readonly TripIndexEntry[] }) {
  if (trips.length === 0) return null;
  return (
    <section aria-labelledby="trips-heading" className="space-y-4">
      <h3 id="trips-heading" className="text-xl font-semibold">Trips</h3>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {trips.map((trip) => (
          <BrowseCard
            key={trip.slug}
            detailTo={tripPath(trip.slug)}
            title={trip.title}
            description={trip.story}
            eyebrow={<AptTag variant="muted" size="sm">{trip.type === "flight" ? "Flight" : "Hike"}</AptTag>}
            metadata={
              <p className="text-sm text-muted-foreground">
                {[miles(trip.stats.distanceM), mediaCount(trip)].filter(Boolean).join(" · ")}
              </p>
            }
            media={
              trip.cover && (
                <img src={tripFileUrl(trip.slug, trip.cover)} alt="" loading="lazy" decoding="async" className="aspect-[4/3] w-full object-cover" />
              )
            }
            footerMeta={[trip.place, trip.date && routeDate(trip.date)].filter(Boolean).join(" · ")}
          />
        ))}
      </div>
    </section>
  );
}
