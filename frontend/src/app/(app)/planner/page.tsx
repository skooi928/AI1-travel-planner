"use client";

import { Suspense, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  ArrowRight,
  Banknote,
  CalendarDays,
  Gem,
  ListChecks,
  MapPin,
  Route as RouteIcon,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { cn } from "@/lib/cn";
import { DEFAULT_DESTINATION, DESTINATIONS, destinationLabel } from "@/lib/destinations";
import { dateRange, money } from "@/lib/format";
import { useAuth } from "@/lib/auth";
import { useQuery } from "@/hooks/useApi";
import { itineraryApi, parseConflict, type SolverConflict } from "@/services/api/itineraryApi";
import { userApi } from "@/services/api/userApi";
import { toApiError, type ApiError } from "@/services/api/client";
import type { TravelPace } from "@/types/travel";
import { PageBody, PageHeader } from "@/components/layout/page-header";
import { ItineraryRepoMenu } from "@/components/layout/ItineraryWorkspaceMenu";
import { Button, buttonStyles } from "@/components/ui/button";
import { Field, Input, Select, Switch } from "@/components/ui/form";
import { SolverBadge } from "@/components/ui/badge";
import { Callout, EmptyState, ErrorNotice, Skeleton } from "@/components/ui/feedback";
import { GenerateProgress } from "@/components/itinerary/GenerateProgress";
import { InteractiveRouteMap } from "@/components/map/InteractiveRouteMap";
import { useToast } from "@/components/ui/toast";

const paces: TravelPace[] = ["Relaxed", "Moderate", "Packed"];

const solverRules = [
  { label: "Hard budget ceiling", detail: "Category caps for stay, transport, food and tickets." },
  { label: "Opening hours", detail: "No stop scheduled outside its open window or on a closure day." },
  { label: "Transit feasibility", detail: "Travel time between consecutive stops is always reserved." },
  { label: "Dietary rule", detail: "Halal, vegetarian, vegan or no pork/lard filters the F&B pool." },
];

function PlannerInner() {
  const router = useRouter();
  const search = useSearchParams();
  const { token, profile } = useAuth();
  const { push } = useToast();

  const [prompt, setPrompt] = useState(search.get("prompt") ?? "");
  const [destination, setDestination] = useState(
    search.get("destination") ?? DEFAULT_DESTINATION,
  );
  const [days, setDays] = useState(search.get("days") ?? "3");
  const [budget, setBudget] = useState(
    search.get("budget") ?? (profile ? String(profile.preferences.default_budget) : ""),
  );
  const [pace, setPace] = useState<TravelPace>(profile?.preferences.travel_pace ?? "Moderate");
  const [hiddenGems, setHiddenGems] = useState(search.get("hidden") === "1");

  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState<ApiError | null>(null);
  const [conflict, setConflict] = useState<SolverConflict | null>(null);
  const autoRan = useRef(false);

  const history = useQuery((signal) => userApi.getItineraryHistory(signal), [token], {
    enabled: Boolean(token),
  });

  const generate = async () => {
    if (!prompt.trim() && !destination) {
      push({ title: "Describe the trip first", tone: "warning" });
      return;
    }
    setGenerating(true);
    setError(null);
    setConflict(null);
    try {
      const itinerary = await itineraryApi.generate({
        prompt:
          prompt.trim() ||
          `${days}-day ${destinationLabel(destination)} trip under RM ${budget || "any"}`,
        destination_id: destination,
        days: Number(days) || undefined,
        budget_cap: budget ? Number(budget) : undefined,
        travel_pace: pace,
        hidden_gem_focus: hiddenGems,
        dietary_restriction: profile?.preferences.dietary_restriction,
      });
      push({ title: "Itinerary ready", tone: "success" });
      router.push(`/itinerary/${itinerary.itinerary_id}`);
    } catch (caught) {
      const solverConflict = parseConflict(caught);
      if (solverConflict) setConflict(solverConflict);
      else setError(toApiError(caught));
    } finally {
      setGenerating(false);
    }
  };

  useEffect(() => {
    if (autoRan.current) return;
    if (search.get("prompt") && search.get("destination")) {
      autoRan.current = true;
      void generate();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <PageBody>
      <PageHeader
        title="Itinerary workspace"
        description="Describe the trip in a sentence. AI1 parses it, retrieves candidates, then solves the day-by-day schedule against your caps."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <ItineraryRepoMenu />
            <Link href="/discover" className={buttonStyles("secondary", "md")}>
              Browse places
            </Link>
          </div>
        }
      />

      <div className="mt-5 grid items-start gap-5 lg:grid-cols-[minmax(0,1.18fr)_minmax(0,1fr)]">
        <div className="min-w-0">
          <div className="panel overflow-hidden">
            <label htmlFor="planner-prompt" className="sr-only">
              Trip prompt
            </label>
            <textarea
              id="planner-prompt"
              value={prompt}
              onChange={(event) => setPrompt(event.target.value)}
              rows={3}
              placeholder="3-day Penang heritage & halal food trip under RM 800 — quiet cafés, not the tourist trail"
              className="block w-full resize-none bg-transparent px-4 py-4 text-[15px] leading-relaxed text-ink outline-none"
            />
            <div className="grid gap-3 border-t border-line px-4 py-3.5 sm:grid-cols-2">
              <Field label="Destination" htmlFor="planner-destination">
                <Select
                  id="planner-destination"
                  value={destination}
                  onChange={(event) => setDestination(event.target.value)}
                >
                  {DESTINATIONS.map((option) => (
                    <option key={option.id} value={option.id}>
                      {option.label}
                    </option>
                  ))}
                </Select>
              </Field>
              <Field label="Days" htmlFor="planner-days">
                <Input
                  id="planner-days"
                  type="number"
                  min={1}
                  max={21}
                  className="num"
                  value={days}
                  onChange={(event) => setDays(event.target.value)}
                />
              </Field>
              <Field label="Budget (RM)" htmlFor="planner-budget">
                <Input
                  id="planner-budget"
                  inputMode="numeric"
                  className="num"
                  placeholder="800"
                  value={budget}
                  onChange={(event) => setBudget(event.target.value.replace(/[^\d]/g, ""))}
                />
              </Field>
              <Field label="Travel pace" htmlFor="planner-pace">
                <Select
                  id="planner-pace"
                  value={pace}
                  onChange={(event) => setPace(event.target.value as TravelPace)}
                >
                  {paces.map((option) => (
                    <option key={option} value={option}>
                      {option}
                    </option>
                  ))}
                </Select>
              </Field>
              <div className="rounded-[10px] border border-line bg-paper/60 px-3 py-2.5 sm:col-span-2">
                <Switch
                  checked={hiddenGems}
                  onChange={setHiddenGems}
                  label="Hidden gem focus"
                  description="Trade a few headline landmarks for local spots."
                />
              </div>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line bg-paper/50 px-4 py-3">
              <p className="num text-[12px] text-ink-mute">POST /api/itinerary/generate</p>
              <Button
                size="md"
                loading={generating}
                onClick={generate}
                icon={<Sparkles className="size-4" aria-hidden />}
              >
                Generate optimised itinerary
              </Button>
            </div>
          </div>

          <div className="mt-3 flex flex-col gap-2">
            <GenerateProgress running={generating} />

            {error && <ErrorNotice error={error} title="Generation failed" />}

            {conflict && (
              <Callout
                tone="danger"
                title="No feasible plan for those constraints"
                action={
                  <Button
                    size="sm"
                    variant="secondary"
                    className="shrink-0 border-danger/25 bg-surface text-danger"
                    onClick={() => {
                      const raised = Math.round((Number(budget) || 800) * 1.2);
                      setBudget(String(raised));
                      setConflict(null);
                      push({
                        title: `Budget raised to ${money(raised)}`,
                        description: "Run generate again to solve with the new cap.",
                        tone: "info",
                      });
                    }}
                  >
                    Raise 20%
                  </Button>
                }
              >
                <p>{conflict.message}</p>
                {conflict.violated_constraints.length > 0 && (
                  <p className="num mt-1 text-[12px]">
                    unmet: {conflict.violated_constraints.join(", ")}
                  </p>
                )}
              </Callout>
            )}
          </div>

          <section className="mt-7" aria-labelledby="plans-heading">
            <div className="flex items-end justify-between gap-3">
              <h2 id="plans-heading" className="text-[15.5px] font-semibold tracking-[-0.015em] text-ink">
                Existing plans
              </h2>
              <Link
                href="/saved"
                className="text-[12.5px] font-medium text-brand-deep underline decoration-brand-deep/25 underline-offset-2 hover:decoration-brand-deep"
              >
                View all
              </Link>
            </div>
            <div className="mt-2.5">
              {!token ? (
                <EmptyState
                  compact
                  title="Sign in to reopen past plans"
                  description="Itineraries you generate are saved to your account, so you can pick them up on another device."
                  icon={<RouteIcon className="size-[18px]" aria-hidden />}
                  action={
                    <Link href="/login" className={buttonStyles("secondary", "sm")}>
                      Sign in
                    </Link>
                  }
                />
              ) : history.loading ? (
                <div className="card divide-y divide-line">
                  {[0, 1, 2].map((row) => (
                    <div key={row} className="flex items-center gap-3 p-3.5">
                      <Skeleton className="size-8 rounded-[8px]" />
                      <div className="flex-1 space-y-2">
                        <Skeleton className="h-3 w-2/5" />
                        <Skeleton className="h-2.5 w-1/3" />
                      </div>
                    </div>
                  ))}
                </div>
              ) : history.error ? (
                <ErrorNotice error={history.error} onRetry={history.refetch} compact />
              ) : (history.data?.items.length ?? 0) === 0 ? (
                <EmptyState
                  compact
                  title="No saved itineraries yet"
                  description="The plan you generate next will be listed here."
                  icon={<RouteIcon className="size-[18px]" aria-hidden />}
                />
              ) : (
                <ul className="card divide-y divide-line">
                  {history.data?.items.slice(0, 5).map((itinerary) => (
                    <li key={itinerary.itinerary_id}>
                      <Link
                        href={`/itinerary/${itinerary.itinerary_id}`}
                        className="flex items-center gap-3 px-3.5 py-3 transition-colors hover:bg-paper"
                      >
                        <span className="flex size-8 shrink-0 items-center justify-center rounded-[8px] bg-brand-wash text-brand-deep">
                          <RouteIcon className="size-3.5" aria-hidden />
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-[14px] font-medium text-ink">
                            {itinerary.title}
                          </span>
                          <span className="num mt-0.5 block text-[12px] text-ink-mute">
                            {dateRange(itinerary.start_date, itinerary.end_date)} ·{" "}
                            {money(itinerary.total_estimated_cost)}
                          </span>
                        </span>
                        <SolverBadge status={itinerary.solver_status} />
                        <ArrowRight className="size-3.5 shrink-0 text-line-strong" aria-hidden />
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </section>
        </div>

        <aside className="flex min-w-0 flex-col gap-3 lg:sticky lg:top-[74px]">
          <InteractiveRouteMap stops={[]} caption="No route loaded" />
          <div className="card p-4">
            <h2 className="flex items-center gap-1.5 text-[14.5px] font-semibold tracking-[-0.01em] text-ink">
              <ListChecks className="size-4 text-brand-deep" aria-hidden />
              What the solver enforces
            </h2>
            <ul className="mt-2.5 flex flex-col gap-2.5">
              {solverRules.map((rule) => (
                <li key={rule.label} className="flex gap-2.5">
                  <span aria-hidden className="mt-[7px] size-1.5 shrink-0 rounded-full bg-brand" />
                  <div>
                    <p className="text-[13.5px] font-medium leading-snug text-ink">{rule.label}</p>
                    <p className="mt-0.5 text-[12.5px] leading-relaxed text-ink-mute">{rule.detail}</p>
                  </div>
                </li>
              ))}
            </ul>
            <div className="mt-3 border-t border-line pt-3">
              <Link
                href="/budget"
                className="flex items-center justify-between gap-2 text-[13px] font-medium text-brand-deep hover:underline"
              >
                Set category caps
                <ArrowRight className="size-3.5" aria-hidden />
              </Link>
              <Link
                href="/safety"
                className="mt-2 flex items-center justify-between gap-2 text-[13px] font-medium text-brand-deep hover:underline"
              >
                Check destination warnings
                <ArrowRight className="size-3.5" aria-hidden />
              </Link>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-3 rounded-[12px] border border-line px-3.5 py-2.5 text-[12px] text-ink-mute">
            <span className="flex items-center gap-1.5">
              <MapPin className="size-3.5" aria-hidden /> {destinationLabel(destination)}
            </span>
            <span className="flex items-center gap-1.5">
              <CalendarDays className="size-3.5" aria-hidden /> {days || "—"} days
            </span>
            <span className="flex items-center gap-1.5">
              <Banknote className="size-3.5" aria-hidden /> {budget ? `RM ${budget}` : "no cap"}
            </span>
            <span className={cn("flex items-center gap-1.5", hiddenGems && "text-gem-ink")}>
              <Gem className="size-3.5" aria-hidden /> {hiddenGems ? "gems first" : "balanced"}
            </span>
            <span className="flex items-center gap-1.5">
              <ShieldCheck className="size-3.5" aria-hidden /> {pace}
            </span>
          </div>
        </aside>
      </div>
    </PageBody>
  );
}

export default function PlannerPage() {
  return (
    <Suspense
      fallback={
        <PageBody>
          <Skeleton className="h-7 w-64" />
          <Skeleton className="mt-4 h-40 w-full rounded-[14px]" />
        </PageBody>
      }
    >
      <PlannerInner />
    </Suspense>
  );
}
