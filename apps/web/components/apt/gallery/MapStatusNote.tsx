import type { MapStatus } from "./galleryMap";

export function MapStatusNote({ status, unsupported }: { status: MapStatus; unsupported: string }) {
  if (status === "ready") return null;
  return (
    <p role="status" className="absolute left-3 top-3 max-w-[70%] rounded-md border border-border bg-card px-3 py-2 text-sm text-muted-foreground">
      {status === "loading" && "Loading map…"}
      {status === "background-failed" && "The map background did not load. Try another map style."}
      {status === "unsupported" && unsupported}
    </p>
  );
}
