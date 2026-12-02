"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Check, ChevronDown, Compass, Plus, Route as RouteIcon } from "lucide-react";
import { cn } from "@/lib/cn";
import { dateRange, money } from "@/lib/format";
import { useAuth } from "@/lib/auth";
import { useQuery } from "@/hooks/useApi";
import { userApi } from "@/services/api/userApi";
import type { ApiError } from "@/services/api/client";
import { Button, buttonStyles } from "@/components/ui/button";
import { Modal } from "@/components/ui/overlay";
import { ErrorNotice, Skeleton } from "@/components/ui/feedback";
import type { Itinerary } from "@/types/travel";

const MAX_ROWS = 5;

function RepoRow({
  itinerary,
  active,
  onPick,
  as = "menuitem",
}: {
  itinerary: Itinerary;
  active: boolean;
  onPick: () => void;
  as?: "menuitem" | "button";
}) {
  const content = (
    <>
      <span className="num mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-[4px] bg-brand-deep text-[10px] font-semibold text-mint">
        {String(itinerary.duration_days).padStart(2, "0")}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block truncate text-[13.5px] font-medium text-ink">
          {itinerary.title}
        </span>
        <span className="num mt-0.5 block truncate text-[11.5px] text-ink-mute">
          {itinerary.destination_name} · {dateRange(itinerary.start_date, itinerary.end_date)} ·{" "}
          {money(itinerary.total_estimated_cost)}
        </span>
      </span>
      {active && <Check className="mt-1 size-3.5 shrink-0 text-brand-deep" aria-hidden />}
    </>
  );

  const className = cn(
    "flex w-full items-start gap-2.5 rounded-[6px] px-2 py-2 text-left transition-colors",
    active ? "bg-brand-wash/70" : "hover:bg-brand-wash/50",
  );

  if (as === "button") {
    return (
      <button type="button" onClick={onPick} className={className}>
        {content}
      </button>
    );
  }

  return (
    <button type="button" role="menuitem" onClick={onPick} className={className}>
      {content}
    </button>
  );
}

function RepoSkeleton() {
  return (
    <div className="flex flex-col gap-1 p-1" aria-hidden>
      {[0, 1, 2].map((row) => (
        <div key={row} className="flex items-center gap-2.5 px-1 py-1.5">
          <Skeleton className="size-5 rounded-[4px]" />
          <div className="flex-1 space-y-1.5">
            <Skeleton className="h-2.5 w-3/5" />
            <Skeleton className="h-2 w-2/5" />
          </div>
        </div>
      ))}
    </div>
  );
}

/**
 * The itinerary "repo" picker: plans are workspaces, so a search, approval or
 * bookmark can be attributed to the plan it is meant for.
 */
