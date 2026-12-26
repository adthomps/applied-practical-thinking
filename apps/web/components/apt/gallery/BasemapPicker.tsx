import { cn } from "@/lib/utils";
import type { Basemap } from "./galleryMap";

const BASEMAPS: { id: Basemap; label: string }[] = [
  { id: "dark", label: "Dark" },
  { id: "satellite", label: "Satellite" },
  { id: "topo", label: "Topographic" },
];

export function BasemapPicker({ value, onChange }: { value: Basemap; onChange: (basemap: Basemap) => void }) {
  return (
    <div role="group" aria-label="Map style" className="flex rounded-md border border-border bg-muted/40 p-1">
      {BASEMAPS.map((option) => (
        <button
          key={option.id}
          type="button"
          aria-pressed={value === option.id}
          onClick={() => onChange(option.id)}
          className={cn(
            "min-h-7 rounded px-3 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
            value === option.id ? "bg-background text-foreground" : "text-muted-foreground hover:text-foreground",
          )}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}
