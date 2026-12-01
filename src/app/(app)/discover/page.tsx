"use client";

import { useEffect, useMemo, useState, type FormEvent } from "react";
import Link from "next/link";
import {
  Compass,
  Gem,
  Search,
  SlidersHorizontal,
  Sparkles,
} from "lucide-react";
import { cn } from "@/lib/cn";
import { DEFAULT_DESTINATION, DESTINATIONS, destinationLabel } from "@/lib/destinations";
import { useAuth } from "@/lib/auth";
import { useQuery } from "@/hooks/useApi";
import { discoveryApi } from "@/services/api/discoveryApi";
import { userApi } from "@/services/api/userApi";
import { toApiError } from "@/services/api/client";
import { useToast } from "@/components/ui/toast";
import type { DiscoverParams, FeedbackStatus, POI, POICategory } from "@/types/travel";
import { PageBody, PageHeader } from "@/components/layout/page-header";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/form";
import { PillGroup } from "@/components/ui/tabs";
import { EmptyState, ErrorNotice } from "@/components/ui/feedback";
import { POICard, POICardSkeleton } from "@/components/poi/POICard";
import { POIDetailModal } from "@/components/poi/POIDetailModal";

type CategoryFilter = "ALL" | POICategory;

const categoryOptions: { value: CategoryFilter; label: string }[] = [
  { value: "ALL", label: "All" },
  { value: "Heritage", label: "Heritage & culture" },
  { value: "F&B", label: "Local eateries" },
  { value: "Nature", label: "Nature" },
  { value: "Attraction", label: "Landmarks" },
];

