"use client";

import { useEffect, useState } from "react";
import { CircleAlert, Trash2 } from "lucide-react";
import { cn } from "@/lib/cn";
import { money } from "@/lib/format";
import type { Itinerary, ReschedulePayload, TravelPace } from "@/types/travel";
import type { SolverConflict } from "@/services/api/itineraryApi";
import { Modal } from "@/components/ui/overlay";
import { Button } from "@/components/ui/button";
import { Field, Input, Select, Switch } from "@/components/ui/form";

const paces: TravelPace[] = ["Relaxed", "Moderate", "Packed"];

export function ConflictDialog({
  conflict,
  itinerary,
  open,
  onClose,
  onReschedule,
  submitting,
}: {
  conflict: SolverConflict | null;
  itinerary: Itinerary | null;
  open: boolean;
  onClose: () => void;
  onReschedule: (payload: ReschedulePayload) => void;
  submitting: boolean;
}) {
  const [budgetCap, setBudgetCap] = useState("");
  const [pace, setPace] = useState<TravelPace>("Moderate");
  const [hiddenGems, setHiddenGems] = useState(false);
  const [dropIds, setDropIds] = useState<string[]>([]);

  useEffect(() => {
    if (!itinerary) return;
    setBudgetCap(String(Math.round(itinerary.total_budget_cap)));
    setDropIds([]);
  }, [itinerary, open]);

  if (!conflict) return null;

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="These constraints can't all hold"
      description="The solver returned a conflict. Loosen one constraint and rerun the optimisation."
      size="lg"
      footer={
        <div className="flex items-center justify-between gap-3">
          <p className="text-[12.5px] text-ink-mute">POST /api/itinerary/&hellip;/reschedule</p>
          <div className="flex items-center gap-2">
            <Button variant="ghost" size="sm" onClick={onClose}>
              Keep current plan
            </Button>
            <Button
              size="sm"
              loading={submitting}
              onClick={() =>
                onReschedule({
                  adjusted_constraints: {
                    budget_cap: budgetCap ? Number(budgetCap) : undefined,
                    travel_pace: pace,
                    hidden_gem_focus: hiddenGems,
                    drop_item_ids: dropIds,
                  },
                  reason: conflict.message,
                })
              }
            >
              Reschedule
            </Button>
          </div>
        </div>
      }
    >
      <div className="flex flex-col gap-4">
        <div className="rounded-[12px] border border-danger/25 bg-danger-wash px-4 py-3">
          <p className="flex items-center gap-1.5 text-[13.5px] font-semibold text-danger">
            <CircleAlert className="size-4" aria-hidden />
            Solver status: CONFLICT
          </p>
          <p className="mt-1 text-[13.5px] leading-relaxed text-danger/90">{conflict.message}</p>
          {conflict.violated_constraints.length > 0 && (
            <div className="mt-2 flex flex-wrap gap-1.5">
              {conflict.violated_constraints.map((constraint) => (
                <span
                  key={constraint}
                  className="num rounded-[5px] border border-danger/25 bg-surface/70 px-1.5 py-0.5 text-[11.5px] font-medium text-danger"
                >
                  {constraint}
                </span>
              ))}
            </div>
          )}
          {conflict.suggestion && (
            <p className="mt-2 border-t border-danger/20 pt-2 text-[12.5px] text-danger/90">
              {conflict.suggestion}
            </p>
          )}
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <Field
            label="Raise the budget cap"
            htmlFor="conflict-budget"
            hint={itinerary ? `was ${money(itinerary.total_budget_cap)}` : undefined}
          >
            <div className="relative">
              <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[13px] text-ink-mute">
                RM
              </span>
              <Input
                id="conflict-budget"
                type="number"
                min={0}
                step={50}
                value={budgetCap}
                onChange={(event) => setBudgetCap(event.target.value)}
                className="num pl-9"
              />
            </div>
          </Field>
          <Field label="Travel pace" htmlFor="conflict-pace">
            <Select
              id="conflict-pace"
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
        </div>

        <Switch
          checked={hiddenGems}
          onChange={setHiddenGems}
          label="Prioritise hidden gems on the rerun"
          description="Nudges the ranker toward lesser-known POIs when the mainstream set is over budget."
        />

        {itinerary && itinerary.items.length > 0 && (
          <div>
            <p className="text-[13.5px] font-medium text-ink-soft">
              Drop stops to free up time or budget
            </p>
            <ul className="mt-2 max-h-52 overflow-y-auto rounded-[10px] border border-line">
              {itinerary.items.map((item, index) => {
                const dropped = dropIds.includes(item.item_id);
                return (
                  <li
                    key={item.item_id}
                    className={cn(
                      "flex items-center justify-between gap-3 border-b border-line px-3 py-2 last:border-b-0",
                      dropped && "bg-danger-wash/40",
                    )}
                  >
                    <div className="min-w-0">
                      <p className="truncate text-[13.5px] text-ink">
                        <span className="num mr-1.5 text-ink-mute">D{item.day_number}·{index + 1}</span>
                        {item.poi.name}
                      </p>
                      <p className="num text-[11.5px] text-ink-mute">{money(item.projected_cost)}</p>
                    </div>
                    <Button
                      size="sm"
                      variant={dropped ? "ghost" : "secondary"}
                      onClick={() =>
                        setDropIds((prev) =>
                          dropped
                            ? prev.filter((id) => id !== item.item_id)
                            : [...prev, item.item_id],
                        )
                      }
                      icon={<Trash2 className="size-3.5" aria-hidden />}
                    >
                      {dropped ? "Restore" : "Drop"}
                    </Button>
                  </li>
                );
              })}
            </ul>
          </div>
        )}
      </div>
    </Modal>
  );
}
