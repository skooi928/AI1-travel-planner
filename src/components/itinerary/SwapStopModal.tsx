"use client";

import { useMemo, useState } from "react";
import { Gem, MapPin, Search, Star } from "lucide-react";
import { discoveryApi } from "@/services/api/discoveryApi";
import { useQuery } from "@/hooks/useApi";
import { money } from "@/lib/format";
import type { ItineraryItem } from "@/types/travel";
import { Modal } from "@/components/ui/overlay";
import { Button } from "@/components/ui/button";
import { EmptyState, ErrorNotice, Skeleton } from "@/components/ui/feedback";
import { CategoryTag, HiddenGemBadge } from "@/components/ui/badge";

export function SwapStopModal({
  item,
  destinationId,
  open,
  onClose,
  onPick,
  busy,
}: {
  item: ItineraryItem | null;
  destinationId: string;
  open: boolean;
  onClose: () => void;
  onPick: (poiId: string) => void;
  busy: boolean;
}) {
  const [term, setTerm] = useState("");

  const candidates = useQuery(
    (signal) =>
      discoveryApi.discoverPOIs(
        {
          destination_id: destinationId,
          category: item?.poi.category,
          query: term.trim() || undefined,
          limit: 12,
        },
        signal,
      ),
    [destinationId, item?.poi.category, term],
    { enabled: open && Boolean(item) },
  );

  const items = useMemo(() => candidates.data?.items ?? [], [candidates.data]);

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={item ? `Replace ${item.poi.name}` : "Replace stop"}
      description="Pick another place from the same destination and category. The solver re-checks budget, hours and transit before accepting."
      size="lg"
    >
      <div className="flex flex-col gap-3">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-ink-mute" aria-hidden />
          <input
            value={term}
            onChange={(event) => setTerm(event.target.value)}
            placeholder="Search candidates by name or vibe"
            aria-label="Search replacement candidates"
            className="h-10 w-full rounded-[10px] border border-line-strong bg-surface pl-9 pr-3 text-[13px] text-ink placeholder:text-ink-mute focus:border-brand"
          />
        </div>

        {candidates.loading ? (
          <div className="flex flex-col gap-2" aria-busy>
            {Array.from({ length: 3 }).map((_, index) => (
              <Skeleton key={index} className="h-[68px] rounded-[10px]" />
            ))}
          </div>
        ) : candidates.error ? (
          <ErrorNotice error={candidates.error} onRetry={candidates.refetch} compact />
        ) : items.length === 0 ? (
          <EmptyState
            compact
            title="No replacement candidates"
            description="The discovery service returned nothing for this category. Try a different destination or search term."
            icon={<MapPin className="size-[18px]" aria-hidden />}
          />
        ) : (
          <ul className="flex max-h-[46vh] flex-col gap-1.5 overflow-y-auto pr-0.5">
            {items.map((poi) => {
              const isCurrent = poi.poi_id === item?.poi.poi_id;
              return (
                <li
                  key={poi.poi_id}
                  className="flex items-center gap-3 rounded-[10px] border border-line px-3 py-2.5"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <p className="truncate text-[13px] font-medium text-ink">{poi.name}</p>
                      {poi.is_hidden_gem && <HiddenGemBadge />}
                    </div>
                    <div className="mt-1 flex flex-wrap items-center gap-2 text-[11.5px] text-ink-mute">
                      <CategoryTag category={poi.category} />
                      <span className="flex items-center gap-1">
                        <Star className="size-3 fill-gem text-gem" aria-hidden />
                        <span className="num">{poi.rating.toFixed(1)}</span>
                      </span>
                      <span className="num">{money(poi.estimated_cost)}</span>
                      <span className="num">
                        {poi.open_time}–{poi.close_time}
                      </span>
                    </div>
                  </div>
                  <Button
                    size="sm"
                    variant={isCurrent ? "secondary" : "primary"}
                    disabled={isCurrent || busy}
                    loading={busy && !isCurrent}
                    onClick={() => onPick(poi.poi_id)}
                  >
                    {isCurrent ? "Current" : "Swap in"}
                  </Button>
                </li>
              );
            })}
          </ul>
        )}

        <p className="num border-t border-line pt-2.5 text-[11px] text-ink-mute">
          POST /api/destinations/discover → PUT /api/itinerary/{"{id}"}/swap
        </p>
      </div>
    </Modal>
  );
}

export { Gem };
