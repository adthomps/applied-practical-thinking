import { Link, useParams } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import { AptButton, AptTag, ContentStateGate } from "@/components/apt";
import { TripExplorer } from "@/components/apt/gallery/TripExplorer";
import { trips } from "@/data/trips";
import { usePageMetadata } from "@/hooks/usePageMetadata";
import { useTripQuery } from "@/hooks/useTripQuery";
import { routeDate } from "@/lib/fieldMap";
import { miles, tripFacts, tripFileUrl } from "@/lib/trips";

const BackToMaps = () => (
  <AptButton variant="ghost" size="sm" asChild>
    <Link to="/about/visual-gallery?tab=maps">
      <ArrowLeft />
      Maps and trips
    </Link>
  </AptButton>
);

export default function TripDetail() {
  const { slug } = useParams();
  const trip = trips.find((entry) => entry.slug === slug);
  const query = useTripQuery(trip?.slug);
  const kind = trip?.type === "flight" ? "Flight" : "Hike";

  usePageMetadata(
    trip
      ? {
          title: trip.title,
          description: trip.story || [`${kind}, ${miles(trip.stats.distanceM)}`, trip.place].filter(Boolean).join(", "),
          image: trip.cover && tripFileUrl(trip.slug, trip.cover),
          imageAlt: trip.title,
          type: "article",
        }
      : { title: "Trip not found", description: "The requested trip could not be found.", noIndex: true },
  );

  if (!trip) {
    return (
      <div className="container space-y-4 py-12 md:py-16">
        <BackToMaps />
        <h1 className="text-3xl font-semibold tracking-tight">Trip not found</h1>
        <p className="text-muted-foreground">This trip may have been removed or renamed.</p>
      </div>
    );
  }

  const subtitle = [trip.place, trip.date && routeDate(trip.date)].filter(Boolean).join(" · ");
  return (
    <div className="container space-y-8 py-12 md:py-16">
      <div className="space-y-4">
        <BackToMaps />
        <div className="max-w-3xl space-y-3">
          <AptTag variant="primary">{kind}</AptTag>
          <h1 className="text-3xl font-semibold tracking-tight md:text-4xl">{trip.title}</h1>
          {subtitle && <p className="text-lg text-muted-foreground">{subtitle}</p>}
          {trip.story && <p className="whitespace-pre-line text-muted-foreground">{trip.story}</p>}
        </div>
        <dl className="flex flex-wrap gap-x-8 gap-y-3">
          {tripFacts(trip.type, trip.stats).map(({ label, value }) => (
            <div key={label}>
              <dt className="text-sm text-muted-foreground">{label}</dt>
              <dd className="text-lg font-semibold tabular-nums text-foreground">{value}</dd>
            </div>
          ))}
        </dl>
      </div>
      <ContentStateGate
        loading={query.isLoading}
        isError={query.isError}
        errorMessage="The map, photos and videos of this trip did not load. Reload the page to try again."
        loadingLabel="Loading trip…"
      >
        {query.data && <TripExplorer key={trip.slug} slug={trip.slug} trip={query.data} />}
      </ContentStateGate>
    </div>
  );
}
