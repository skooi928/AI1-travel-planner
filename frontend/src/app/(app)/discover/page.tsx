"use client";

import { useEffect, useMemo, useState, type FormEvent } from "react";
import Link from "next/link";
import {
  Compass,
  Database,
  Gem,
  Route as RouteIcon,
  Search,
  SlidersHorizontal,
  Sparkles,
  Ticket,
} from "lucide-react";
import { cn } from "@/lib/cn";
import { money } from "@/lib/format";
import { DEFAULT_DESTINATION, DESTINATIONS, destinationLabel } from "@/lib/destinations";
import { useAuth } from "@/lib/auth";
import { useQuery } from "@/hooks/useApi";
import { discoveryApi } from "@/services/api/discoveryApi";
import { budgetApi } from "@/services/api/budgetApi";
import { userApi } from "@/services/api/userApi";
import { toApiError } from "@/services/api/client";
import { useToast } from "@/components/ui/toast";
import {
  ItineraryRepoDialog,
  ItineraryRepoPicker,
} from "@/components/layout/ItineraryWorkspaceMenu";
import type {
  DiscoverParams,
  FeedbackStatus,
  Itinerary,
  POI,
  POICategory,
} from "@/types/travel";
import { PageBody, PageHeader } from "@/components/layout/page-header";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/form";
import { PillGroup } from "@/components/ui/tabs";
import { Callout, EmptyState, ErrorNotice } from "@/components/ui/feedback";
import { POICard, POICardSkeleton } from "@/components/poi/POICard";
import { POIDetailModal } from "@/components/poi/POIDetailModal";
import { DealCard, DealCardSkeleton } from "@/components/deal/DealCard";

type CategoryFilter = "ALL" | POICategory;
type DealFilter = "ALL" | "Accommodation" | "Transport";

/**
 * Two retrieval backends sit behind this page:
 * - PLACES — the vector embedding index (heritage, food, nature, landmarks).
 * - DEALS — Travelpayouts, proxied by FastAPI, for stays and transport.
 */
type Source = "PLACES" | "DEALS";

type PendingAdd =
  | { kind: "feedback"; poi: POI; status: FeedbackStatus }
  | { kind: "bookmark"; poi: POI };

const categoryOptions: { value: CategoryFilter; label: string }[] = [
  { value: "ALL", label: "All" },
  { value: "Heritage", label: "Heritage & culture" },
  { value: "F&B", label: "Local eateries" },
  { value: "Nature", label: "Nature" },
  { value: "Attraction", label: "Landmarks" },
];

const dealTypeOptions: { value: DealFilter; label: string }[] = [
  { value: "ALL", label: "All offers" },
  { value: "Accommodation", label: "Stays" },
  { value: "Transport", label: "Transport" },
];

const sourceTabs: { id: Source; label: string; Icon: typeof Compass }[] = [
  { id: "PLACES", label: "Places", Icon: Compass },
  { id: "DEALS", label: "Flights & stays", Icon: Ticket },
];

