"use client";

import { Clock, Compass, Gem, MapPin, Star, Timer, Wallet } from "lucide-react";
import { discoveryApi } from "@/services/api/discoveryApi";
import { useQuery } from "@/hooks/useApi";
import { hoursRange, money } from "@/lib/format";
import { Modal } from "@/components/ui/overlay";
import { ErrorNotice, Skeleton, SkeletonText } from "@/components/ui/feedback";
import { Badge, CategoryTag, HiddenGemBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

export function POIDetailModal({
  poiId,
  open,
  onClose,
  bookmarked,
  onBookmark,
  onShare,
}: {
  poiId: string | null;
  open: boolean;
  onClose: () => void;
  bookmarked?: boolean;
  onBookmark?: (poiId: string) => void;
  onShare?: (poiId: string) => void;
}) {
  const query = useQuery(
    (signal) => discoveryApi.getPOIDetails(poiId as string, signal),
    [poiId],
    { enabled: open && Boolean(poiId) },
  );

  const poi = query.data;

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={poi?.name ?? "Place details"}
      description={poi ? `${poi.category} · ${poi.destination_id}` : "Loading record from the discovery service"}
      size="lg"
      footer={
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-[12.5px] text-ink-mute">
            Record fetched from <span className="num">GET /api/destinations/pois/{poiId ?? "…"}</span>
          </p>
          <div className="flex items-center gap-2">
            {onShare && poi && (
              <Button variant="secondary" size="sm" onClick={() => onShare(poi.poi_id)}>
                Copy share link
              </Button>
            )}
            {onBookmark && poi && (
              <Button
                size="sm"
                variant={bookmarked ? "secondary" : "primary"}
                onClick={() => onBookmark(poi.poi_id)}
              >
                {bookmarked ? "Remove bookmark" : "Bookmark"}
              </Button>
            )}
          </div>
        </div>
      }
    >
      {query.loading && (
        <div className="flex flex-col gap-4" aria-busy>
          <Skeleton className="h-44 w-full rounded-[12px]" />
          <Skeleton className="h-4 w-1/3" />
          <SkeletonText lines={4} />
          <div className="grid grid-cols-2 gap-3">
            {Array.from({ length: 4 }).map((_, index) => (
              <Skeleton key={index} className="h-12 rounded-[10px]" />
            ))}
          </div>
        </div>
      )}

      {!query.loading && query.error && (
        <ErrorNotice error={query.error} onRetry={query.refetch} />
      )}

      {!query.loading && poi && (
        <div className="flex flex-col gap-4">
          <div className="relative h-44 overflow-hidden rounded-[12px] border border-line bg-brand-wash">
            {poi.image_url ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={poi.image_url} alt="" className="size-full object-cover" />
            ) : (
              <div className="flex size-full items-center justify-center">
                <Compass className="size-8 text-brand-deep/30" aria-hidden />
              </div>
            )}
            <div className="absolute left-3 top-3 flex flex-wrap items-center gap-1.5">
              <CategoryTag category={poi.category} className="bg-surface/95" />
              {poi.is_hidden_gem && <HiddenGemBadge />}
            </div>
          </div>

          <p className="text-[14.5px] leading-relaxed text-ink-soft">{poi.description}</p>

          <dl className="grid grid-cols-1 gap-px overflow-hidden rounded-[10px] border border-line bg-line sm:grid-cols-2">
            {[
              {
                label: "Estimated cost",
                value: money(poi.estimated_cost),
                Icon: Wallet,
              },
              {
                label: "Opening hours",
                value: hoursRange(poi.open_time, poi.close_time),
                Icon: Clock,
              },
              {
                label: "Average visit",
                value: `${poi.avg_duration_mins} min`,
                Icon: Timer,
              },
              {
                label: "Rating",
                value: `${poi.rating.toFixed(1)} / 5`,
                Icon: Star,
              },
              {
                label: "Coordinates",
                value: `${poi.latitude.toFixed(4)}, ${poi.longitude.toFixed(4)}`,
                Icon: MapPin,
              },
              {
                label: "Destination",
                value: poi.destination_id,
                Icon: Compass,
              },
            ].map(({ label, value, Icon }) => (
              <div key={label} className="flex items-start gap-2.5 bg-surface px-3 py-2.5">
                <Icon className="mt-0.5 size-3.5 shrink-0 text-ink-mute" aria-hidden />
                <div className="min-w-0">
                  <dt className="text-[11.5px] font-medium uppercase tracking-[0.05em] text-ink-mute">
                    {label}
                  </dt>
                  <dd className="num mt-0.5 text-[13.5px] font-medium text-ink">{value}</dd>
                </div>
              </div>
            ))}
          </dl>

          {poi.metadata_tags.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="mr-1 text-[12.5px] text-ink-mute">Tags</span>
              {poi.metadata_tags.map((tag) => (
                <Badge key={tag}>{tag}</Badge>
              ))}
            </div>
          )}

          {poi.is_hidden_gem && (
            <div className="flex items-start gap-2 rounded-[10px] border border-gem/30 bg-gem-wash px-3 py-2.5 text-[13px] leading-relaxed text-gem-ink">
              <Gem className="mt-0.5 size-3.5 shrink-0" aria-hidden />
              <p>
                Flagged as a hidden gem: fewer than average reviews for its rating, so it stays
                out of the mainstream circuit.
              </p>
            </div>
          )}
        </div>
      )}
    </Modal>
  );
}
