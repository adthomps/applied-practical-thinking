import { useRef, type KeyboardEvent } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { AptButton } from "@/components/apt/AptButton";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { mediaThumb, tripFileUrl, type TripMedia } from "@/lib/trips";

interface TripViewerProps {
  slug: string;
  media: TripMedia[];
  openId: string | null;
  onOpen: (id: string | null) => void;
}

/** One photo or video, large, with the ones before and after it. */
export function TripViewer({ slug, media, openId, onOpen }: TripViewerProps) {
  const index = media.findIndex((item) => item.id === openId);
  const item = media[index];
  // The dialog has no trigger of its own, so focus is put back on the picture or icon that opened it.
  const opener = useRef<Element | null>(null);
  const go = (step: number) => onOpen(media[(index + step + media.length) % media.length].id);
  const onKeyDown = (event: KeyboardEvent) => {
    // In a video the arrow keys move through the video.
    if (event.target instanceof HTMLVideoElement || media.length < 2) return;
    if (event.key === "ArrowLeft") go(-1);
    if (event.key === "ArrowRight") go(1);
  };
  const thumb = item && mediaThumb(item);

  return (
    <Dialog open={Boolean(item)} onOpenChange={(open) => !open && onOpen(null)}>
      {item && (
        <DialogContent
          className="max-h-[96vh] max-w-6xl gap-3 p-3 pt-12 sm:p-4 sm:pt-12"
          onKeyDown={onKeyDown}
          onOpenAutoFocus={() => (opener.current = document.activeElement)}
          onCloseAutoFocus={() => (opener.current as HTMLElement | null)?.focus()}
        >
          <div className="flex min-h-0 items-center justify-center">
            {item.kind === "photo" ? (
              <img
                key={item.id}
                src={tripFileUrl(slug, item.file)}
                alt={item.label}
                width={item.width}
                height={item.height}
                className="h-auto max-h-[76vh] w-auto max-w-full rounded-md object-contain"
              />
            ) : (
              <video
                key={item.id}
                src={tripFileUrl(slug, item.file)}
                poster={thumb ? tripFileUrl(slug, thumb) : undefined}
                aria-label={item.label}
                controls
                playsInline
                preload="metadata"
                className="max-h-[76vh] max-w-full rounded-md"
              />
            )}
          </div>
          <div className="flex items-center justify-between gap-3">
            <div className="min-w-0">
              <DialogTitle className="text-base">{item.label}</DialogTitle>
              <DialogDescription>
                {index + 1} of {media.length}
              </DialogDescription>
            </div>
            {media.length > 1 && (
              <div className="flex shrink-0 gap-2">
                <AptButton variant="outline" size="icon" aria-label="Previous" onClick={() => go(-1)}>
                  <ChevronLeft />
                </AptButton>
                <AptButton variant="outline" size="icon" aria-label="Next" onClick={() => go(1)}>
                  <ChevronRight />
                </AptButton>
              </div>
            )}
          </div>
        </DialogContent>
      )}
    </Dialog>
  );
}
