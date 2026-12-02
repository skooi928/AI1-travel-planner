"use client";

import { BedDouble, ExternalLink, Plane } from "lucide-react";
import { money } from "@/lib/format";
import { Badge } from "@/components/ui/badge";
import type { Deal } from "@/types/travel";

/**
 * A Travelpayouts-shaped offer. Prices and booking links are supplied by the
 * API layer (the partner token stays on the FastAPI side); nothing is invented
 * here, and an offer without a booking link says so.
 */
export function DealCard({ deal }: { deal: Deal }) {
  const Icon = deal.deal_type === "Accommodation" ? BedDouble : Plane;
  const baseline = deal.baseline_price ?? 0;
  const discounted = baseline > deal.price;

  return (
    <article className="card flex flex-col p-4">
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-center gap-2">
          <span className="flex size-8 shrink-0 items-center justify-center rounded-[6px] bg-brand-wash text-brand-deep">
            <Icon className="size-4" aria-hidden />
          </span>
          <div className="min-w-0">
            <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-ink-mute">
              {deal.deal_type === "Accommodation" ? "Stay" : "Transport"}
            </p>
            <p className="truncate text-[12.5px] font-medium text-ink">{deal.provider}</p>
          </div>
        </div>
        {deal.savings ? <Badge tone="ok">Saves {money(deal.savings)}</Badge> : null}
      </div>

      <h3 className="mt-3 text-[14.5px] font-semibold leading-snug tracking-[-0.01em] text-ink">
        {deal.title}
      </h3>
      {deal.description && (
        <p className="mt-1 line-clamp-2 text-[13px] leading-relaxed text-ink-soft">
          {deal.description}
        </p>
      )}

      <div className="mt-auto flex items-end justify-between gap-3 border-t border-line pt-3">
        <div>
          <p className="num text-[16px] font-semibold text-ink">{money(deal.price)}</p>
          {discounted && (
            <p className="num text-[12px] text-ink-mute line-through">{money(baseline)}</p>
          )}
        </div>
        {deal.booking_url ? (
          <a
            href={deal.booking_url}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex h-8 items-center gap-1.5 rounded-[7px] border border-line-strong bg-surface px-2.5 text-[13px] font-medium text-ink transition-colors hover:border-forest/50 hover:bg-brand-wash/50"
          >
            Open offer
            <ExternalLink className="size-3" aria-hidden />
          </a>
        ) : (
          <span className="text-[12px] text-ink-mute">No booking link</span>
        )}
      </div>
    </article>
  );
}

export function DealCardSkeleton() {
  return (
    <div className="card flex flex-col gap-3 p-4" aria-hidden>
      <div className="flex items-center gap-2">
        <div className="skel size-8 rounded-[6px]" />
        <div className="flex-1 space-y-1.5">
          <div className="skel h-2 w-12" />
          <div className="skel h-2.5 w-20" />
        </div>
      </div>
      <div className="skel h-3.5 w-4/5" />
      <div className="skel h-3 w-full" />
      <div className="mt-2 flex items-center justify-between border-t border-line pt-3">
        <div className="skel h-4 w-16" />
        <div className="skel h-7 w-24 rounded-[7px]" />
      </div>
    </div>
  );
}
