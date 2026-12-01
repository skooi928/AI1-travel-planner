"use client";

import { useMemo, useState } from "react";
import { Gem, MapPin, Navigation, X } from "lucide-react";
import { cn } from "@/lib/cn";
import { duration } from "@/lib/format";
import type { POICategory } from "@/types/travel";

export interface MapStop {
  id: string;
  name: string;
  latitude: number;
  longitude: number;
  sequence_order: number;
  category?: POICategory;
  is_hidden_gem?: boolean;
}

export interface RouteLeg {
  from_stop_id: string;
  to_stop_id: string;
  transit_duration_mins: number;
  mode?: "drive" | "walk" | "transit";
  /** Optional provider polyline as [lat, lng] pairs. */
  polyline?: [number, number][];
}

export interface InteractiveRouteMapProps {
  stops: MapStop[];
  routeLegs?: RouteLeg[];
  onMarkerClick?: (stop: MapStop) => void;
  activeStopId?: string;
  className?: string;
  /** Shown in the header chip, e.g. "Day 2 · 5 stops". */
  caption?: string;
}

const MAP_PROVIDER = process.env.NEXT_PUBLIC_MAP_PROVIDER;

function project(stops: MapStop[]) {
  if (stops.length === 0) return [] as { stop: MapStop; x: number; y: number }[];

  const lats = stops.map((stop) => stop.latitude);
  const lngs = stops.map((stop) => stop.longitude);
  const minLat = Math.min(...lats);
  const maxLat = Math.max(...lats);
  const minLng = Math.min(...lngs);
  const maxLng = Math.max(...lngs);
  const latSpan = maxLat - minLat || 0.01;
  const lngSpan = maxLng - minLng || 0.01;

  return stops.map((stop, index) => {
    if (stops.length === 1) return { stop, x: 50, y: 50 };
    // Slight deterministic spread keeps co-located stops readable.
    const jitterX = index % 2 === 0 ? 0 : 1.5;
    const jitterY = index % 3 === 0 ? 0 : -1.5;
    return {
      stop,
      x: 12 + ((stop.longitude - minLng) / lngSpan) * 76 + jitterX,
      y: 88 - ((stop.latitude - minLat) / latSpan) * 76 + jitterY,
    };
  });
}

/**
 * Modular map wrapper. Mount Leaflet / Mapbox / Google Maps behind this
 * component using NEXT_PUBLIC_MAP_PROVIDER; until then it renders the same
 * stops and legs as an honest, labelled schematic of their coordinates.
 */