export function RepoPanel({
  items,
  selectedId,
  onPick,
  onClear,
  loading,
  error,
  onRetry,
  signedIn,
  label,
}: {
  items: Itinerary[];
  selectedId: string | null;
  onPick: (itinerary: Itinerary) => void;
  onClear?: () => void;
  loading: boolean;
  error: ApiError | null;
  onRetry: () => void;
  signedIn: boolean;
  label: string;
}) {
  return (
    <div
      role="menu"
      aria-label={label}
      className="absolute left-0 top-[calc(100%+8px)] z-50 w-[22rem] max-w-[calc(100vw-2rem)] overflow-hidden rounded-[12px] border border-line bg-surface shadow-[0_28px_70px_-28px_rgba(0,16,91,0.35)]"
    >
      <div className="flex items-center justify-between gap-2 border-b border-line bg-paper/60 px-3 py-2">
        <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-ink-mute">
          Itineraries
        </p>
        {signedIn && !loading && !error && (
          <span className="num text-[11.5px] text-ink-mute">
            {items.length} {items.length === 1 ? "plan" : "plans"}
          </span>
        )}
      </div>

      <div className="max-h-[19rem] overflow-y-auto p-1.5">
        {!signedIn ? (
          <div className="px-2 py-3">
            <p className="text-[13.5px] font-medium text-ink">No plan in this session</p>
            <p className="mt-1 text-[12.5px] leading-relaxed text-ink-mute">
              Plans keep the route, the budget ceiling and the safety notes together. Sign in to
              keep them across devices.
            </p>
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <Link href="/planner" className={buttonStyles("primary", "sm")}>
                <Plus className="size-3.5" aria-hidden />
                Create an itinerary
              </Link>
              <Link href="/login" className={buttonStyles("secondary", "sm")}>
                Sign in
              </Link>
            </div>
          </div>
        ) : loading && items.length === 0 ? (
          <RepoSkeleton />
        ) : error ? (
          <div className="p-1.5">
            <ErrorNotice error={error} onRetry={onRetry} compact />
          </div>
        ) : items.length === 0 ? (
          <div className="px-2 py-3">
            <p className="text-[13.5px] font-medium text-ink">No itinerary yet</p>
            <p className="mt-1 text-[12.5px] leading-relaxed text-ink-mute">
              Nothing is scheduled until you ask. Start with a destination, a length and a cap.
            </p>
            <Link href="/planner" className={buttonStyles("primary", "sm", "mt-3")}>
              <Plus className="size-3.5" aria-hidden />
              Create an itinerary
            </Link>
          </div>
        ) : (
          <>
            {onClear && (
              <button
                type="button"
                role="menuitem"
                onClick={onClear}
                className={cn(
                  "mb-0.5 flex w-full items-center gap-2.5 rounded-[6px] px-2 py-2 text-left text-[13.5px] transition-colors",
                  selectedId ? "hover:bg-brand-wash/50" : "bg-brand-wash/70",
                )}
              >
                <span className="flex size-5 shrink-0 items-center justify-center rounded-[4px] border border-dashed border-line-strong">
                  <Compass className="size-3 text-ink-mute" aria-hidden />
                </span>
                <span className="flex-1 text-ink-soft">No plan — search everything</span>
                {!selectedId && <Check className="size-3.5 text-brand-deep" aria-hidden />}
              </button>
            )}
            <ul className="flex flex-col gap-0.5">
              {items.slice(0, MAX_ROWS).map((itinerary) => (
                <li key={itinerary.itinerary_id}>
                  <RepoRow
                    itinerary={itinerary}
                    active={itinerary.itinerary_id === selectedId}
                    onPick={() => onPick(itinerary)}
                  />
                </li>
              ))}
            </ul>
          </>
        )}
      </div>

      <div className="border-t border-line bg-paper/40 p-1.5">
        <Link
          href="/planner"
          className="flex items-center gap-2 rounded-[6px] px-2 py-2 text-[13.5px] font-medium text-brand-deep transition-colors hover:bg-brand-wash"
        >
          <Plus className="size-3.5 shrink-0" aria-hidden />
          New itinerary
          <span className="ml-auto text-[11.5px] font-normal text-ink-mute">
            sentence → schedule
          </span>
        </Link>
      </div>
    </div>
  );
}

function repoTriggerClass(active: boolean) {
  return cn(
    "flex h-[30px] max-w-[13rem] items-center gap-1.5 rounded-[5px] border py-0 pl-1 pr-1.5 text-[14px] font-medium transition-colors duration-150",
    active
      ? "border-brand-wash-deep bg-brand-wash text-brand-ink"
      : "border-line-strong bg-surface text-ink-soft hover:border-forest/40 hover:text-ink",
  );
}

/** Self-contained repo switcher for the itinerary workspace page. */
export function ItineraryRepoMenu({ className }: { className?: string }) {
  const pathname = usePathname();
  const router = useRouter();
  const { token } = useAuth();
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);

  const history = useQuery((signal) => userApi.getItineraryHistory(signal), [token], {
    enabled: Boolean(token),
  });
  const { refetch } = history;
  const items = history.data?.items ?? [];
  const currentId = pathname.match(/^\/itinerary\/([^/]+)/)?.[1] ?? null;
  const current = items.find((item) => item.itinerary_id === currentId) ?? items[0] ?? null;
  const onWorkspace = pathname === "/planner" || pathname.startsWith("/itinerary/");

  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!open) return;
    if (token) refetch();

    const onPointerDown = (event: MouseEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      setOpen(false);
      triggerRef.current?.focus();
    };

    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open, token, refetch]);

  const label = !token
    ? "New itinerary"
    : history.loading && !history.data
      ? "Loading plans…"
      : (current?.title ?? "New itinerary");

  return (
    <div ref={rootRef} className={cn("relative", className)}>
      <button
        ref={triggerRef}
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((value) => !value)}
        className={repoTriggerClass(onWorkspace || open)}
      >
        <span
          className={cn(
            "flex size-[22px] shrink-0 items-center justify-center rounded-[3px]",
            current
              ? "bg-brand-deep"
              : "border border-dashed border-line-strong bg-surface text-ink-mute",
          )}
        >
          {current ? (
            <RouteIcon className="size-3 text-mint" aria-hidden />
          ) : (
            <Plus className="size-3" aria-hidden />
          )}
        </span>
        <span className="truncate">{label}</span>
        <ChevronDown
          className={cn(
            "size-3 shrink-0 text-ink-mute transition-transform duration-150",
            open && "rotate-180",
          )}
          aria-hidden
        />
      </button>

      {open && (
        <RepoPanel
          items={items}
          selectedId={current?.itinerary_id ?? null}
          onPick={(itinerary) => {
            setOpen(false);
            router.push(`/itinerary/${itinerary.itinerary_id}`);
          }}
          loading={history.loading}
          error={history.error}
          onRetry={refetch}
          signedIn={Boolean(token)}
          label="Itineraries"
        />
      )}
    </div>
  );
}

