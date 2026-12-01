"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  Banknote,
  CalendarDays,
  Gem,
  Route as RouteIcon,
  ShieldCheck,
  TriangleAlert,
  Users,
  Wifi,
  WifiOff,
} from "lucide-react";
import { cn } from "@/lib/cn";
import { dateRange, money } from "@/lib/format";
import { useQuery } from "@/hooks/useApi";
import { useItineraryCollaboration } from "@/hooks/useItinerarySocket";
import { itineraryApi, parseConflict, type SolverConflict } from "@/services/api/itineraryApi";
import { toApiError } from "@/services/api/client";
import type { Itinerary, ItineraryItem, ReschedulePayload } from "@/types/travel";
import { PageBody } from "@/components/layout/page-header";
import { Button, buttonStyles } from "@/components/ui/button";
import { SolverBadge } from "@/components/ui/badge";
import { Callout, ErrorNotice, Skeleton } from "@/components/ui/feedback";
import { Tabs } from "@/components/ui/tabs";
import { InteractiveRouteMap, type MapStop, type RouteLeg } from "@/components/map/InteractiveRouteMap";
import { ItineraryTimeline } from "@/components/itinerary/ItineraryTimeline";
import { ConflictDialog } from "@/components/itinerary/ConflictDialog";
import { ShareItineraryModal } from "@/components/itinerary/ShareItineraryModal";
import { SwapStopModal } from "@/components/itinerary/SwapStopModal";
import { useToast } from "@/components/ui/toast";

function BudgetBar({ spent, cap }: { spent: number; cap: number }) {
  const ratio = cap > 0 ? spent / cap : 0;
  const pct = Math.min(Math.round(ratio * 100), 100);
  const over = ratio > 1;
  const tight = ratio >= 0.85 && !over;
  return (
    <div className="min-w-0">
      <div className="flex items-baseline justify-between gap-3">
        <p className="text-[10.5px] font-medium uppercase tracking-[0.06em] text-ink-mute">
          Projected cost
        </p>
        <p className="num text-[11.5px] text-ink-mute">
          {money(spent)} <span className="text-line-strong">/</span> {money(cap)}
        </p>
      </div>
      <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-surface-sunk">
        <span
          className={cn(
            "block h-full rounded-full transition-[width] duration-500",
            over ? "bg-danger" : tight ? "bg-gem" : "bg-brand",
          )}
          style={{ width: `${cap > 0 ? Math.max(pct, 2) : 0}%` }}
        />
      </div>
      <p
        className={cn(
          "num mt-1 text-[10.5px]",
          over ? "font-medium text-danger" : tight ? "font-medium text-warn" : "text-ink-mute",
        )}
      >
        {over
          ? `${money(spent - cap)} over the ceiling`
          : `${money(Math.max(cap - spent, 0))} left · ${pct}% used`}
      </p>
    </div>
  );
}

