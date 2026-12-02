"use client";

import { useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  GripVertical,
  MapPinOff,
  Repeat2,
  TriangleAlert,
  Utensils,
} from "lucide-react";
import { cn } from "@/lib/cn";
import { clock, duration, money } from "@/lib/format";
import type { ItineraryItem } from "@/types/travel";
import { CategoryTag, HiddenGemBadge } from "@/components/ui/badge";
import { IconButton } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/feedback";
import { WhyThisPlace } from "./WhyThisPlace";

export interface ItineraryTimelineProps {
  items: ItineraryItem[];
  onReorder?: (itemId: string, targetItemId: string) => void;
  onReplace?: (item: ItineraryItem) => void;
  onSelect?: (item: ItineraryItem) => void;
  selectedItemId?: string;
  busyItemId?: string | null;
  readOnly?: boolean;
}

export function ItineraryTimeline({
  items,
  onReorder,
  onReplace,
  onSelect,
  selectedItemId,
  busyItemId,
  readOnly,
}: ItineraryTimelineProps) {
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [overId, setOverId] = useState<string | null>(null);

  const ordered = items
    .slice()
    .sort((a, b) => a.sequence_order - b.sequence_order);

  if (ordered.length === 0) {
    return (
      <EmptyState
        title="No activities scheduled yet"
        description="Generate an itinerary from the prompt bar, or pick places in Discover and add them to this day."
        icon={<MapPinOff className="size-[18px]" aria-hidden />}
      />
    );
  }

  return (
    <div className="relative">
      <span
        aria-hidden
        className="lane absolute bottom-6 left-[15px] top-6 w-[2px]"
        style={{
          transformOrigin: "top",
          animation: "spine-draw 720ms cubic-bezier(0.16, 1, 0.3, 1) both",
        }}
      />
      <ol className="flex flex-col gap-0">
        {ordered.map((item, index) => {
          const previous = ordered[index - 1];
          const busy = busyItemId === item.item_id;
          const isDragging = draggingId === item.item_id;
          const isOver = overId === item.item_id && draggingId !== item.item_id;

          return (
            <li key={item.item_id}>
              {index > 0 && item.transit_duration_mins > 0 && (
                <div className="grid grid-cols-[32px_1fr] gap-3">
                  <span aria-hidden className="flex justify-center py-1">
                    <span className="mt-1.5 size-1.5 rounded-full bg-line-strong" />
                  </span>
                  <p className="flex items-center gap-1.5 py-1.5 text-[12.5px] text-ink-mute">
                    <Utensils className="hidden" aria-hidden />
                    <span className="num rounded-[3px] border border-line bg-surface px-2 py-0.5">
                      {duration(item.transit_duration_mins)} transit
                    </span>
                    <span className="hidden sm:inline">from {previous?.poi.name}</span>
                  </p>
                </div>
              )}

              <div className="grid grid-cols-[32px_1fr] gap-3">
                <div className="relative flex justify-center">
                  <span
                    className={cn(
                      "display relative z-10 mt-3 flex size-[31px] items-center justify-center rounded-[6px] border bg-surface text-[16px] leading-none transition-colors",
                      selectedItemId === item.item_id
                        ? "border-gem bg-gem text-gem-ink"
                        : "border-line-strong text-brand-ink",
                    )}
                  >
                    {String(index + 1).padStart(2, "0")}
                  </span>
                </div>

                <article
                  draggable={!readOnly}
                  onDragStart={(event) => {
                    if (readOnly) return;
                    setDraggingId(item.item_id);
                    event.dataTransfer.effectAllowed = "move";
                    event.dataTransfer.setData("text/plain", item.item_id);
                  }}
                  onDragEnd={() => {
                    setDraggingId(null);
                    setOverId(null);
                  }}
                  onDragOver={(event) => {
                    if (readOnly || !draggingId) return;
                    event.preventDefault();
                    setOverId(item.item_id);
                  }}
                  onDragLeave={() => setOverId((current) => (current === item.item_id ? null : current))}
                  onDrop={(event) => {
                    event.preventDefault();
                    const source = event.dataTransfer.getData("text/plain") || draggingId;
                    setDraggingId(null);
                    setOverId(null);
                    if (source && source !== item.item_id) onReorder?.(source, item.item_id);
                  }}
                  className={cn(
                    "mb-0 rounded-[12px] border bg-surface p-3.5 transition-[border-color,box-shadow,opacity] duration-150",
                    selectedItemId === item.item_id ? "border-brand" : "border-line",
                    isOver && "border-brand bg-brand-wash/40",
                    isDragging && "opacity-50",
                    busy && "pointer-events-none opacity-60",
                    !readOnly && "hover:border-line-strong",
                  )}
                >
                  <div className="flex items-start justify-between gap-3">
                    <button
                      type="button"
                      onClick={() => onSelect?.(item)}
                      className="min-w-0 flex-1 text-left"
                    >
                      <p className="num text-[12.5px] font-semibold tracking-[0.01em] text-brand-deep">
                        {clock(item.scheduled_start_time)} – {clock(item.scheduled_end_time)}
                      </p>
                      <h3 className="mt-1 text-[15.5px] font-semibold leading-snug tracking-[-0.01em] text-ink">
                        {item.poi.name}
                      </h3>
                      <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                        <CategoryTag category={item.poi.category} />
                        {item.poi.is_hidden_gem && <HiddenGemBadge />}
                        <span className="num text-[12px] text-ink-mute">
                          {item.poi.avg_duration_mins} min visit
                        </span>
                      </div>
                    </button>

                    <div className="shrink-0 text-right">
                      <p className="num text-[14px] font-semibold text-ink">
                        {money(item.projected_cost)}
                      </p>
                      <p className="mt-0.5 text-[11.5px] uppercase tracking-[0.05em] text-ink-mute">
                        projected
                      </p>
                    </div>
                  </div>

                  {item.weather_warning && (
                    <p className="mt-2.5 flex items-start gap-1.5 rounded-[8px] border border-warn/25 bg-warn-wash px-2.5 py-1.5 text-[12.5px] leading-snug text-warn">
                      <TriangleAlert className="mt-[1px] size-3.5 shrink-0 text-warn" aria-hidden />
                      {item.weather_warning}
                    </p>
                  )}

                  <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 border-t border-line pt-2">
                    <WhyThisPlace
                      explanation={item.rag_explanation}
                      citations={item.source_citations}
                    />
                    {!readOnly && (
                      <div className="flex items-center gap-0.5">
                        <IconButton
                          label="Move earlier in the day"
                          size="sm"
                          disabled={index === 0}
                          onClick={() => onReorder?.(item.item_id, ordered[index - 1].item_id)}
                        >
                          <ArrowUp className="size-3.5" aria-hidden />
                        </IconButton>
                        <IconButton
                          label="Move later in the day"
                          size="sm"
                          disabled={index === ordered.length - 1}
                          onClick={() => onReorder?.(item.item_id, ordered[index + 1].item_id)}
                        >
                          <ArrowDown className="size-3.5" aria-hidden />
                        </IconButton>
                        <IconButton
                          label={`Replace ${item.poi.name}`}
                          size="sm"
                          tone="brand"
                          onClick={() => onReplace?.(item)}
                        >
                          <Repeat2 className="size-3.5" aria-hidden />
                        </IconButton>
                        <span
                          aria-hidden
                          className="ml-0.5 hidden cursor-grab items-center text-line-strong active:cursor-grabbing sm:flex"
                          title="Drag to reorder"
                        >
                          <GripVertical className="size-4" />
                        </span>
                      </div>
                    )}
                  </div>
                </article>
              </div>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
