"use client";

import {
  BedDouble,
  Camera,
  Clock,
  Gem,
  Landmark,
  Share2,
  Star,
  ThumbsDown,
  ThumbsUp,
  Trees,
  UtensilsCrossed,
  Wallet,
} from "lucide-react";
import { cn } from "@/lib/cn";
import { hoursRange, money } from "@/lib/format";
import type { FeedbackStatus, POI, POICategory } from "@/types/travel";
import { CategoryTag, HiddenGemBadge } from "@/components/ui/badge";
import { IconButton } from "@/components/ui/button";

const categoryIcon: Record<POICategory, typeof Landmark> = {
  Heritage: Landmark,
  "F&B": UtensilsCrossed,
  Nature: Trees,
  Attraction: Camera,
  Accommodation: BedDouble,
};

function DiversityMeter({ score }: { score: number }) {
  const filled = Math.max(1, Math.round(score * 3));
  return (
    <span
      className="flex items-center gap-1.5 text-[12px] text-ink-mute"
      title={`MMR diversity score ${score.toFixed(2)} — higher means the result set spans more distinct experiences`}
    >
      <span aria-hidden className="flex items-end gap-[2px]">
        {[0, 1, 2].map((bar) => (
          <span
            key={bar}
            className={cn(
              "w-[3px] rounded-[1px]",
              bar === 0 ? "h-2" : bar === 1 ? "h-2.5" : "h-3",
              bar < filled ? "bg-brand" : "bg-line-strong",
            )}
          />
        ))}
      </span>
      MMR {score.toFixed(2)}
    </span>
  );
}

export interface POICardProps {
  poi: POI;
  bookmarked?: boolean;
  feedback?: FeedbackStatus | null;
  diversityScore?: number;
  busy?: boolean;
  onOpen: (poi: POI) => void;
  onBookmark?: (poi: POI) => void;
  onFeedback?: (poi: POI, status: FeedbackStatus) => void;
  onShare?: (poi: POI) => void;
}