export function InteractiveRouteMap({
  stops,
  routeLegs = [],
  onMarkerClick,
  activeStopId,
  className,
  caption,
}: InteractiveRouteMapProps) {
  const [selected, setSelected] = useState<string | null>(null);
  const points = useMemo(() => project(stops), [stops]);

  const totalTransit = routeLegs.reduce((sum, leg) => sum + leg.transit_duration_mins, 0);
  const selectedStop = stops.find((stop) => stop.id === selected) ?? null;
  const selectedLeg = selectedStop
    ? routeLegs.find((leg) => leg.to_stop_id === selectedStop.id)
    : undefined;

  const polyline = points
    .slice()
    .sort((a, b) => a.stop.sequence_order - b.stop.sequence_order)
    .map((point) => `${point.x},${point.y}`)
    .join(" ");

  return (
    <div className={cn("overflow-hidden rounded-[12px] border border-forest-deep/50 bg-forest-deep", className)}>
      <div className="relative h-[360px] sm:h-[420px]">
        {/* Map ground: graticule over the coordinate field */}
        <div
          aria-hidden
          className="absolute inset-0 opacity-[0.55]"
          style={{
            backgroundImage:
              "linear-gradient(to right, rgba(255,255,255,0.055) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.055) 1px, transparent 1px)",
            backgroundSize: "44px 44px",
          }}
        />
        <div
          aria-hidden
          className="absolute inset-0"
          style={{
            background:
              "radial-gradient(120% 90% at 18% 0%, rgba(96,97,182,0.55), transparent 64%)",
          }}
        />

        <div className="absolute inset-x-0 top-0 flex items-start justify-between gap-3 p-4">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-[3px] bg-white/10 px-2.5 py-1 text-[11.5px] font-medium text-accent-200 backdrop-blur-[1px]">
              <Navigation className="size-3" aria-hidden />
              {caption ?? `${stops.length} stop${stops.length === 1 ? "" : "s"}`}
            </span>
            {totalTransit > 0 && (
              <span className="num rounded-[3px] bg-white/10 px-2.5 py-1 text-[11.5px] text-accent-200">
                {duration(totalTransit)} in transit
              </span>
            )}
          </div>
          <span className="rounded-[3px] border border-white/15 px-2.5 py-1 text-[10.5px] font-medium uppercase tracking-[0.06em] text-accent-300">
            {MAP_PROVIDER ? MAP_PROVIDER : "Schematic"}
          </span>
        </div>

        {stops.length === 0 ? (
          <div className="absolute inset-0 flex flex-col items-center justify-center px-6 text-center">
            <span className="flex size-10 items-center justify-center rounded-[11px] border border-white/15 text-accent-300">
              <MapPin className="size-[18px]" aria-hidden />
            </span>
            <p className="mt-3 text-[13px] font-medium text-neutral-50">No stops to route yet</p>
            <p className="mt-1 max-w-[34ch] text-[12px] leading-relaxed text-accent-300">
              Stops appear here as soon as an itinerary loads for this day.
            </p>
          </div>
        ) : (
          <>
            <svg
              className="absolute inset-0 h-full w-full"
              viewBox="0 0 100 100"
              preserveAspectRatio="none"
              aria-hidden
            >
              <polyline
                points={polyline}
                fill="none"
                stroke="#c9b5e0"
                strokeWidth="2"
                strokeOpacity="0.95"
                vectorEffect="non-scaling-stroke"
                strokeLinejoin="round"
                strokeLinecap="round"
                strokeDasharray="1400"
                style={{ animation: "route-trace 1.6s cubic-bezier(0.16,1,0.3,1) both" }}
              />
              {routeLegs.length > 0 &&
                polyline.split(" ").slice(0, -1).map((point, index) => {
                  const [x, y] = point.split(",").map(Number);
                  return (
                                          <circle
                        key={`leg-${index}`}
                        cx={x}
                        cy={y}
                        r="0.9"
                        fill="#00105b"
                        stroke="#c9b5e0"
                        strokeWidth="0.28"
                        strokeOpacity="0.55"
                        vectorEffect="non-scaling-stroke"
                      />
                  );
                })}
            </svg>

            {points.map(({ stop, x, y }) => {
              const isActive = stop.id === selected || stop.id === activeStopId;
              return (
                <button
                  key={stop.id}
                  type="button"
                  onClick={() => {
                    setSelected((prev) => (prev === stop.id ? null : stop.id));
                    onMarkerClick?.(stop);
                  }}
                  aria-label={`Stop ${stop.sequence_order}: ${stop.name}`}
                  aria-pressed={isActive}
                  className={cn(
                    "display absolute flex size-[27px] -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-[5px] text-[14px] leading-none transition-[transform,background-color,color] duration-150 hover:scale-110",
                    isActive
                      ? "z-10 bg-gem text-gem-ink ring-2 ring-white/80"
                      : stop.is_hidden_gem
                        ? "bg-surface text-forest-deep ring-2 ring-gem"
                        : "bg-surface text-forest-deep ring-2 ring-white/40",
                  )}
                  style={{ left: `${x}%`, top: `${y}%` }}
                >
                  {stop.sequence_order}
                </button>
              );
            })}

            {selectedStop && (
              <div className="absolute inset-x-3 bottom-3 z-20 rounded-[8px] border border-mint/25 bg-[#00105b]/97 p-3 text-accent-200 sm:inset-x-auto sm:left-3 sm:max-w-[19rem]">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="flex items-center gap-1.5 text-[10.5px] font-medium uppercase tracking-[0.06em] text-accent-300">
                      Stop {selectedStop.sequence_order}
                      {selectedStop.is_hidden_gem && (
                        <span className="inline-flex items-center gap-0.5 text-gem">
                          <Gem className="size-2.5" aria-hidden /> gem
                        </span>
                      )}
                    </p>
                    <p className="mt-1 truncate text-[13px] font-semibold">{selectedStop.name}</p>
                    <p className="num mt-0.5 text-[11px] text-accent-300">
                      {selectedStop.latitude.toFixed(4)}, {selectedStop.longitude.toFixed(4)}
                      {selectedLeg ? ` · ${duration(selectedLeg.transit_duration_mins)} from previous` : ""}
                    </p>
                  </div>
                  <button
                    type="button"
                    aria-label="Dismiss stop details"
                    onClick={() => setSelected(null)}
                    className="rounded-[6px] p-1 text-accent-300 transition-colors hover:bg-white/10 hover:text-white"
                  >
                    <X className="size-3.5" aria-hidden />
                  </button>
                </div>
              </div>
            )}
          </>
        )}

        <div className="absolute bottom-3 right-3 hidden items-center gap-3 rounded-[4px] bg-[#00105b]/95 px-3 py-1.5 text-[10.5px] text-secondary-300 sm:flex">
          <span className="flex items-center gap-1.5">
            <span aria-hidden className="size-2 rounded-full bg-surface ring-1 ring-white/40" />
            Stop
          </span>
          <span className="flex items-center gap-1.5">
            <span aria-hidden className="size-2 rounded-full bg-gem" />
            Hidden gem
          </span>
        </div>
      </div>

      {!MAP_PROVIDER && (
        <p className="border-t border-white/10 px-4 py-2 text-[11px] leading-relaxed text-accent-300/80">
          Coordinate schematic. Mount Leaflet, Mapbox or Google Maps behind the{" "}
          <span className="num">NEXT_PUBLIC_MAP_PROVIDER</span> flag — stops, legs and click
          handlers are already wired.
        </p>
      )}
    </div>
  );
}
