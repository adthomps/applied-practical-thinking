import type { TripPackage } from "@/data/trips";
import { tripFileUrl } from "@/lib/trips";

export async function fetchTrip(slug: string): Promise<TripPackage> {
  const response = await fetch(tripFileUrl(slug, "trip.json"));
  if (!response.ok) throw new Error(`The trip could not be loaded (${response.status}).`);
  return (await response.json()) as TripPackage;
}