export function POICard({
  poi,
  bookmarked,
  feedback,
  diversityScore,
  busy,
  onOpen,
  onBookmark,
  onFeedback,
  onShare,
}: POICardProps) {
  const Icon = categoryIcon[poi.category] ?? Camera;

  return (
    <article
      className={cn(
        "group flex flex-col overflow-hidden rounded-[14px] border border-line bg-surface transition-[border-color,box-shadow] duration-200",
        "hover:border-line-strong",
        busy && "pointer-events-none opacity-60",
      )}
    >
      <button
        type="button"
        onClick={() => onOpen(poi)}
        className="relative block h-[146px] w-full overflow-hidden bg-surface-sunk text-left"
        aria-label={`View details for ${poi.name}`}
      >
        {poi.image_url ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={poi.image_url}
            alt=""
            loading="lazy"
            className="size-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03]"
          />
        ) : (
          <span className="flex size-full items-center justify-center bg-brand-wash">
            <Icon className="size-9 text-brand-deep/30" aria-hidden />
          </span>
        )}
        <span className="absolute left-3 top-3">
          <CategoryTag category={poi.category} className="bg-surface/95" />
        </span>
        {poi.is_hidden_gem && (
          <span className="absolute right-3 top-3">
            <HiddenGemBadge />
          </span>
        )}
      </button>

      <div className="flex flex-1 flex-col gap-2 p-4">
        <div className="flex items-start justify-between gap-3">
          <h3 className="text-[15.5px] font-semibold leading-snug tracking-[-0.01em] text-ink">
            <button type="button" onClick={() => onOpen(poi)} className="text-left hover:underline hover:decoration-line-strong hover:underline-offset-2">
              {poi.name}
            </button>
          </h3>
          <span className="flex shrink-0 items-center gap-1 pt-[2px] text-[13px] text-ink-soft">
            <Star className="size-3.5 fill-gem text-gem" aria-hidden />
            <span className="num font-semibold text-ink">{poi.rating.toFixed(1)}</span>
          </span>
        </div>

        <p className="line-clamp-2 text-[13.5px] leading-relaxed text-ink-soft">{poi.description}</p>

        <dl className="mt-0.5 flex flex-wrap items-center gap-x-3.5 gap-y-1 text-[12.5px] text-ink-soft">
          <div className="flex items-center gap-1.5">
            <Wallet className="size-3.5 text-ink-mute" aria-hidden />
            <dt className="sr-only">Estimated cost</dt>
            <dd className="num font-medium text-ink">{money(poi.estimated_cost)}</dd>
          </div>
          <div className="flex items-center gap-1.5">
            <Clock className="size-3.5 text-ink-mute" aria-hidden />
            <dt className="sr-only">Opening hours</dt>
            <dd className="num">{hoursRange(poi.open_time, poi.close_time)}</dd>
          </div>
        </dl>

        <div className="flex items-center justify-between gap-2 pt-0.5">
          <div className="flex min-w-0 flex-wrap gap-1">
            {poi.metadata_tags.slice(0, 2).map((tag) => (
              <span key={tag} className="rounded-[5px] bg-paper px-1.5 py-0.5 text-[11.5px] text-ink-mute">
                {tag}
              </span>
            ))}
          </div>
          {typeof diversityScore === "number" && <DiversityMeter score={diversityScore} />}
        </div>

        <div className="mt-auto flex items-center justify-between gap-1 border-t border-line pt-2.5">
          <div className="flex items-center gap-0.5">
            <IconButton
              label={feedback === "APPROVED" ? "Approved — remove vote" : "Approve this place"}
              active={feedback === "APPROVED"}
              tone="brand"
              size="sm"
              onClick={() => onFeedback?.(poi, "APPROVED")}
            >
              <ThumbsUp className="size-4" aria-hidden />
            </IconButton>
            <IconButton
              label={feedback === "REJECTED" ? "Rejected — remove vote" : "Not interested"}
              active={feedback === "REJECTED"}
              tone="danger"
              size="sm"
              onClick={() => onFeedback?.(poi, "REJECTED")}
            >
              <ThumbsDown className="size-4" aria-hidden />
            </IconButton>
          </div>
          <div className="flex items-center gap-0.5">
            <IconButton
              label={bookmarked ? "Remove bookmark" : "Bookmark this place"}
              active={bookmarked}
              size="sm"
              onClick={() => onBookmark?.(poi)}
            >
              <svg
                viewBox="0 0 24 24"
                className="size-4"
                fill={bookmarked ? "currentColor" : "none"}
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden
              >
                <path d="M6 4h12a1 1 0 0 1 1 1v15l-7-4-7 4V5a1 1 0 0 1 1-1Z" />
              </svg>
            </IconButton>
            <IconButton label="Copy share link" size="sm" onClick={() => onShare?.(poi)}>
              <Share2 className="size-4" aria-hidden />
            </IconButton>
            <button
              type="button"
              onClick={() => onOpen(poi)}
              className="ml-1 rounded-[7px] px-2 py-1 text-[13px] font-medium text-brand-deep transition-colors hover:bg-brand-wash"
            >
              Details
            </button>
          </div>
        </div>
      </div>
    </article>
  );
}

export function POICardSkeleton() {
  return (
    <div className="card flex flex-col overflow-hidden" aria-hidden>
      <div className="skel h-[146px] rounded-none" />
      <div className="flex flex-col gap-2.5 p-4">
        <div className="flex items-center justify-between">
          <div className="skel h-4 w-3/5" />
          <div className="skel h-3 w-8" />
        </div>
        <div className="skel h-3 w-full" />
        <div className="skel h-3 w-4/5" />
        <div className="flex gap-3 pt-1">
          <div className="skel h-3 w-16" />
          <div className="skel h-3 w-24" />
        </div>
        <div className="mt-2 flex items-center justify-between border-t border-line pt-3">
          <div className="skel h-6 w-16" />
          <div className="skel h-6 w-24" />
        </div>
      </div>
    </div>
  );
}

export { Gem };
