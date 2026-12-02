"use client";

import { useState } from "react";
import { cn } from "@/lib/cn";
import { MALAYSIA_STATES, MALAYSIA_VIEW, MAP_DESTINATIONS } from "@/lib/malaysia-map";

/** Every state is selectable; only Melaka's destination id differs from its map id. */
const STATE_DESTINATION: Record<string, string> = { malacca: "melaka" };

const toDestination = (stateId: string) => STATE_DESTINATION[stateId] ?? stateId;
const toState = (destinationId: string) =>
  destinationId === "melaka" ? "malacca" : destinationId;

const SEA_LABELS = [{ text: "South China Sea", x: 340, y: 78 }];

type MalaysiaMapProps = {
  selected?: string | null;
  onSelect?: (destinationId: string) => void;
  className?: string;
};

export function MalaysiaMap({ selected, onSelect, className }: MalaysiaMapProps) {
  const [hovered, setHovered] = useState<string | null>(null);
  const hoveredState = hovered ? MALAYSIA_STATES.find((state) => state.id === hovered) : null;

  return (
    <div
      className={cn("relative w-full", className)}
      onMouseLeave={() => setHovered(null)}
    >
      <div className="relative aspect-[1000/332] w-full">
        <svg
          viewBox={`0 0 ${MALAYSIA_VIEW.width} ${MALAYSIA_VIEW.height}`}
          className="absolute inset-0 size-full overflow-visible"
          role="img"
          aria-label="Map of Malaysia; select any state to plan around it"
        >
          <g aria-hidden>
            {SEA_LABELS.map((sea) => (
              <text
                key={sea.text}
                x={sea.x}
                y={sea.y}
                fill="#c9b5e0"
                fillOpacity="0.5"
                fontSize="8"
                fontWeight="600"
                letterSpacing="1.6"
                style={{ textTransform: "uppercase" }}
              >
                {sea.text.toUpperCase()}
              </text>
            ))}
          </g>

          {/* Land */}
          <g>
            {MALAYSIA_STATES.map((state) => {
              const destination = toDestination(state.id);
              const isSelected = destination === selected;
              const isHovered = hovered === state.id;
              const select = () => onSelect?.(destination);

              return (
                <path
                  key={state.id}
                  d={state.d}
                  fillRule="evenodd"
                  strokeWidth={isSelected || isHovered ? 1.1 : 0.7}
                  className={cn(
                    "cursor-pointer transition-[fill,stroke] duration-200 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#c9b5e0]",
                    isSelected
                      ? "fill-gem stroke-[#fcf9ec]"
                      : isHovered
                        ? "fill-[#8f8ed2] stroke-[#00105b]"
                        : "fill-[#6061b6] stroke-[#00105b]/40",
                  )}
                  role="button"
                  tabIndex={0}
                  aria-label={`Plan around ${state.name}`}
                  aria-pressed={isSelected}
                  onMouseEnter={() => setHovered(state.id)}
                  onFocus={() => setHovered(state.id)}
                  onBlur={() => setHovered(null)}
                  onClick={select}
                  onKeyDown={(event) => {
                    if (event.key === "Enter" || event.key === " ") {
                      event.preventDefault();
                      select();
                    }
                  }}
                />
              );
            })}
          </g>

          {/* Selected land keeps its coastline readable over the yellow */}
          <g aria-hidden pointerEvents="none">
            {MALAYSIA_STATES.filter((state) => toDestination(state.id) === selected).map(
              (state) => (
                <path
                  key={state.id}
                  d={state.d}
                  fillRule="evenodd"
                  fill="none"
                  stroke="#000a3c"
                  strokeOpacity="0.35"
                  strokeWidth="0.8"
                />
              ),
            )}
          </g>
        </svg>

        {/* Hovered state name */}
        {hoveredState && toDestination(hoveredState.id) !== selected ? (
          <span
            className="pointer-events-none absolute z-20 -translate-x-1/2 -translate-y-[calc(100%+6px)] whitespace-nowrap rounded-[3px] border border-mint/30 bg-[#000a3c]/95 px-1.5 py-1 text-[11px] font-semibold uppercase leading-none tracking-[0.12em] text-mint"
            style={{
              left: `${(hoveredState.label.x / MALAYSIA_VIEW.width) * 100}%`,
              top: `${(hoveredState.label.y / MALAYSIA_VIEW.height) * 100}%`,
            }}
          >
            {hoveredState.name}
          </span>
        ) : null}

        <p className="pointer-events-none absolute bottom-0 left-0 hidden text-[10px] uppercase leading-none tracking-[0.12em] text-[#c9b5e0]/60 sm:block">
          Borders: geoBoundaries · CC BY 4.0
        </p>

        <p className="pointer-events-none absolute bottom-0 right-0 hidden text-[10.5px] uppercase leading-none tracking-[0.12em] text-[#c9b5e0]/70 sm:block">
          Click or tab to any state to set the destination
        </p>

        {/* Destination markers */}
        {MAP_DESTINATIONS.map((destination) => {
          const isSelected = destination.id === selected;
          return (
            <button
              key={destination.id}
              type="button"
              aria-pressed={isSelected}
              aria-label={`Plan around ${destination.label}`}
              onMouseEnter={() => setHovered(toState(destination.id))}
              onFocus={() => setHovered(toState(destination.id))}
              onBlur={() => setHovered(null)}
              onClick={() => onSelect?.(destination.id)}
              className="group absolute z-10 hidden size-11 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gem sm:flex"
              style={{
                left: `${(destination.x / MALAYSIA_VIEW.width) * 100}%`,
                top: `${(destination.y / MALAYSIA_VIEW.height) * 100}%`,
              }}
            >
              <span
                aria-hidden
                className={cn(
                  "block size-[9px] rounded-full ring-2 transition-[background-color,transform,box-shadow] duration-200",
                  isSelected
                    ? "scale-125 bg-[#00105b] ring-[#fcf9ec]/70 shadow-[0_0_0_4px_rgba(252,249,236,0.16)]"
                    : "bg-[#fcf9ec] ring-[#00105b]/50 group-hover:scale-125 group-hover:bg-[#c9b5e0] group-hover:ring-[#00105b]/40",
                )}
              />
              <span
                aria-hidden
                className={cn(
                  "pointer-events-none absolute top-1/2 flex -translate-y-1/2 items-center whitespace-nowrap text-[11px] font-semibold uppercase leading-none tracking-[0.12em] transition-colors",
                  destination.side === "right"
                    ? "left-1/2 ml-[7px] flex-row"
                    : "right-1/2 mr-[7px] flex-row-reverse",
                  isSelected ? "text-[#fcf9ec]" : "text-[#fcf9ec]/80 group-hover:text-white",
                )}
              >
                <span
                  aria-hidden
                  className={cn(
                    "h-px w-2.5",
                    destination.side === "right" ? "mr-1.5" : "ml-1.5",
                    isSelected ? "bg-[#fcf9ec]/70" : "bg-[#fcf9ec]/40",
                  )}
                />
                {destination.label}
              </span>
            </button>
          );
        })}
      </div>

      <p className="mt-2 text-[10.5px] uppercase leading-none tracking-[0.12em] text-[#c9b5e0]/70 sm:hidden">
        Tap a state to set its destination
      </p>
    </div>
  );
}