/** Controlled repo picker for Discover: the chosen plan scopes the search. */
export function ItineraryRepoPicker({
  items,
  selectedId,
  onSelect,
  loading,
  error,
  onRetry,
  signedIn,
  className,
}: {
  items: Itinerary[];
  selectedId: string | null;
  onSelect: (itinerary: Itinerary | null) => void;
  loading: boolean;
  error: ApiError | null;
  onRetry: () => void;
  signedIn: boolean;
  className?: string;
}) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const selected = items.find((item) => item.itinerary_id === selectedId) ?? null;

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (event: MouseEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      setOpen(false);
      triggerRef.current?.focus();
    };
    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  return (
    <div ref={rootRef} className={cn("relative", className)}>
      <button
        ref={triggerRef}
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((value) => !value)}
        className={repoTriggerClass(Boolean(selected) || open)}
      >
        <span
          className={cn(
            "flex size-[22px] shrink-0 items-center justify-center rounded-[3px]",
            selected
              ? "bg-brand-deep"
              : "border border-dashed border-line-strong bg-surface text-ink-mute",
          )}
        >
          {selected ? (
            <RouteIcon className="size-3 text-mint" aria-hidden />
          ) : (
            <Plus className="size-3" aria-hidden />
          )}
        </span>
        <span className="truncate">{selected?.title ?? "Pick an itinerary"}</span>
        <ChevronDown
          className={cn(
            "size-3 shrink-0 text-ink-mute transition-transform duration-150",
            open && "rotate-180",
          )}
          aria-hidden
        />
      </button>

      {open && (
        <RepoPanel
          items={items}
          selectedId={selectedId}
          onPick={(itinerary) => {
            setOpen(false);
            onSelect(itinerary);
          }}
          onClear={() => {
            setOpen(false);
            onSelect(null);
          }}
          loading={loading}
          error={error}
          onRetry={onRetry}
          signedIn={signedIn}
          label="Search scope"
        />
      )}
    </div>
  );
}

/** Fallback when a place is approved, dismissed or bookmarked with no plan picked. */
export function ItineraryRepoDialog({
  open,
  onClose,
  items,
  loading,
  error,
  onRetry,
  signedIn,
  poiName,
  onChoose,
}: {
  open: boolean;
  onClose: () => void;
  items: Itinerary[];
  loading: boolean;
  error: ApiError | null;
  onRetry: () => void;
  signedIn: boolean;
  poiName?: string;
  onChoose: (itinerary: Itinerary) => void;
}) {
  return (
    <Modal
      open={open}
      onClose={onClose}
      size="sm"
      title="Add to which itinerary?"
      description={
        poiName
          ? `“${poiName}” is kept inside a plan, so choose the plan first.`
          : "Choose the plan this should be kept in."
      }
      footer={
        <div className="flex items-center justify-between gap-2">
          <Link href="/planner" className={buttonStyles("ghost", "sm")}>
            <Plus className="size-3.5" aria-hidden />
            New itinerary
          </Link>
          <Button variant="secondary" size="sm" onClick={onClose}>
            Cancel
          </Button>
        </div>
      }
    >
      {!signedIn ? (
        <p className="text-[13.5px] leading-relaxed text-ink-soft">
          Sign in to keep places inside a plan.{" "}
          <Link href="/login" className="font-medium text-brand-deep underline underline-offset-2">
            Sign in
          </Link>
        </p>
      ) : error ? (
        <ErrorNotice error={error} onRetry={onRetry} compact />
      ) : loading ? (
        <RepoSkeleton />
      ) : items.length === 0 ? (
        <div>
          <p className="text-[13.5px] font-medium text-ink">You have no itineraries yet</p>
          <p className="mt-1 text-[13px] leading-relaxed text-ink-soft">
            Generate one first — the places you approve will then have somewhere to live.
          </p>
        </div>
      ) : (
        <ul className="flex flex-col gap-1">
          {items.map((itinerary) => (
            <li key={itinerary.itinerary_id}>
              <RepoRow
                itinerary={itinerary}
                active={false}
                as="button"
                onPick={() => onChoose(itinerary)}
              />
            </li>
          ))}
        </ul>
      )}
    </Modal>
  );
}
