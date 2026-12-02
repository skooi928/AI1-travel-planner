"use client";

import { useEffect, useState } from "react";
import { Check } from "lucide-react";
import { cn } from "@/lib/cn";

const stages = [
  { label: "Parsing intent", detail: "Prompt → destination, duration, budget, pace" },
  { label: "Retrieving POIs", detail: "RAG retrieval with MMR diversity ranking" },
  { label: "CP-SAT constraint optimisation", detail: "Budget ceilings, hours, transit, dietary rules" },
  { label: "Generating RAG explanations", detail: "Grounded rationale and citations per stop" },
];

/**
 * Visualises the backend pipeline while one `/api/itinerary/generate` request is
 * in flight. Stages advance on a timer; the request itself is a single call.
 */
export function GenerateProgress({ running }: { running: boolean }) {
  const [stage, setStage] = useState(0);

  useEffect(() => {
    if (!running) {
      setStage(0);
      return;
    }
    setStage(0);
    const timer = window.setInterval(() => {
      setStage((current) => Math.min(current + 1, stages.length - 1));
    }, 1400);
    return () => window.clearInterval(timer);
  }, [running]);

  if (!running) return null;

  return (
    <div
      className="rounded-[12px] border border-line bg-surface p-4"
      role="status"
      aria-live="polite"
    >
      <div className="flex items-center justify-between gap-3">
        <p className="text-[13.5px] font-semibold text-ink">Building your itinerary</p>
        <p className="num text-[12.5px] text-ink-mute">
          step {Math.min(stage + 1, stages.length)} / {stages.length}
        </p>
      </div>

      <div aria-hidden className="mt-2.5 flex gap-1">
        {stages.map((_, index) => (
          <span
            key={index}
            className={cn(
              "h-[3px] flex-1 rounded-full transition-colors duration-300",
              index < stage ? "bg-brand" : index === stage ? "bg-gem" : "bg-line",
            )}
          />
        ))}
      </div>

      <ol className="mt-3 flex flex-col gap-2.5">
        {stages.map((item, index) => {
          const complete = index < stage;
          const active = index === stage;
          return (
            <li key={item.label} className="flex items-start gap-2.5">
              <span
                className={cn(
                  "mt-[2px] flex size-4 shrink-0 items-center justify-center rounded-full border text-[10px]",
                  complete && "border-brand-deep bg-brand-deep text-white",
                  active && "border-gem bg-gem-wash text-gem-ink",
                  !complete && !active && "border-line-strong text-ink-mute",
                )}
              >
                {complete ? <Check className="size-2.5" aria-hidden /> : <span aria-hidden className="size-1 rounded-full bg-current" />}
              </span>
              <div className="min-w-0">
                <p
                  className={cn(
                    "text-[13.5px] leading-snug",
                    active ? "font-semibold text-ink" : complete ? "text-ink-soft" : "text-ink-mute",
                  )}
                >
                  {item.label}
                  {active && <span className="ml-1.5 text-[12px] font-normal text-ink-mute">running…</span>}
                </p>
                {active && (
                  <p className="mt-0.5 text-[12.5px] leading-snug text-ink-mute">{item.detail}</p>
                )}
              </div>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