export default function ItineraryPage() {
  const { id } = useParams<{ id: string }>();
  const { push } = useToast();
  const collaboration = useItineraryCollaboration(id);

  const query = useQuery((signal) => itineraryApi.get(id, signal), [id]);
  const [itinerary, setItinerary] = useState<Itinerary | null>(null);
  const [activeDay, setActiveDay] = useState(1);
  const [selectedItemId, setSelectedItemId] = useState<string | undefined>();
  const [shareOpen, setShareOpen] = useState(false);
  const [swapItem, setSwapItem] = useState<ItineraryItem | null>(null);
  const [conflict, setConflict] = useState<SolverConflict | null>(null);
  const [busyItemId, setBusyItemId] = useState<string | null>(null);
  const [rescheduling, setRescheduling] = useState(false);

  useEffect(() => {
    const loaded = query.data;
    if (!loaded) return;
    setItinerary(loaded);
    setActiveDay((current) => (current > loaded.duration_days ? 1 : current));
  }, [query.data]);

  const duration = itinerary?.duration_days ?? 0;
  const items = useMemo(() => itinerary?.items ?? [], [itinerary]);

  const dayCounts = useMemo(() => {
    const counts = new Map<number, number>();
    for (const item of items) {
      counts.set(item.day_number, (counts.get(item.day_number) ?? 0) + 1);
    }
    return counts;
  }, [items]);

  const dayItems = useMemo(
    () =>
      items
        .filter((item) => item.day_number === activeDay)
        .sort((a, b) => a.sequence_order - b.sequence_order),
    [items, activeDay],
  );

  const stops: MapStop[] = dayItems.map((item, index) => ({
    id: item.item_id,
    name: item.poi.name,
    latitude: item.poi.latitude,
    longitude: item.poi.longitude,
    sequence_order: index + 1,
    category: item.poi.category,
    is_hidden_gem: item.poi.is_hidden_gem,
  }));

  const legs: RouteLeg[] = dayItems.map((item, index) => ({
    from_stop_id: index === 0 ? item.item_id : dayItems[index - 1].item_id,
    to_stop_id: item.item_id,
    transit_duration_mins: item.transit_duration_mins,
  }));

  const dayCost = dayItems.reduce((sum, item) => sum + item.projected_cost, 0);
  const dayTransit = dayItems.reduce((sum, item) => sum + item.transit_duration_mins, 0);
  const dayGems = dayItems.filter((item) => item.poi.is_hidden_gem).length;
  const weatherFlags = dayItems.filter((item) => Boolean(item.weather_warning));

  const handleSwapError = (caught: unknown) => {
    const solverConflict = parseConflict(caught);
    if (solverConflict) {
      setConflict(solverConflict);
      return;
    }
    const apiError = toApiError(caught);
    push({ title: "Could not change that stop", description: apiError.reason, tone: "error" });
  };

  const reorder = async (itemId: string, targetItemId: string) => {
    if (!itinerary) return;
    const target = itinerary.items.find((item) => item.item_id === targetItemId);
    if (!target) return;
    setBusyItemId(itemId);
    try {
      const updated = await itineraryApi.swapActivity(itinerary.itinerary_id, {
        day_number: target.day_number,
        item_id: itemId,
        target_sequence_order: target.sequence_order,
      });
      setItinerary(updated);
      collaboration.sendUpdate({
        type: "item.moved",
        payload: {
          item_id: itemId,
          day_number: target.day_number,
          sequence_order: target.sequence_order,
        },
      });
      push({ title: "Order updated", description: "Transit legs re-checked.", tone: "success" });
    } catch (caught) {
      handleSwapError(caught);
    } finally {
      setBusyItemId(null);
    }
  };

  const replace = async (replacementPoiId: string) => {
    if (!itinerary || !swapItem) return;
    setBusyItemId(swapItem.item_id);
    try {
      const updated = await itineraryApi.swapActivity(itinerary.itinerary_id, {
        day_number: swapItem.day_number,
        item_id: swapItem.item_id,
        replacement_poi_id: replacementPoiId,
        target_sequence_order: swapItem.sequence_order,
      });
      setItinerary(updated);
      setSwapItem(null);
      push({ title: "Stop replaced", tone: "success" });
    } catch (caught) {
      handleSwapError(caught);
    } finally {
      setBusyItemId(null);
    }
  };

  const reschedule = async (payload: ReschedulePayload) => {
    if (!itinerary) return;
    setRescheduling(true);
    try {
      const updated = await itineraryApi.reschedule(itinerary.itinerary_id, payload);
      setItinerary(updated);
      setConflict(null);
      collaboration.sendUpdate({
        type: "itinerary.updated",
        payload: { itinerary_id: itinerary.itinerary_id },
      });
      push({
        title: "Rescheduled",
        description: `Solver returned ${updated.solver_status.toLowerCase()}.`,
        tone: "success",
      });
    } catch (caught) {
      const solverConflict = parseConflict(caught);
      if (solverConflict) setConflict(solverConflict);
      else push({ title: "Reschedule failed", description: toApiError(caught).reason, tone: "error" });
    } finally {
      setRescheduling(false);
    }
  };

  if (query.loading && !itinerary) {
    return (
      <PageBody>
        <div className="flex flex-col gap-4" aria-busy>
          <Skeleton className="h-4 w-32" />
          <Skeleton className="h-8 w-2/3 max-w-md" />
          <Skeleton className="h-14 w-full rounded-[12px]" />
          <div className="grid gap-5 lg:grid-cols-2">
            <Skeleton className="h-72 rounded-[14px]" />
            <Skeleton className="h-72 rounded-[14px]" />
          </div>
        </div>
      </PageBody>
    );
  }

  if (query.error || !itinerary) {
    return (
      <PageBody>
        <div className="mx-auto max-w-[34rem] pt-4 sm:pt-10">
          <Link
            href="/planner"
            className="inline-flex items-center gap-1.5 text-[11.5px] font-medium text-ink-mute transition-colors hover:text-ink"
          >
            <ArrowLeft className="size-3.5" aria-hidden />
            Workspace
          </Link>
          <h1 className="mt-3 text-[22px] font-semibold leading-tight tracking-[-0.025em] text-ink">
            This itinerary isn&apos;t available
          </h1>
          <p className="mt-1.5 text-[13.5px] leading-relaxed text-ink-soft">
            The link may be stale, the plan may have been removed, or the planner API is offline.
            Nothing is cached in the browser, so there is no older copy to fall back to.
          </p>
          <div className="mt-4">
            <ErrorNotice
              error={query.error ?? toApiError(new Error("No itinerary returned"))}
              title="Could not load this itinerary"
              onRetry={query.refetch}
            />
          </div>
          <div className="mt-4 flex flex-wrap items-center gap-2">
            <Link href="/planner" className={buttonStyles("primary", "md")}>
              Generate a new plan
            </Link>
            <Link href="/safety" className={buttonStyles("secondary", "md")}>
              Safety centre
            </Link>
          </div>
          <p className="num mt-5 border-t border-line pt-3 text-[10.5px] text-ink-mute">
            GET /api/itineraries/{id}
          </p>
        </div>
      </PageBody>
    );
  }

  return (
    <PageBody className="pb-10">
      <div className="flex flex-col gap-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0">
            <Link
              href="/planner"
              className="inline-flex items-center gap-1.5 text-[11.5px] font-medium text-ink-mute transition-colors hover:text-ink"
            >
              <ArrowLeft className="size-3.5" aria-hidden />
              Workspace
            </Link>
            <h1 className="mt-1.5 text-[22px] font-semibold leading-tight tracking-[-0.025em] text-ink sm:text-[25px]">
              {itinerary.title}
            </h1>
            <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-[12px] text-ink-soft">
              <span className="flex items-center gap-1.5">
                <RouteIcon className="size-3.5 text-ink-mute" aria-hidden />
                {itinerary.destination_name}
              </span>
              <span className="num flex items-center gap-1.5">
                <CalendarDays className="size-3.5 text-ink-mute" aria-hidden />
                {dateRange(itinerary.start_date, itinerary.end_date)}
              </span>
              <SolverBadge status={itinerary.solver_status} />
              <span
                className={cn(
                  "flex items-center gap-1.5 text-[11.5px]",
                  collaboration.isConnected ? "text-ok" : "text-ink-mute",
                )}
              >
                {collaboration.isConnected ? (
                  <Wifi className="size-3.5" aria-hidden />
                ) : (
                  <WifiOff className="size-3.5" aria-hidden />
                )}
                {collaboration.isConnected
                  ? `${collaboration.collaborators.length + 1} editing`
                  : "Solo session"}
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Link href="/safety" className={buttonStyles("secondary", "md")}>
              <ShieldCheck className="size-4" aria-hidden />
              Safety
            </Link>
            <Button
              size="md"
              variant="secondary"
              onClick={() => setShareOpen(true)}
              icon={<Users className="size-4" aria-hidden />}
            >
              Share & collaborate
            </Button>
            <Link href="/planner" className={buttonStyles("primary", "md")}>
              New plan
            </Link>
          </div>
        </div>

        <div className="card flex flex-wrap items-center gap-x-8 gap-y-4 px-4 py-3.5">
          <div className="min-w-[13rem] flex-1 sm:max-w-[22rem]">
            <BudgetBar spent={itinerary.total_estimated_cost} cap={itinerary.total_budget_cap} />
          </div>
          <dl className="flex flex-wrap items-center gap-x-7 gap-y-2">
            {[
              { label: "Duration", value: `${itinerary.duration_days} days`, Icon: CalendarDays },
              { label: "Stops", value: String(items.length), Icon: RouteIcon },
              {
                label: "Hidden gems",
                value: String(items.filter((item) => item.poi.is_hidden_gem).length),
                Icon: Gem,
              },
              { label: "Day transport", value: `${dayTransit} min`, Icon: Banknote },
            ].map(({ label, value, Icon }) => (
              <div key={label}>
                <dt className="flex items-center gap-1 text-[10.5px] uppercase tracking-[0.05em] text-ink-mute">
                  <Icon className="size-3" aria-hidden />
                  {label}
                </dt>
                <dd className="num mt-0.5 text-[13px] font-semibold text-ink">{value}</dd>
              </div>
            ))}
          </dl>
        </div>

        {itinerary.solver_status === "CONFLICT" && (
          <Callout
            tone="danger"
            title="This plan broke a constraint"
            action={
              <Button
                size="sm"
                variant="secondary"
                className="shrink-0 border-danger/25 bg-surface text-danger"
                onClick={() =>
                  setConflict({
                    message:
                      "The saved plan no longer satisfies every constraint. Loosen a cap or drop a stop to reschedule.",
                    violated_constraints: [],
                    solver_status: "CONFLICT",
                  })
                }
              >
                Adjust
              </Button>
            }
          >
            The optimiser flagged this itinerary as CONFLICT. Review the caps in the budget tracker,
            then reschedule to repair the sequence.
          </Callout>
        )}

        {weatherFlags.length > 0 && (
          <Callout tone="warn" title="Weather flags on this day">
            {weatherFlags.map((item) => (
              <p key={item.item_id} className="mt-0.5">
                <span className="font-medium">{item.poi.name}</span> — {item.weather_warning}
              </p>
            ))}
          </Callout>
        )}

        <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1.06fr)_minmax(0,1fr)]">
          <div className="min-w-0">
            <Tabs
              ariaLabel="Itinerary day"
              value={String(activeDay)}
              onChange={(value) => setActiveDay(Number(value))}
              items={Array.from({ length: duration }, (_, index) => ({
                id: String(index + 1),
                label: `Day ${index + 1}`,
                count: dayCounts.get(index + 1) ?? 0,
              }))}
            />

            <div className="mt-3 flex flex-wrap items-baseline justify-between gap-2">
              <p className="text-[12px] text-ink-mute">
                <span className="num font-medium text-ink">{dayItems.length}</span> stops ·{" "}
                <span className="num">{money(dayCost)}</span> projected
                {dayGems > 0 && (
                  <>
                    {" · "}
                    <span className="num text-gem-ink">{dayGems} hidden gems</span>
                  </>
                )}
              </p>
              <p className="text-[11px] text-ink-mute">Drag to reorder, or use the arrows</p>
            </div>

            <div className="mt-3">
              <ItineraryTimeline
                items={dayItems}
                onReorder={reorder}
                onReplace={(item) => setSwapItem(item)}
                onSelect={(item) =>
                  setSelectedItemId((current) => (current === item.item_id ? undefined : item.item_id))
                }
                selectedItemId={selectedItemId}
                busyItemId={busyItemId}
              />
            </div>

            <div className="mt-5 flex items-center justify-between gap-3 rounded-[12px] border border-line bg-surface px-3.5 py-3">
              <p className="text-[12px] text-ink-mute">
                Every stop carries a rationale and its sources.
              </p>
              <Link
                href="/budget"
                className="flex items-center gap-1 text-[12px] font-medium text-brand-deep hover:underline"
              >
                Track spend
                <ArrowRight className="size-3.5" aria-hidden />
              </Link>
            </div>
          </div>

          <aside className="flex min-w-0 flex-col gap-3 lg:sticky lg:top-[74px]">
            <InteractiveRouteMap
              stops={stops}
              routeLegs={legs}
              activeStopId={selectedItemId}
              onMarkerClick={(stop) => setSelectedItemId(stop.id)}
              caption={`Day ${activeDay} · ${dayItems.length} stops`}
            />

            <div className="card px-4 py-3.5">
              <h2 className="text-[12.5px] font-semibold tracking-[-0.01em] text-ink">
                Day {activeDay} at a glance
              </h2>
              <dl className="mt-2 flex flex-col gap-1.5 text-[12px]">
                {[
                  ["Projected spend", money(dayCost)],
                  ["Time in transit", `${dayTransit} min`],
                  ["Hidden gems", String(dayGems)],
                  [
                    "Weather flags",
                    weatherFlags.length ? `${weatherFlags.length} flagged` : "None",
                  ],
                ].map(([label, value]) => (
                  <div key={label} className="flex items-baseline justify-between gap-3">
                    <dt className="text-ink-mute">{label}</dt>
                    <dd
                      className={cn(
                        "num font-medium",
                        label === "Weather flags" && weatherFlags.length ? "text-warn" : "text-ink",
                      )}
                    >
                      {value}
                    </dd>
                  </div>
                ))}
              </dl>
            </div>

            {weatherFlags.length > 0 && (
              <p className="flex items-start gap-2 rounded-[12px] border border-warn/25 bg-warn-wash px-3 py-2.5 text-[11.5px] leading-relaxed text-warn">
                <TriangleAlert className="mt-[1px] size-3.5 shrink-0 text-warn" aria-hidden />
                Tropical rain is likely during this window. Keep one indoor alternative per
                outdoor stop.
              </p>
            )}

            <p className="num px-1 text-[10.5px] leading-relaxed text-ink-mute">
              GET /api/itineraries/{itinerary.itinerary_id} · share token{" "}
              {itinerary.share_token ?? "not issued"}
            </p>
          </aside>
        </div>
      </div>

      <ShareItineraryModal
        open={shareOpen}
        onClose={() => setShareOpen(false)}
        itineraryId={itinerary.itinerary_id}
        isConnected={collaboration.isConnected}
        collaborators={collaboration.collaborators}
        onCopied={(message) => push({ title: message, tone: "success" })}
      />

      <SwapStopModal
        item={swapItem}
        destinationId={itinerary.destination_id}
        open={Boolean(swapItem)}
        onClose={() => setSwapItem(null)}
        onPick={replace}
        busy={Boolean(busyItemId)}
      />

      <ConflictDialog
        conflict={conflict}
        itinerary={itinerary}
        open={Boolean(conflict)}
        onClose={() => setConflict(null)}
        onReschedule={reschedule}
        submitting={rescheduling}
      />
    </PageBody>
  );
}
