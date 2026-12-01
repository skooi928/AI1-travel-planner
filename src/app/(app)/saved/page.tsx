"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Bookmark,
  Share2,
  Star,
  Trash2,
  Wallet,
} from "lucide-react";
import { dateRange, money } from "@/lib/format";
import { useAuth } from "@/lib/auth";
import { useQuery } from "@/hooks/useApi";
import { userApi } from "@/services/api/userApi";
import { discoveryApi } from "@/services/api/discoveryApi";
import { toApiError } from "@/services/api/client";
import type { POI } from "@/types/travel";
import { PageBody, PageHeader } from "@/components/layout/page-header";
import { Button, buttonStyles, IconButton } from "@/components/ui/button";
import { Tabs } from "@/components/ui/tabs";
import { CategoryTag, HiddenGemBadge, SolverBadge } from "@/components/ui/badge";
import { EmptyState, ErrorNotice, Skeleton } from "@/components/ui/feedback";
import { useToast } from "@/components/ui/toast";

export default function SavedPage() {
  const { token } = useAuth();
  const { push } = useToast();
  const [tab, setTab] = useState("bookmarks");
  const [removingId, setRemovingId] = useState<string | null>(null);

  const bookmarks = useQuery((signal) => userApi.getBookmarks(signal), [token], {
    enabled: Boolean(token),
  });
  const history = useQuery((signal) => userApi.getItineraryHistory(signal), [token], {
    enabled: Boolean(token),
  });

  const removeBookmark = async (poi: POI) => {
    setRemovingId(poi.poi_id);
    try {
      await userApi.toggleBookmark(poi.poi_id);
      bookmarks.refetch();
      push({ title: "Bookmark removed", description: poi.name, tone: "success" });
    } catch (error) {
      push({ title: "Could not remove bookmark", description: toApiError(error).reason, tone: "error" });
    } finally {
      setRemovingId(null);
    }
  };

  const share = async (poiId: string) => {
    try {
      const link = await discoveryApi.getShareLink(poiId);
      await navigator.clipboard.writeText(link.share_url);
      push({ title: "Share link copied", description: link.share_url, tone: "success" });
    } catch (error) {
      push({ title: "Share link failed", description: toApiError(error).reason, tone: "error" });
    }
  };

  return (
    <PageBody>
      <PageHeader
        title="Saved"
        description="Bookmarked places and every itinerary you have generated, with the solver verdict on each."
        actions={
          <Link href="/discover" className={buttonStyles("secondary", "md")}>
            Find more places
          </Link>
        }
      />

      <div className="mt-5">
        <Tabs
          ariaLabel="Saved sections"
          value={tab}
          onChange={setTab}
          items={[
            { id: "bookmarks", label: "Bookmarked places", count: bookmarks.data?.items.length },
            { id: "history", label: "Itinerary history", count: history.data?.items.length },
          ]}
        />
      </div>

      {!token ? (
        <div className="mt-5">
          <EmptyState
            title="Sign in to see your saved places"
            description="Bookmarks and itinerary history are tied to your account."
            icon={<Bookmark className="size-[18px]" aria-hidden />}
            action={
              <Link href="/login" className={buttonStyles("primary", "md")}>
                Sign in
              </Link>
            }
          />
        </div>
      ) : tab === "bookmarks" ? (
        <div className="mt-4">
          {bookmarks.loading ? (
            <div className="flex flex-col gap-2" aria-busy>
              {[0, 1, 2].map((row) => (
                <Skeleton key={row} className="h-[76px] rounded-[12px]" />
              ))}
            </div>
          ) : bookmarks.error ? (
            <ErrorNotice error={bookmarks.error} onRetry={bookmarks.refetch} />
          ) : (bookmarks.data?.items.length ?? 0) === 0 ? (
            <EmptyState
              title="No bookmarks yet"
              description="Tap the bookmark icon on any place in Discover and it lands here."
              icon={<Bookmark className="size-[18px]" aria-hidden />}
              action={
                <Link href="/discover" className={buttonStyles("secondary", "sm")}>
                  Browse places
                </Link>
              }
            />
          ) : (
            <ul className="flex flex-col gap-2">
              {bookmarks.data?.items.map((poi) => (
                <li
                  key={poi.poi_id}
                  className="flex items-center gap-3 rounded-[12px] border border-line bg-surface px-3.5 py-3"
                >
                  <span className="size-11 shrink-0 overflow-hidden rounded-[9px] bg-brand-wash">
                    {poi.image_url ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={poi.image_url} alt="" className="size-full object-cover" />
                    ) : (
                      <span className="flex size-full items-center justify-center text-[11px] font-semibold text-brand-ink/50">
                        {poi.name.slice(0, 2).toUpperCase()}
                      </span>
                    )}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <p className="truncate text-[13.5px] font-medium text-ink">{poi.name}</p>
                      {poi.is_hidden_gem && <HiddenGemBadge />}
                    </div>
                    <div className="mt-1 flex flex-wrap items-center gap-2 text-[11.5px] text-ink-mute">
                      <CategoryTag category={poi.category} />
                      <span className="flex items-center gap-1">
                        <Star className="size-3 fill-gem text-gem" aria-hidden />
                        <span className="num">{poi.rating.toFixed(1)}</span>
                      </span>
                      <span className="num flex items-center gap-1">
                        <Wallet className="size-3" aria-hidden />
                        {money(poi.estimated_cost)}
                      </span>
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-1">
                    <IconButton label={`Share ${poi.name}`} size="sm" onClick={() => share(poi.poi_id)}>
                      <Share2 className="size-3.5" aria-hidden />
                    </IconButton>
                    <IconButton
                      label={`Remove ${poi.name} from bookmarks`}
                      size="sm"
                      tone="danger"
                      onClick={() => removeBookmark(poi)}
                      disabled={removingId === poi.poi_id}
                    >
                      <Trash2 className="size-3.5" aria-hidden />
                    </IconButton>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      ) : (
        <div className="mt-4">
          {history.loading ? (
            <div className="flex flex-col gap-2" aria-busy>
              {[0, 1, 2].map((row) => (
                <Skeleton key={row} className="h-[76px] rounded-[12px]" />
              ))}
            </div>
          ) : history.error ? (
            <ErrorNotice error={history.error} onRetry={history.refetch} />
          ) : (history.data?.items.length ?? 0) === 0 ? (
            <EmptyState
              title="No itineraries yet"
              description="Generate your first plan and it will be listed here, ready to reopen or share."
              icon={<ArrowRight className="size-[18px]" aria-hidden />}
              action={
                <Link href="/planner" className={buttonStyles("primary", "sm")}>
                  Generate an itinerary
                </Link>
              }
            />
          ) : (
            <ul className="flex flex-col gap-2">
              {history.data?.items.map((itinerary) => (
                <li key={itinerary.itinerary_id}>
                  <Link
                    href={`/itinerary/${itinerary.itinerary_id}`}
                    className="flex flex-wrap items-center gap-3 rounded-[12px] border border-line bg-surface px-3.5 py-3 transition-colors hover:border-line-strong"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="truncate text-[13.5px] font-medium text-ink">{itinerary.title}</p>
                        <SolverBadge status={itinerary.solver_status} />
                      </div>
                      <p className="num mt-1 text-[11.5px] text-ink-mute">
                        {itinerary.destination_name} ·{" "}
                        {dateRange(itinerary.start_date, itinerary.end_date)} ·{" "}
                        {itinerary.items.length} stops
                      </p>
                    </div>
                    <div className="shrink-0 text-right">
                      <p className="num text-[13px] font-semibold text-ink">
                        {money(itinerary.total_estimated_cost)}
                      </p>
                      <p className="num text-[10.5px] text-ink-mute">
                        of {money(itinerary.total_budget_cap)}
                      </p>
                    </div>
                    <ArrowRight className="size-4 shrink-0 text-line-strong" aria-hidden />
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      <p className="num mt-6 border-t border-line pt-3 text-[10.5px] text-ink-mute">
        GET /api/users/bookmarks · GET /api/itineraries/history
      </p>

      <div className="mt-6 flex flex-wrap items-center gap-2">
        <Button variant="ghost" size="sm" onClick={() => bookmarks.refetch()} disabled={!token}>
          Refresh bookmarks
        </Button>
        <Button variant="ghost" size="sm" onClick={() => history.refetch()} disabled={!token}>
          Refresh history
        </Button>
      </div>
    </PageBody>
  );
}
