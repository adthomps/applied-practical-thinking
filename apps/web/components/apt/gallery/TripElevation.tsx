import { useMemo, useState, type PointerEvent } from "react";
import type { TripPackage } from "@/data/trips";
import type { LonLat } from "@/lib/fieldMap";
import { feet, heightProfile, miles, type HeightPoint } from "@/lib/trips";

interface TripElevationProps {
  route: TripPackage["route"];
  /** The point of the route under the pointer, to mark on the map. */
  onPoint: (at: LonLat | null) => void;
}

const HEIGHT = 100;
const WIDTH = 1000;

export function TripElevation({ route, onPoint }: TripElevationProps) {
  const parts = useMemo(() => heightProfile(route), [route]);
  const points = useMemo(() => parts.flat(), [parts]);
  const [active, setActive] = useState<HeightPoint | null>(null);
  const total = points.at(-1)?.distanceM ?? 0;
  if (points.length < 2 || total === 0) return null;

  const heights = points.map((p) => p.heightM);
  const low = Math.min(...heights);
  const high = Math.max(...heights);
  // At least 20 m from bottom to top, so a flat route is not drawn as mountains.
  const span = Math.max(high - low, 20);
  const x = (p: HeightPoint) => (p.distanceM / total) * WIDTH;
  const y = (p: HeightPoint) => HEIGHT - 4 - ((p.heightM - low) / span) * (HEIGHT - 8);
  const line = (part: HeightPoint[]) => part.map((p, i) => `${i ? "L" : "M"}${x(p).toFixed(1)} ${y(p).toFixed(1)}`).join("");

  const above = route.heights?.above === "takeoff" ? "Height above take-off" : "Elevation";
  const show = (point: HeightPoint | null) => {
    setActive(point);
    onPoint(point?.at ?? null);
  };
  const onMove = (event: PointerEvent<HTMLDivElement>) => {
    const box = event.currentTarget.getBoundingClientRect();
    const at = ((event.clientX - box.left) / box.width) * total;
    show(points.reduce((best, p) => (Math.abs(p.distanceM - at) < Math.abs(best.distanceM - at) ? p : best)));
  };

  return (
    <figure className="border-t border-border p-4">
      <figcaption className="flex flex-wrap justify-between gap-2 text-sm">
        <span className="font-medium text-foreground">{above}</span>
        <span className="tabular-nums text-muted-foreground">
          {active ? `${feet(active.heightM)} at ${miles(active.distanceM)}` : `${feet(low)} to ${feet(high)}`}
        </span>
      </figcaption>
      <div
        role="img"
        aria-label={`${above} along the route shown, from ${feet(low)} to ${feet(high)} over ${miles(total)}`}
        className="relative mt-2 h-24 touch-pan-y"
        onPointerMove={onMove}
        onPointerDown={onMove}
        onPointerLeave={() => show(null)}
      >
        <svg viewBox={`0 0 ${WIDTH} ${HEIGHT}`} preserveAspectRatio="none" className="h-full w-full text-primary" aria-hidden>
          {parts.filter((part) => part.length > 1).map((part) => (
            <g key={part[0].distanceM}>
              <path d={`${line(part)}L${x(part.at(-1)!)} ${HEIGHT}L${x(part[0])} ${HEIGHT}Z`} fill="currentColor" opacity={0.15} />
              <path d={line(part)} fill="none" stroke="currentColor" strokeWidth={2} strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
            </g>
          ))}
        </svg>
        {active && (
          <span
            className="pointer-events-none absolute inset-y-0 w-px bg-foreground"
            style={{ left: `${(active.distanceM / total) * 100}%` }}
          />
        )}
      </div>
      <div aria-hidden className="mt-1 flex justify-between text-xs tabular-nums text-muted-foreground">
        <span>0 mi</span>
        <span>{miles(total)}</span>
      </div>
    </figure>
  );
}