export default function DiscoverPage() {
  const { token } = useAuth();
  const { push } = useToast();

  const [destination, setDestination] = useState<string>(DEFAULT_DESTINATION);
  const [days, setDays] = useState("2");
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<CategoryFilter>("ALL");
  const [hiddenGemsOnly, setHiddenGemsOnly] = useState(false);
  const [applied, setApplied] = useState<DiscoverParams>({
    destination_id: DEFAULT_DESTINATION,
    days: 2,
    category: "ALL",
    hidden_gems_only: false,
  });

  const [feedback, setFeedback] = useState<Record<string, FeedbackStatus>>({});
  const [pendingId, setPendingId] = useState<string | null>(null);
  const [detailId, setDetailId] = useState<string | null>(null);

  const results = useQuery(
    (signal) => discoveryApi.discoverPOIs(applied, signal),
    [applied],
  );

  const bookmarks = useQuery(
    (signal) => userApi.getBookmarks(signal),
    [token],
    { enabled: Boolean(token) },
  );

  const [bookmarkIds, setBookmarkIds] = useState<Set<string>>(new Set());

  useEffect(() => {
    if (bookmarks.data?.items) {
      setBookmarkIds(new Set(bookmarks.data.items.map((poi) => poi.poi_id)));
    }
  }, [bookmarks.data]);

  const items = useMemo(() => results.data?.items ?? [], [results.data]);
  const gemCount = items.filter((poi) => poi.is_hidden_gem).length;

  const applyFilters = (overrides: Partial<DiscoverParams> = {}) => {
    setApplied({
      destination_id: destination,
      days: Number(days) || undefined,
      query: query.trim() || undefined,
      category: category === "ALL" ? undefined : category,
      hidden_gems_only: hiddenGemsOnly,
      ...overrides,
    });
  };

  const submit = (event: FormEvent) => {
    event.preventDefault();
    applyFilters();
  };

  const toggleFeedback = async (poi: POI, status: FeedbackStatus) => {
    const previous = feedback[poi.poi_id];
    const next = previous === status ? null : status;
    setFeedback((current) => {
      const copy = { ...current };
      if (next) copy[poi.poi_id] = next;
      else delete copy[poi.poi_id];
      return copy;
    });
    if (!next) return;
    setPendingId(poi.poi_id);
    try {
      await discoveryApi.submitFeedback(poi.poi_id, next);
      push({
        title: next === "APPROVED" ? `${poi.name} approved` : `${poi.name} ruled out`,
        description: "The candidate pool updates on your next search.",
        tone: "success",
      });
    } catch (error) {
      const apiError = toApiError(error);
      push({ title: "Feedback not saved", description: apiError.reason, tone: "error" });
      setFeedback((current) => {
        const copy = { ...current };
        if (previous) copy[poi.poi_id] = previous;
        else delete copy[poi.poi_id];
        return copy;
      });
    } finally {
      setPendingId(null);
    }
  };

  const toggleBookmark = async (poi: POI) => {
    if (!token) {
      push({ title: "Sign in to bookmark", description: "Bookmarks are stored on your account.", tone: "info" });
      return;
    }
    const bookmarked = bookmarkIds.has(poi.poi_id);
    setBookmarkIds((current) => {
      const copy = new Set(current);
      if (bookmarked) copy.delete(poi.poi_id);
      else copy.add(poi.poi_id);
      return copy;
    });
    try {
      await userApi.toggleBookmark(poi.poi_id);
      push({
        title: bookmarked ? "Bookmark removed" : "Saved to your bookmarks",
        tone: "success",
      });
    } catch (error) {
      const apiError = toApiError(error);
      setBookmarkIds((current) => {
        const copy = new Set(current);
        if (bookmarked) copy.add(poi.poi_id);
        else copy.delete(poi.poi_id);
        return copy;
      });
      push({ title: "Bookmark not saved", description: apiError.reason, tone: "error" });
    }
  };

  const share = async (poiId: string) => {
    try {
      const link = await discoveryApi.getShareLink(poiId);
      await navigator.clipboard.writeText(link.share_url);
      push({ title: "Share link copied", description: link.share_url, tone: "success" });
    } catch (error) {
      const apiError = toApiError(error);
      push({ title: "Could not create a share link", description: apiError.reason, tone: "error" });
    }
  };

  return (
    <PageBody>
      <PageHeader
        title="Discover places"
        description="Search with a sentence or browse by category. Results come from the RAG retrieval layer and are ranked for diversity, not just popularity."
        meta={
          <>
            <span className="flex items-center gap-1.5">
              <span aria-hidden className="size-1.5 rounded-full bg-brand" />
              {destinationLabel(applied.destination_id)}
            </span>
            <span className="num">{items.length} results</span>
            <span className="flex items-center gap-1.5">
              <Gem className="size-3.5 text-gem" aria-hidden />
              <span className="num">{gemCount} hidden gems</span>
            </span>
          </>
        }
        actions={
          <Link
            href="/planner"
            className="inline-flex h-10 items-center gap-2 rounded-[10px] border border-line-strong bg-surface px-4 text-[13.5px] font-medium text-ink transition-colors hover:border-ink-mute/50 hover:bg-paper"
          >
            <Sparkles className="size-4" aria-hidden />
            Plan a trip
          </Link>
        }
      />

      <form onSubmit={submit} className="panel mt-5 p-3.5 sm:p-4">
        <div className="flex flex-col gap-2 sm:flex-row">
          <div className="relative flex-1">
            <Sparkles
              className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-brand-deep"
              aria-hidden
            />
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              aria-label="Describe what you are looking for"
              placeholder="Quiet heritage cafés and authentic Nyonya street food off the beaten path"
              className="h-11 w-full rounded-[10px] border border-line-strong bg-paper/60 pl-9 pr-3 text-[13.5px] text-ink transition-colors placeholder:text-ink-mute hover:border-ink-mute/50 focus:border-brand focus:bg-surface"
            />
          </div>
          <Button type="submit" size="lg" className="sm:w-auto" icon={<Search className="size-4" aria-hidden />}>
            Find places
          </Button>
        </div>

        <div className="mt-3 flex flex-wrap items-center gap-1.5 border-t border-line pt-3">
          <span className="flex h-8 items-center rounded-[8px] border border-line bg-surface pl-2 pr-1 transition-colors focus-within:border-brand">
            <Compass className="size-3.5 shrink-0 text-ink-mute" aria-hidden />
            <Select
              aria-label="Destination"
              value={destination}
              onChange={(event) => {
                setDestination(event.target.value);
                applyFilters({ destination_id: event.target.value });
              }}
              className="h-7 w-auto min-w-[7rem] border-0 bg-transparent pl-1.5 pr-6 text-[12px]"
            >
              {DESTINATIONS.map((option) => (
                <option key={option.id} value={option.id}>
                  {option.label}
                </option>
              ))}
            </Select>
          </span>

          <span className="flex h-8 items-center gap-1.5 rounded-[8px] border border-line bg-surface px-2 transition-colors focus-within:border-brand">
            <input
              aria-label="Trip length in days"
              type="number"
              min={1}
              max={21}
              value={days}
              onChange={(event) => setDays(event.target.value)}
              className="num w-7 bg-transparent text-center text-[12px] font-medium text-ink outline-none"
            />
            <span className="text-[12px] text-ink-mute">days</span>
          </span>

          <button
            type="button"
            aria-pressed={hiddenGemsOnly}
            onClick={() => {
              const next = !hiddenGemsOnly;
              setHiddenGemsOnly(next);
              applyFilters({ hidden_gems_only: next });
            }}
            className={cn(
              "flex h-8 items-center gap-1.5 rounded-[8px] border px-2.5 text-[12px] font-medium transition-colors",
              hiddenGemsOnly
                ? "border-gem/70 bg-gem-wash text-gem-ink"
                : "border-line bg-surface text-ink-soft hover:border-line-strong",
            )}
          >
            <Gem className="size-3.5" aria-hidden />
            Hidden gems only
          </button>

          <span aria-hidden className="mx-1 hidden h-5 w-px bg-line sm:block" />

          <PillGroup
            ariaLabel="Category filter"
            options={categoryOptions}
            value={category}
            onChange={(next) => {
              setCategory(next);
              applyFilters({ category: next === "ALL" ? undefined : next });
            }}
          />
        </div>
      </form>

      <div className="mt-4 flex items-center justify-between gap-3">
        <p className="num flex items-center gap-1.5 text-[11.5px] text-ink-mute">
          <SlidersHorizontal className="size-3.5" aria-hidden />
          POST /api/destinations/discover
          {applied.query ? ` · “${applied.query}”` : " · no text query"}
        </p>
      </div>

      <div className="mt-3">
        {results.loading ? (
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3" aria-busy>
            {Array.from({ length: 6 }).map((_, index) => (
              <POICardSkeleton key={index} />
            ))}
          </div>
        ) : results.error ? (
          <ErrorNotice
            error={results.error}
            onRetry={results.refetch}
            title={
              results.error.isUnreachable
                ? "No POIs loaded yet — the discovery API is offline"
                : undefined
            }
          />
        ) : items.length === 0 ? (
          <EmptyState
            title="No POIs loaded yet"
            description="Connect the FastAPI backend at NEXT_PUBLIC_API_BASE_URL, or enter a search query above to start a fresh retrieval for this destination."
            icon={<Compass className="size-[18px]" aria-hidden />}
            action={
              <Button variant="secondary" size="sm" onClick={results.refetch}>
                Retry retrieval
              </Button>
            }
            footer={
              <span className="num">
                {destinationLabel(applied.destination_id)}
                {applied.category ? ` · ${applied.category}` : ""}
                {applied.hidden_gems_only ? " · hidden gems only" : ""}
              </span>
            }
          />
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {items.map((poi) => (
              <POICard
                key={poi.poi_id}
                poi={poi}
                feedback={feedback[poi.poi_id] ?? null}
                bookmarked={bookmarkIds.has(poi.poi_id)}
                diversityScore={results.data?.diversity_scores?.[poi.poi_id]}
                busy={pendingId === poi.poi_id}
                onOpen={(selected) => setDetailId(selected.poi_id)}
                onFeedback={toggleFeedback}
                onBookmark={toggleBookmark}
                onShare={(selected) => share(selected.poi_id)}
              />
            ))}
          </div>
        )}
      </div>

      <POIDetailModal
        poiId={detailId}
        open={Boolean(detailId)}
        onClose={() => setDetailId(null)}
        bookmarked={detailId ? bookmarkIds.has(detailId) : false}
        onBookmark={(poiId) => {
          const poi = items.find((item) => item.poi_id === poiId);
          if (poi) void toggleBookmark(poi);
        }}
        onShare={share}
      />
    </PageBody>
  );
}