export default function DiscoverPage() {
  const { token } = useAuth();
  const { push } = useToast();

  const [source, setSource] = useState<Source>("PLACES");
  const [destination, setDestination] = useState<string>(DEFAULT_DESTINATION);
  const [days, setDays] = useState("2");
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<CategoryFilter>("ALL");
  const [hiddenGemsOnly, setHiddenGemsOnly] = useState(false);
  const [dealType, setDealType] = useState<DealFilter>("ALL");
  const [applied, setApplied] = useState<DiscoverParams>({
    destination_id: DEFAULT_DESTINATION,
    days: 2,
    category: "ALL",
    hidden_gems_only: false,
  });

  const [feedback, setFeedback] = useState<Record<string, FeedbackStatus>>({});
  const [pendingId, setPendingId] = useState<string | null>(null);
  const [detailId, setDetailId] = useState<string | null>(null);

  // The itinerary "repo" a search, approval or bookmark belongs to.
  const [repoId, setRepoId] = useState<string | null>(null);
  const [askTarget, setAskTarget] = useState<PendingAdd | null>(null);

  const history = useQuery((signal) => userApi.getItineraryHistory(signal), [token], {
    enabled: Boolean(token),
  });
  const repos = history.data?.items ?? [];
  const repo = repos.find((item) => item.itinerary_id === repoId) ?? null;

  const results = useQuery((signal) => discoveryApi.discoverPOIs(applied, signal), [applied], {
    enabled: source === "PLACES",
  });

  const deals = useQuery(
    (signal) =>
      budgetApi.getDeals(
        {
          destination,
          budget_cap: repo?.total_budget_cap,
          depart_at: repo?.start_date,
          return_at: repo?.end_date,
        },
        signal,
      ),
    [
      destination,
      repo?.total_budget_cap,
      repo?.start_date,
      repo?.end_date,
      source,
    ],
    { enabled: source === "DEALS" },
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

  const offers = useMemo(() => {
    const all = deals.data?.items ?? [];
    return dealType === "ALL" ? all : all.filter((deal) => deal.deal_type === dealType);
  }, [deals.data, dealType]);

  // Travelpayouts reports why an offer type is absent (no hotel inventory since
  // Hotellook closed), so the feed's own explanation is shown verbatim.
  const dealNotices = useMemo(() => deals.data?.notices ?? [], [deals.data]);
  const staysNotice = dealNotices.find((notice) => notice.deal_type === "Accommodation");

  const applyFilters = (overrides: Partial<DiscoverParams> = {}) => {
    setApplied({
      destination_id: destination,
      days: Number(days) || undefined,
      query: query.trim() || undefined,
      category: category === "ALL" ? undefined : category,
      hidden_gems_only: hiddenGemsOnly,
      start_date: repo?.start_date,
      end_date: repo?.end_date,
      ...overrides,
    });
  };

  const submit = (event: FormEvent) => {
    event.preventDefault();
    applyFilters();
  };

  /** Pins the search to a plan's destination and dates. */
  const scopeTo = (itinerary: Itinerary) => {
    setRepoId(itinerary.itinerary_id);
    setDestination(itinerary.destination_id);
    setDays(String(itinerary.duration_days));
    setApplied((current) => ({
      ...current,
      destination_id: itinerary.destination_id,
      days: itinerary.duration_days,
      start_date: itinerary.start_date,
      end_date: itinerary.end_date,
    }));
  };

  const clearScope = () => {
    setRepoId(null);
    setApplied((current) => ({ ...current, start_date: undefined, end_date: undefined }));
  };

  const commitFeedback = async (
    poi: POI,
    status: FeedbackStatus,
    target: Itinerary,
  ) => {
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
        description: `Kept with ${target.title}.`,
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

  const commitBookmark = async (poi: POI, target: Itinerary) => {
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
        title: bookmarked ? "Bookmark removed" : "Saved to bookmarks",
        description: `Kept with ${target.title}.`,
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

  const runAdd = (action: PendingAdd, target: Itinerary) => {
    if (action.kind === "feedback") void commitFeedback(action.poi, action.status, target);
    else void commitBookmark(action.poi, target);
  };

  /** Without a plan, an add/remove asks which itinerary it belongs to. */
  const requireRepo = (action: PendingAdd) => {
    if (repo) {
      runAdd(action, repo);
      return;
    }
    if (!token) {
      push({
        title: "Sign in to keep this in an itinerary",
        description: "Places are approved, dismissed and saved inside a plan.",
        tone: "info",
      });
      return;
    }
    setAskTarget(action);
  };

  const chooseTarget = (itinerary: Itinerary) => {
    const action = askTarget;
    setAskTarget(null);
    scopeTo(itinerary);
    if (action) runAdd(action, itinerary);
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
        title="Discover"
        description="Places come from the vector index — heritage, food, nature and landmarks ranked for diversity. Flight prices for the same destination come from Travelpayouts."
        meta={
          <>
            <span className="flex items-center gap-1.5">
              <span aria-hidden className="size-1.5 rounded-full bg-brand" />
              {destinationLabel(destination)}
            </span>
            {source === "PLACES" ? (
              <>
                <span className="num">{items.length} results</span>
                <span className="flex items-center gap-1.5">
                  <Gem className="size-3.5 text-gem" aria-hidden />
                  <span className="num">{gemCount} hidden gems</span>
                </span>
              </>
            ) : (
              <>
                <span className="num">{offers.length} offers</span>
                <span className="flex items-center gap-1.5">
                  <Ticket className="size-3.5 text-brand" aria-hidden />
                  via Travelpayouts
                </span>
              </>
            )}
          </>
        }
        actions={
          <Link
            href="/planner"
            className="inline-flex h-10 items-center gap-2 rounded-[10px] border border-line-strong bg-surface px-4 text-[14.5px] font-medium text-ink transition-colors hover:border-ink-mute/50 hover:bg-paper"
          >
            <Sparkles className="size-4" aria-hidden />
            Plan a trip
          </Link>
        }
      />

      <form onSubmit={submit} className="panel mt-5 p-3.5 sm:p-4">
        <div className="mb-3 flex flex-wrap items-center gap-x-3 gap-y-2 border-b border-line pb-3">
          <div
            role="group"
            aria-label="Where results come from"
            className="flex rounded-[8px] border border-line-strong bg-paper/70 p-[2px]"
          >
            {sourceTabs.map((tab) => {
              const active = source === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setSource(tab.id)}
                  className={cn(
                    "flex h-7 items-center gap-1.5 rounded-[6px] px-2.5 text-[13px] font-medium transition-colors duration-150",
                    active
                      ? "bg-brand-deep text-white"
                      : "text-ink-soft hover:bg-brand-wash/60 hover:text-ink",
                  )}
                >
                  <tab.Icon className="size-3.5" aria-hidden />
                  {tab.label}
                </button>
              );
            })}
          </div>

          <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-ink-mute">
            Working in
          </span>
          <ItineraryRepoPicker
            items={repos}
            selectedId={repoId}
            onSelect={(itinerary) => {
              if (itinerary) scopeTo(itinerary);
              else clearScope();
            }}
            loading={history.loading}
            error={history.error}
            onRetry={history.refetch}
            signedIn={Boolean(token)}
          />

          <span className="ml-auto flex items-center gap-1.5 text-[11.5px] font-medium uppercase tracking-[0.12em] text-ink-mute">
            {source === "PLACES" ? (
              <>
                <Database className="size-3.5" aria-hidden />
                Vector index
              </>
            ) : (
              <>
                <Ticket className="size-3.5" aria-hidden />
                Travelpayouts
              </>
            )}
          </span>
        </div>

        {source === "PLACES" ? (
          <>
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
                  className="h-11 w-full rounded-[10px] border border-line-strong bg-paper/60 pl-9 pr-3 text-[14.5px] text-ink transition-colors placeholder:text-ink-mute hover:border-ink-mute/50 focus:border-brand focus:bg-surface"
                />
              </div>
              <Button
                type="submit"
                size="lg"
                className="sm:w-auto"
                icon={<Search className="size-4" aria-hidden />}
              >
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
                    setRepoId(null);
                    applyFilters({ destination_id: event.target.value });
                  }}
                  className="h-7 w-auto min-w-[7rem] border-0 bg-transparent pl-1.5 pr-6 text-[13px]"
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
                  onChange={(event) => {
                    setDays(event.target.value);
                    setRepoId(null);
                  }}
                  className="num w-7 bg-transparent text-center text-[13px] font-medium text-ink outline-none"
                />
                <span className="text-[13px] text-ink-mute">days</span>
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
                  "flex h-8 items-center gap-1.5 rounded-[8px] border px-2.5 text-[13px] font-medium transition-colors",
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
          </>
        ) : (
          <>
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="flex h-8 items-center rounded-[8px] border border-line bg-surface pl-2 pr-1 transition-colors focus-within:border-brand">
                <Compass className="size-3.5 shrink-0 text-ink-mute" aria-hidden />
                <Select
                  aria-label="Destination"
                  value={destination}
                  onChange={(event) => {
                    setDestination(event.target.value);
                    setRepoId(null);
                  }}
                  className="h-7 w-auto min-w-[7rem] border-0 bg-transparent pl-1.5 pr-6 text-[13px]"
                >
                  {DESTINATIONS.map((option) => (
                    <option key={option.id} value={option.id}>
                      {option.label}
                    </option>
                  ))}
                </Select>
              </span>

              <span aria-hidden className="mx-1 hidden h-5 w-px bg-line sm:block" />

              <PillGroup
                ariaLabel="Offer type"
                options={dealTypeOptions}
                value={dealType}
                onChange={setDealType}
              />

              <button
                type="button"
                onClick={deals.refetch}
                className="flex h-8 items-center gap-1.5 rounded-[8px] border border-line bg-surface px-2.5 text-[13px] font-medium text-ink-soft transition-colors hover:border-line-strong"
              >
                Refresh offers
              </button>
            </div>

            <p className="mt-2.5 text-[12.5px] leading-relaxed text-ink-mute">
              Flight prices come from Travelpayouts (Aviasales) for {destinationLabel(destination)}.
              Booking finishes on the provider’s site
              {repo ? `, inside the ${money(repo.total_budget_cap)} cap of ${repo.title}.` : "."}
            </p>
          </>
        )}
      </form>

      {repo && (
        <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1.5 rounded-[10px] border border-brand-wash-deep bg-brand-wash/60 px-3 py-2">
          <span className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-brand-ink">
            <RouteIcon className="size-3.5" aria-hidden />
            Scoped to
          </span>
          <span className="text-[13.5px] font-medium text-ink">{repo.title}</span>
          <span className="num text-[12.5px] text-ink-mute">
            {repo.destination_name} · {repo.duration_days} days ·{" "}
            {money(repo.total_estimated_cost)} of {money(repo.total_budget_cap)}
          </span>
          <button
            type="button"
            onClick={clearScope}
            className="ml-auto text-[12.5px] font-medium text-brand-deep underline decoration-brand-deep/30 underline-offset-2 hover:decoration-brand-deep"
          >
            Clear
          </button>
        </div>
      )}

      <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
        <p className="num flex items-center gap-1.5 text-[12.5px] text-ink-mute">
          <SlidersHorizontal className="size-3.5" aria-hidden />
          {source === "PLACES" ? (
            <>
              POST /api/destinations/discover
              {applied.query ? ` · “${applied.query}”` : " · no text query"}
            </>
          ) : (
            <>GET /api/budget/deals · {destination}</>
          )}
        </p>
        {source === "DEALS" && (
          <a
            href="https://www.travelpayouts.com"
            target="_blank"
            rel="noopener noreferrer"
            className="text-[12px] text-ink-mute underline decoration-line-strong underline-offset-2 transition-colors hover:text-ink"
          >
            Stays &amp; transport via Travelpayouts
          </a>
        )}
      </div>

      <div className="mt-3">
        {source === "PLACES" ? (
          results.loading ? (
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
                  ? "No POIs loaded yet — the vector index is offline"
                  : undefined
              }
            />
          ) : items.length === 0 ? (
            <EmptyState
              title="No places loaded yet"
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
                  onFeedback={(poi, status) => requireRepo({ kind: "feedback", poi, status })}
                  onBookmark={(poi) => requireRepo({ kind: "bookmark", poi })}
                  onShare={(selected) => share(selected.poi_id)}
                />
              ))}
            </div>
          )
        ) : deals.loading ? (
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3" aria-busy>
            {Array.from({ length: 6 }).map((_, index) => (
              <DealCardSkeleton key={index} />
            ))}
          </div>
        ) : deals.error ? (
          <ErrorNotice
            error={deals.error}
            onRetry={deals.refetch}
            title={
              deals.error.isUnreachable
                ? "No offers loaded yet — the deals API is offline"
                : undefined
            }
          />
        ) : offers.length === 0 ? (
          <EmptyState
            title={dealType === "Accommodation" ? "No stays from this source" : "No flights returned"}
            description={
              dealType === "Accommodation"
                ? staysNotice?.message ??
                  "Travelpayouts has no hotel inventory, so stays cannot be listed here."
                : "Travelpayouts found no flights for this destination in the requested month. Try another destination or departure date."
            }
            icon={<Ticket className="size-[18px]" aria-hidden />}
            action={
              <Button variant="secondary" size="sm" onClick={deals.refetch}>
                Check again
              </Button>
            }
            footer={
              <span className="num">
                {destinationLabel(destination)}
                {dealType !== "ALL" ? ` · ${dealType}` : " · all offers"}
                {repo ? ` · ${money(repo.total_budget_cap)} cap` : ""}
              </span>
            }
          />
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {offers.map((deal) => (
              <DealCard key={deal.deal_id} deal={deal} />
            ))}
          </div>
        )}
      </div>

      {source === "DEALS" && dealNotices.length > 0 && (
        <div className="mt-3 flex flex-col gap-2">
          {dealNotices.map((notice) => (
            <Callout
              key={notice.deal_type}
              tone="info"
              title={
                notice.deal_type === "Accommodation"
                  ? "No stay inventory from Travelpayouts"
                  : "Outside the plan’s cap"
              }
            >
              {notice.message}
            </Callout>
          ))}
        </div>
      )}

      <POIDetailModal
        poiId={detailId}
        open={Boolean(detailId)}
        onClose={() => setDetailId(null)}
        bookmarked={detailId ? bookmarkIds.has(detailId) : false}
        onBookmark={(poiId) => {
          const poi = items.find((item) => item.poi_id === poiId);
          if (poi) requireRepo({ kind: "bookmark", poi });
        }}
        onShare={share}
      />

      <ItineraryRepoDialog
        open={Boolean(askTarget)}
        onClose={() => setAskTarget(null)}
        items={repos}
        loading={history.loading}
        error={history.error}
        onRetry={history.refetch}
        signedIn={Boolean(token)}
        poiName={askTarget?.poi.name}
        onChoose={chooseTarget}
      />
    </PageBody>
  );
}
