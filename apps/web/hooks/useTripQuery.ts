import { useQuery } from "@tanstack/react-query";
import { fetchTrip } from "@/src/services/trips";

export function useTripQuery(slug: string | undefined) {
  return useQuery({
    queryKey: ["trip", slug],
    queryFn: () => fetchTrip(slug!),
    enabled: Boolean(slug),
    staleTime: Infinity,
  });
}
