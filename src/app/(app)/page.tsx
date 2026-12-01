"use client";

import { useState, type CSSProperties, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  ArrowUpRight,
  Banknote,
  CalendarDays,
  Gem,
  MapPin,
  Route as RouteIcon,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { cn } from "@/lib/cn";
import { DEFAULT_DESTINATION, DESTINATIONS, destinationLabel, QUICK_PROMPTS } from "@/lib/destinations";
import { dateRange, money } from "@/lib/format";
import { useAuth } from "@/lib/auth";
import { useQuery } from "@/hooks/useApi";
import { userApi } from "@/services/api/userApi";
import { API_BASE_URL } from "@/services/api/client";
import { Button, buttonStyles } from "@/components/ui/button";
import { Select } from "@/components/ui/form";
import { SolverBadge } from "@/components/ui/badge";
import { EmptyState, ErrorNotice, Skeleton } from "@/components/ui/feedback";
import { PageBody } from "@/components/layout/page-header";
import { MalaysiaMap } from "@/components/map/MalaysiaMap";

const delay = (ms: number) => ({ "--d": `${ms}ms` }) as CSSProperties;

export default function HomePage() {
  const router = useRouter();
  const { token, profile } = useAuth();

  const [prompt, setPrompt] = useState("");
  const [destination, setDestination] = useState<string>(DEFAULT_DESTINATION);
  const [days, setDays] = useState("3");
  const [budget, setBudget] = useState("");
  const [hiddenGems, setHiddenGems] = useState(true);

  const history = useQuery(
    (signal) => userApi.getItineraryHistory(signal),
    [token],
    { enabled: Boolean(token) },
  );

  const cap = budget || String(profile?.preferences.default_budget ?? "");

  const submit = (event: FormEvent) => {
    event.preventDefault();
    const params = new URLSearchParams();
    const effectivePrompt =
      prompt.trim() ||
      `${days}-day ${destinationLabel(destination)} trip${cap ? ` under RM ${cap}` : ""}${hiddenGems ? ", hidden gems first" : ""}`;
    params.set("prompt", effectivePrompt);
    if (destination) params.set("destination", destination);
    if (days) params.set("days", days);
    if (cap) params.set("budget", cap);
    if (hiddenGems) params.set("hidden", "1");
    router.push(`/planner?${params.toString()}`);
  };

  return (
    <>
      <section className="relative overflow-hidden bg-forest-deep">
        <div
          aria-hidden
          className="absolute inset-0"
          style={{
            background:
              "radial-gradient(110% 92% at 10% -14%, #26377a 0%, #00105b 46%, #000a3c 100%)",
          }}
        />

        <div className="relative mx-auto w-full max-w-[1360px] px-4 pb-9 pt-8 sm:px-6 sm:pb-11 sm:pt-11">
          <div className="grid gap-4 lg:grid-cols-[minmax(0,1.62fr)_minmax(0,1fr)] lg:items-end lg:gap-10">
            <h1
              className="reveal display text-[46px] uppercase leading-[0.93] text-neutral-50 sm:text-[56px] xl:text-[62px]"
              style={delay(0)}
            >
              Plan the trip.
              <br />
              The solver handles
              <br />
              the{" "}
              <span className="relative inline-block bg-gem px-2 pb-[0.06em] text-gem-ink">
                trade-offs
              </span>
              .
            </h1>

            <p
              className="reveal max-w-[46ch] text-[14.5px] leading-relaxed text-accent-300 lg:pb-1"
              style={delay(110)}
            >
              One sentence in. A day-by-day Malaysia itinerary out — inside your budget ceiling,
              with transit times, seasonal warnings, hidden gems, and a cited reason behind every
              stop.
            </p>
          </div>

          <div className="reveal relative mx-auto mt-2 w-full max-w-[1120px] sm:mt-1" style={delay(190)}>
            <MalaysiaMap selected={destination} onSelect={setDestination} />
          </div>

          <form onSubmit={submit} className="reveal relative z-10 mt-4 sm:mt-6" style={delay(300)}>
            <div className="overflow-hidden rounded-[14px] bg-surface shadow-[0_28px_70px_-34px_rgba(0,0,0,0.8)]">
              <label htmlFor="prompt" className="sr-only">
                Describe your trip
              </label>
              <textarea
                id="prompt"
                value={prompt}
                onChange={(event) => setPrompt(event.target.value)}
                rows={2}
                placeholder="e.g. 3-day Penang heritage & halal food trip under RM 800 — quiet cafés, not the usual tourist trail"
                className="block min-h-[72px] w-full resize-none bg-transparent px-4 py-4 text-[14.5px] leading-relaxed text-ink outline-none sm:px-5 sm:text-[15px]"
              />

              <div className="flex flex-wrap items-center gap-1.5 border-t border-line bg-paper/40 px-3 py-2.5">
                <span className="flex h-9 items-center rounded-[6px] border border-line-strong bg-surface pl-2.5 pr-1 transition-colors hover:border-forest/40 focus-within:border-brand">
                  <MapPin className="size-3.5 shrink-0 text-ink-mute" aria-hidden />
                  <Select
                    aria-label="Destination"
                    value={destination}
                    onChange={(event) => setDestination(event.target.value)}
                    className="h-8 w-auto min-w-[7.5rem] rounded-[4px] border-0 bg-transparent pl-1.5 pr-7 text-[12.5px] font-medium"
                  >
                    {DESTINATIONS.map((option) => (
                      <option key={option.id} value={option.id}>
                        {option.label}
                      </option>
                    ))}
                  </Select>
                </span>

                <span className="flex h-9 items-center gap-1.5 rounded-[6px] border border-line-strong bg-surface px-2.5 transition-colors hover:border-forest/40 focus-within:border-brand">
                  <CalendarDays className="size-3.5 shrink-0 text-ink-mute" aria-hidden />
                  <input
                    aria-label="Number of days"
                    type="number"
                    min={1}
                    max={21}
                    value={days}
                    onChange={(event) => setDays(event.target.value)}
                    className="num w-8 bg-transparent text-center text-[12.5px] font-medium text-ink outline-none"
                  />
                  <span className="text-[12.5px] text-ink-mute">days</span>
                </span>

                <span className="flex h-9 flex-1 items-center gap-1.5 rounded-[6px] border border-line-strong bg-surface px-2.5 transition-colors hover:border-forest/40 focus-within:border-brand sm:flex-none">
                  <Banknote className="size-3.5 shrink-0 text-ink-mute" aria-hidden />
                  <span className="text-[12px] text-ink-mute">RM</span>
                  <input
                    aria-label="Budget cap in ringgit"
                    inputMode="numeric"
                    placeholder={profile ? String(profile.preferences.default_budget) : "800"}
                    value={budget}
                    onChange={(event) => setBudget(event.target.value.replace(/[^\d]/g, ""))}
                    className="num w-14 bg-transparent text-[12.5px] font-medium text-ink outline-none placeholder:font-normal"
                  />
                </span>

                <button
                  type="button"
                  aria-pressed={hiddenGems}
                  onClick={() => setHiddenGems((value) => !value)}
                  className={cn(
                    "flex h-9 flex-1 items-center justify-center gap-1.5 rounded-[6px] border px-2.5 text-[12.5px] font-semibold transition-[background-color,border-color,color,box-shadow] duration-200 sm:flex-none sm:justify-start",
                    hiddenGems
                      ? "border-transparent bg-[linear-gradient(135deg,#6061b6_0%,#c9b5e0_100%)] text-primary-950 shadow-[inset_0_1px_0_rgba(252,249,236,0.55),0_1px_2px_rgba(0,16,91,0.18),0_8px_20px_-12px_rgba(96,97,182,0.9)]"
                      : "border-line-strong bg-surface text-ink-soft hover:border-gem/70 hover:bg-gem-wash/60 hover:text-ink",
                  )}
                >
                  <Gem
                    className={cn(
                      "size-3.5 transition-transform duration-200",
                      hiddenGems ? "fill-current text-primary-950" : "text-ink-mute",
                    )}
                    aria-hidden
                  />
                  Hidden gems
                </button>

                <Button
                  type="submit"
                  size="md"
                  className="w-full sm:ml-auto sm:w-auto"
                  disabled={!prompt.trim() && !destination}
                  icon={<Sparkles className="size-4" aria-hidden />}
                >
                  Generate itinerary
                </Button>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 border-t border-line bg-brand-wash/70 px-4 py-2">
                <p className="num text-[11.5px] leading-relaxed text-brand-ink">
                  Reading as: {days || "?"} days · {destinationLabel(destination)}
                  {cap ? ` · RM ${cap} cap` : " · no cap set"}
                  {hiddenGems ? " · hidden gems first" : ""}
                </p>
                <p className="num text-[10.5px] text-brand-deep/70">
                  POST /api/itinerary/generate · {API_BASE_URL.replace(/^https?:\/\//, "")}
                </p>
              </div>
            </div>
          </form>

          <div className="reveal mt-4 flex flex-wrap items-center gap-2" style={delay(400)}>
            <p className="mr-1 text-[10.5px] font-semibold uppercase tracking-[0.14em] text-mint/90">
              Start from a brief
            </p>
            {QUICK_PROMPTS.map((example) => (
              <button
                key={example}
                type="button"
                onClick={() => setPrompt(example)}
                className="group flex max-w-full items-center gap-1.5 rounded-[6px] border border-white/15 bg-white/[0.06] px-2.5 py-1.5 text-left text-[11.5px] text-accent-200 transition-colors hover:border-mint/50 hover:bg-white/[0.12] hover:text-white"
              >
                <span className="truncate">{example}</span>
                <ArrowUpRight
                  className="size-3 shrink-0 text-mint/60 transition-colors group-hover:text-gem"
                  aria-hidden
                />
              </button>
            ))}
          </div>
        </div>
        <div aria-hidden className="relative h-1 bg-gem" />
      </section>

      <PageBody className="pt-10 sm:pt-12">
        <div className="grid gap-8 lg:grid-cols-[minmax(0,1.55fr)_minmax(0,1fr)] lg:gap-12">
          <section aria-labelledby="recent-heading">
            <div className="flex items-end justify-between gap-3">
              <h2
                id="recent-heading"
                className="display text-[24px] uppercase leading-none tracking-[0.01em] text-ink"
              >
                Continue planning
              </h2>
              <Link
                href="/saved"
                className="text-[12px] font-medium text-brand-deep underline decoration-brand-deep/30 decoration-1 underline-offset-[3px] hover:decoration-brand-deep"
              >
                All saved plans
              </Link>
            </div>

            <div className="mt-3">
              {!token ? (
                <EmptyState
                  compact
                  title="Sign in to keep your plans"
                  description="Generated itineraries, bookmarks and budget history are stored against your account."
                  icon={<RouteIcon className="size-[18px]" aria-hidden />}
                  action={
                    <Link href="/login" className={buttonStyles("secondary", "sm")}>
                      Sign in
                    </Link>
                  }
                />
              ) : history.loading ? (
                <div className="card divide-y divide-line">
                  {[0, 1].map((row) => (
                    <div key={row} className="flex items-center gap-4 p-4">
                      <Skeleton className="size-9 rounded-[6px]" />
                      <div className="flex-1 space-y-2">
                        <Skeleton className="h-3.5 w-2/5" />
                        <Skeleton className="h-3 w-1/4" />
                      </div>
                      <Skeleton className="h-6 w-20 rounded-[4px]" />
                    </div>
                  ))}
                </div>
              ) : history.error ? (
                <ErrorNotice error={history.error} onRetry={history.refetch} compact />
              ) : (history.data?.items.length ?? 0) === 0 ? (
                <EmptyState
                  compact
                  title="No itineraries yet"
                  description="Your first generated plan will appear here, ready to reopen and rework."
                  icon={<RouteIcon className="size-[18px]" aria-hidden />}
                />
              ) : (
                <ul className="card divide-y divide-line">
                  {history.data?.items.map((itinerary) => (
                    <li key={itinerary.itinerary_id}>
                      <Link
                        href={`/itinerary/${itinerary.itinerary_id}`}
                        className="flex items-center gap-3 px-4 py-3 transition-colors hover:bg-brand-wash/50"
                      >
                        <span className="display flex size-9 shrink-0 items-center justify-center rounded-[6px] bg-brand-deep text-[15px] leading-none text-mint">
                          {String(itinerary.duration_days).padStart(2, "0")}
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-[13.5px] font-medium text-ink">
                            {itinerary.title}
                          </span>
                          <span className="num mt-0.5 block text-[11.5px] text-ink-mute">
                            {itinerary.destination_name} ·{" "}
                            {dateRange(itinerary.start_date, itinerary.end_date)} ·{" "}
                            {money(itinerary.total_estimated_cost)} of{" "}
                            {money(itinerary.total_budget_cap)}
                          </span>
                        </span>
                        <SolverBadge status={itinerary.solver_status} />
                        <ArrowRight className="size-4 shrink-0 text-line-strong" aria-hidden />
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </section>

          <aside className="flex min-w-0 flex-col gap-3">
            <div className="card p-4">
              <div className="flex items-center justify-between gap-3">
                <h2 className="display text-[20px] uppercase leading-none tracking-[0.02em] text-ink">
                  Your defaults
                </h2>
                <Link
                  href="/profile"
                  className="text-[11.5px] font-medium text-brand-deep underline decoration-brand-deep/30 underline-offset-2 hover:decoration-brand-deep"
                >
                  Edit
                </Link>
              </div>
              {profile ? (
                <dl className="mt-3 flex flex-col gap-2 text-[12px]">
                  {[
                    ["Budget ceiling", money(profile.preferences.default_budget)],
                    ["Dietary", profile.preferences.dietary_restriction],
                    ["Pace", profile.preferences.travel_pace],
                    ["Style", profile.preferences.preferred_itinerary_type],
                  ].map(([label, value]) => (
                    <div key={label} className="flex items-baseline justify-between gap-3">
                      <dt className="text-ink-mute">{label}</dt>
                      <dd className="truncate font-medium text-ink">{value}</dd>
                    </div>
                  ))}
                </dl>
              ) : (
                <p className="mt-2 text-[12px] leading-relaxed text-ink-mute">
                  No profile loaded. Sign in to reuse your dietary rule, travel pace and default
                  budget on every prompt.
                </p>
              )}
            </div>

            <Link
              href="/safety"
              className="group flex items-center gap-3 rounded-[12px] border border-brand-deep/20 bg-brand-deep px-4 py-3.5 transition-colors hover:bg-brand-ink"
            >
              <span className="flex size-8 shrink-0 items-center justify-center rounded-[6px] bg-gem text-gem-ink">
                <ShieldCheck className="size-4" aria-hidden />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-[12.5px] font-semibold text-white">
                  Before you go: safety briefing
                </span>
                <span className="mt-0.5 block text-[11.5px] leading-snug text-accent-300">
                  Monsoon risk, closures and advisories for your destination.
                </span>
              </span>
              <ArrowRight
                className="size-4 shrink-0 text-mint/60 transition-transform group-hover:translate-x-0.5"
                aria-hidden
              />
            </Link>
          </aside>
        </div>
      </PageBody>
    </>
  );
}
