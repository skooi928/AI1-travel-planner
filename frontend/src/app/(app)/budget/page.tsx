"use client";

import { Suspense, useEffect, useMemo, useState, type FormEvent } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  BedDouble,
  BusFront,
  Compass,
  Plus,
  Receipt,
  Ticket,
  UtensilsCrossed,
  Wallet,
} from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { cn } from "@/lib/cn";
import { money, todayIso } from "@/lib/format";
import { useAuth } from "@/lib/auth";
import { useQuery } from "@/hooks/useApi";
import { budgetApi } from "@/services/api/budgetApi";
import { userApi } from "@/services/api/userApi";
import { toApiError, type ApiError } from "@/services/api/client";
import type { BudgetConstraints, BudgetSummary, BudgetCategory, Deal } from "@/types/travel";
import { PageBody, PageHeader, SectionHeading } from "@/components/layout/page-header";
import { Button, buttonStyles } from "@/components/ui/button";
import { Field, Input, Select, RangeField } from "@/components/ui/form";
import { Badge } from "@/components/ui/badge";
import { Callout, EmptyState, ErrorNotice, Skeleton, TableSkeleton } from "@/components/ui/feedback";
import { useToast } from "@/components/ui/toast";

const categoryMeta: Record<BudgetCategory, { Icon: typeof BedDouble; color: string }> = {
  Accommodation: { Icon: BedDouble, color: "#00105B" },
  Transport: { Icon: BusFront, color: "#6061B6" },
  Food: { Icon: UtensilsCrossed, color: "#8A64B6" },
  Attractions: { Icon: Ticket, color: "#4D4D9E" },
};

function BudgetTools() {
  const search = useSearchParams();
  const { token } = useAuth();
  const { push } = useToast();

  const history = useQuery((signal) => userApi.getItineraryHistory(signal), [token], {
    enabled: Boolean(token),
  });

  const trips = useMemo(() => history.data?.items ?? [], [history.data]);
  const [tripId, setTripId] = useState(search.get("trip") ?? "");

  useEffect(() => {
    if (!tripId && trips.length > 0) setTripId(trips[0].itinerary_id);
  }, [trips, tripId]);

  const trip = trips.find((item) => item.itinerary_id === tripId);

  const summary = useQuery(
    (signal) => budgetApi.getSummary(tripId, signal),
    [tripId],
    { enabled: Boolean(tripId) },
  );

  const deals = useQuery(
    (signal) =>
      budgetApi.getDeals(
        {
          destination: trip?.destination_id ?? "",
          budget_cap: trip?.total_budget_cap ?? 0,
          depart_at: trip?.start_date,
          return_at: trip?.end_date,
        },
        signal,
      ),
    [tripId, trip?.destination_id, trip?.total_budget_cap, trip?.start_date, trip?.end_date],
    { enabled: Boolean(tripId && trip) },
  );

  const [total, setTotal] = useState("1500");
  const [accommodation, setAccommodation] = useState("520");
  const [transport, setTransport] = useState("280");
  const [food, setFood] = useState("380");
  const [attractions, setAttractions] = useState("220");
  const [threshold, setThreshold] = useState(85);
  const [savingConstraints, setSavingConstraints] = useState(false);
  const [constraintError, setConstraintError] = useState<ApiError | null>(null);
  const [localSummary, setLocalSummary] = useState<BudgetSummary | null>(null);

  useEffect(() => {
    if (summary.data) {
      setLocalSummary(summary.data);
      setThreshold(summary.data.alert_threshold_pct);
    }
  }, [summary.data]);

  const data = localSummary;

  const capsSum = Number(accommodation) + Number(transport) + Number(food) + Number(attractions);
  const capsOverTotal = Number(total) > 0 && capsSum > Number(total);

  const saveConstraints = async (event: FormEvent) => {
    event.preventDefault();
    if (!tripId) return;
    setSavingConstraints(true);
    setConstraintError(null);
    const payload: BudgetConstraints = {
      trip_id: tripId,
      total_budget: Number(total) || 0,
      accommodation_cap: Number(accommodation) || 0,
      transport_cap: Number(transport) || 0,
      food_cap: Number(food) || 0,
      attraction_cap: Number(attractions) || 0,
      alert_threshold_pct: threshold,
    };
    try {
      const response = await budgetApi.setConstraints(payload);
      if (response.summary) setLocalSummary(response.summary);
      else summary.refetch();
      push({
        title: "Budget ceilings saved",
        description: "New itineraries are solved against these caps.",
        tone: "success",
      });
    } catch (error) {
      setConstraintError(toApiError(error));
    } finally {
      setSavingConstraints(false);
    }
  };

  const [expenseAmount, setExpenseAmount] = useState("");
  const [expenseCategory, setExpenseCategory] = useState<BudgetCategory>("Food");
  const [expenseDescription, setExpenseDescription] = useState("");
  const [expenseDate, setExpenseDate] = useState(todayIso());
  const [recordingExpense, setRecordingExpense] = useState(false);

  const recordExpense = async (event: FormEvent) => {
    event.preventDefault();
    if (!tripId || !expenseAmount) return;
    setRecordingExpense(true);
    try {
      const response = await budgetApi.recordExpense({
        trip_id: tripId,
        amount: Number(expenseAmount),
        category: expenseCategory,
        description: expenseDescription.trim() || `${expenseCategory} expense`,
        expense_date: expenseDate,
      });
      setLocalSummary(response.summary);
      setExpenseAmount("");
      setExpenseDescription("");
      push({
        title: `${money(Number(expenseAmount))} recorded`,
        description: response.summary.threshold_exceeded
          ? "You are past the alert threshold."
          : undefined,
        tone: response.summary.threshold_exceeded ? "warning" : "success",
      });
    } catch (error) {
      push({ title: "Expense not recorded", description: toApiError(error).reason, tone: "error" });
    } finally {
      setRecordingExpense(false);
    }
  };

  const breakdown = data?.category_breakdown ?? [];
  const chartData = breakdown.map((row) => ({
    category: row.category,
    spent: row.spent,
    cap: row.cap,
  }));

  const spentRatio =
    data && data.total_budget > 0 ? (data.total_spent / data.total_budget) * 100 : 0;

  return (
    <PageBody>
      <PageHeader
        title="Budget tracker"
        description="Hard ceilings in ringgit, category caps, and an itemised ledger. The solver refuses plans that break these numbers."
        actions={
          trips.length > 0 ? (
            <label className="flex items-center gap-2 text-[13px] text-ink-mute">
              Trip
              <Select
                aria-label="Select trip"
                value={tripId}
                onChange={(event) => {
                  setTripId(event.target.value);
                  setLocalSummary(null);
                }}
                className="w-[15rem]"
              >
                {trips.map((item) => (
                  <option key={item.itinerary_id} value={item.itinerary_id}>
                    {item.title}
                  </option>
                ))}
              </Select>
            </label>
          ) : undefined
        }
      />

      {!token ? (
        <div className="mt-5">
          <EmptyState
            title="Sign in to track a budget"
            description="Budget constraints and expenses are stored against your account and a specific trip."
            icon={<Wallet className="size-[18px]" aria-hidden />}
            action={
              <Link href="/login" className={buttonStyles("primary", "md")}>
                Sign in
              </Link>
            }
          />
        </div>
      ) : !tripId ? (
        <div className="mt-5">
          {history.loading ? (
            <Skeleton className="h-32 w-full rounded-[14px]" />
          ) : history.error ? (
            <ErrorNotice error={history.error} onRetry={history.refetch} />
          ) : (
            <EmptyState
              title="No trip to budget yet"
              description="Generate an itinerary first — the budget tracker binds its caps and expenses to that trip."
              icon={<Compass className="size-[18px]" aria-hidden />}
              action={
                <Link href="/planner" className={buttonStyles("primary", "md")}>
                  Generate an itinerary
                </Link>
              }
            />
          )}
        </div>
      ) : (
        <>
          {data?.threshold_exceeded && (
            <Callout
              tone="danger"
              className="mt-5"
              title="Budget threshold exceeded"
              action={
                <Link href="/planner" className={buttonStyles("secondary", "sm", "shrink-0 border-danger/25 bg-surface text-danger")}>
                  Reschedule
                </Link>
              }
            >
              {money(data.total_spent)} spent against a {money(data.total_budget)} ceiling —{" "}
              {Math.round(spentRatio)}% used, threshold set at {data.alert_threshold_pct}%.
            </Callout>
          )}

          <div className="card mt-5 divide-y divide-line sm:grid sm:grid-cols-3 sm:divide-x sm:divide-y-0">
            {[
              { label: "Total budget", value: data ? money(data.total_budget) : null },
              { label: "Spent so far", value: data ? money(data.total_spent) : null },
              {
                label: "Remaining",
                value: data ? money(data.remaining_balance) : null,
                tone: data && data.remaining_balance < 0 ? "text-danger" : "text-ink",
              },
            ].map((stat) => (
              <div key={stat.label} className="px-4 py-3.5">
                <p className="text-[12.5px] text-ink-mute">{stat.label}</p>
                {stat.value === null ? (
                  summary.loading ? (
                    <Skeleton className="mt-1.5 h-6 w-24" />
                  ) : (
                    <p className="num mt-1 text-[18px] font-medium text-ink-mute">RM —</p>
                  )
                ) : (
                  <p className={cn("num mt-1 text-[19px] font-semibold tracking-[-0.02em]", stat.tone ?? "text-ink")}>
                    {stat.value}
                  </p>
                )}
              </div>
            ))}
          </div>

          <div className="mt-5 grid items-start gap-5 lg:grid-cols-[minmax(0,1.32fr)_minmax(0,1fr)]">
            <section className="panel p-4">
              <SectionHeading
                title="Category spend vs cap"
                description="Amber bars overrun their cap; the rest sit inside it."
                actions={<Badge tone="neutral">{breakdown.length || 4} categories</Badge>}
              />

              <div className="mt-4">
                {summary.loading && !data ? (
                  <div className="flex flex-col gap-3" aria-busy>
                    {[0, 1, 2, 3].map((row) => (
                      <Skeleton key={row} className="h-9 w-full" />
                    ))}
                  </div>
                ) : summary.error && !data ? (
                  <ErrorNotice error={summary.error} onRetry={summary.refetch} compact />
                ) : chartData.length === 0 ? (
                  <EmptyState
                    compact
                    title="No category data yet"
                    description="Save constraints, then the backend returns spend against each cap."
                    icon={<Wallet className="size-[18px]" aria-hidden />}
                  />
                ) : (
                  <div className="h-[236px] w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart
                        data={chartData}
                        layout="vertical"
                        margin={{ top: 4, right: 8, bottom: 0, left: 4 }}
                        barGap={2}
                      >
                        <CartesianGrid horizontal={false} stroke="var(--color-line)" />
                        <XAxis
                          type="number"
                          tickFormatter={(value: number) => `${value}`}
                          tick={{ fontSize: 11.5, fill: "#625e7a" }}
                          axisLine={false}
                          tickLine={false}
                        />
                        <YAxis
                          type="category"
                          dataKey="category"
                          width={96}
                          tick={{ fontSize: 12, fill: "#35325a" }}
                          axisLine={false}
                          tickLine={false}
                        />
                        <Tooltip
                          cursor={{ fill: "rgba(96,97,182,0.07)" }}
                          contentStyle={{
                            borderRadius: 10,
                            border: "1px solid #ded8c9",
                            fontSize: 13,
                            boxShadow: "0 10px 24px -14px rgba(0,16,91,0.25)",
                          }}
                          formatter={(value, name) => [
                            money(Number(value)),
                            name === "spent" ? "Spent" : "Cap",
                          ]}
                        />
                        <Bar dataKey="cap" name="cap" fill="#ded8c9" radius={[3, 3, 3, 3]} barSize={9} />
                        <Bar dataKey="spent" name="spent" radius={[3, 3, 3, 3]} barSize={9}>
                          {chartData.map((row) => (
                            <Cell
                              key={row.category}
                              fill={row.cap > 0 && row.spent > row.cap ? "#7A2B4E" : categoryMeta[row.category as BudgetCategory]?.color ?? "#00105B"}
                            />
                          ))}
                        </Bar>
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                )}
              </div>

              {breakdown.length > 0 && (
                <ul className="mt-3 flex flex-col gap-2 border-t border-line pt-3">
                  {breakdown.map((row) => {
                    const meta = categoryMeta[row.category];
                    const pct = row.cap > 0 ? Math.min((row.spent / row.cap) * 100, 100) : 0;
                    const over = row.cap > 0 && row.spent > row.cap;
                    return (
                      <li key={row.category} className="flex items-center gap-3">
                        <meta.Icon className="size-3.5 shrink-0 text-ink-mute" aria-hidden />
                        <span className="w-[6.5rem] shrink-0 text-[12.5px] text-ink-soft">
                          {row.category}
                        </span>
                        <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-surface-sunk">
                          <span
                            className={cn("block h-full rounded-full", over ? "bg-danger" : "bg-brand")}
                            style={{ width: `${Math.max(pct, 1)}%` }}
                          />
                        </span>
                        <span className="num w-[7.5rem] shrink-0 text-right text-[12px] text-ink-mute">
                          {money(row.spent)} / {money(row.cap)}
                        </span>
                      </li>
                    );
                  })}
                </ul>
              )}
            </section>

            <section className="panel p-4">
              <SectionHeading
                title="Set constraints"
                description="Caps are hard limits passed to the solver."
              />
              <form onSubmit={saveConstraints} className="mt-4 flex flex-col gap-3">
                {constraintError && <ErrorNotice error={constraintError} compact />}
                <Field label="Total trip budget" htmlFor="total-budget" hint="MYR">
                  <div className="relative">
                    <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[13px] text-ink-mute">
                      RM
                    </span>
                    <Input
                      id="total-budget"
                      inputMode="numeric"
                      className="num pl-9"
                      value={total}
                      onChange={(event) => setTotal(event.target.value.replace(/[^\d]/g, ""))}
                    />
                  </div>
                </Field>

                <div className="grid grid-cols-2 gap-3">
                  {[
                    { id: "cap-stay", label: "Accommodation", value: accommodation, set: setAccommodation },
                    { id: "cap-transport", label: "Transport", value: transport, set: setTransport },
                    { id: "cap-food", label: "Food & beverage", value: food, set: setFood },
                    { id: "cap-attractions", label: "Attractions", value: attractions, set: setAttractions },
                  ].map((cap) => (
                    <Field key={cap.id} label={cap.label} htmlFor={cap.id}>
                      <Input
                        id={cap.id}
                        inputMode="numeric"
                        className="num"
                        value={cap.value}
                        onChange={(event) => cap.set(event.target.value.replace(/[^\d]/g, ""))}
                      />
                    </Field>
                  ))}
                </div>

                <RangeField
                  label="Alert threshold"
                  value={threshold}
                  min={50}
                  max={100}
                  step={5}
                  suffix="%"
                  onChange={setThreshold}
                  hint="Warn me once spending passes this share of the total."
                />

                <div
                  className={cn(
                    "num flex items-center justify-between rounded-[8px] border px-3 py-2 text-[12.5px]",
                    capsOverTotal
                      ? "border-danger/25 bg-danger-wash text-danger"
                      : "border-line bg-paper text-ink-mute",
                  )}
                >
                  <span>Category caps</span>
                  <span>
                    {money(capsSum)} / {money(Number(total) || 0)}
                  </span>
                </div>

                <Button type="submit" loading={savingConstraints} className="mt-1 w-full">
                  Save constraints
                </Button>
              </form>
              <p className="num mt-2.5 text-[11.5px] leading-relaxed text-ink-mute">
                POST /api/budget/constraints · trip {tripId.slice(0, 12)}
              </p>
            </section>
          </div>

          <div className="mt-5 grid items-start gap-5 lg:grid-cols-[minmax(0,1.32fr)_minmax(0,1fr)]">
            <section className="panel overflow-hidden">
              <div className="px-4 pt-4">
                <SectionHeading
                  title="Expense ledger"
                  description="Add spend as it happens; the summary updates on every entry."
                  actions={
                    <Badge tone="neutral">
                      <Receipt className="size-3" aria-hidden />
                      {data?.expenses.length ?? 0}
                    </Badge>
                  }
                />
              </div>

              <form onSubmit={recordExpense} className="mt-3 border-y border-line bg-paper/50 px-4 py-3">
                <div className="grid gap-2 sm:grid-cols-[7rem_minmax(0,1fr)_9rem_8rem_auto]">
                  <label className="sr-only" htmlFor="expense-amount">
                    Amount
                  </label>
                  <Input
                    id="expense-amount"
                    inputMode="decimal"
                    placeholder="RM 0"
                    className="num"
                    value={expenseAmount}
                    onChange={(event) => setExpenseAmount(event.target.value.replace(/[^\d.]/g, ""))}
                  />
                  <label className="sr-only" htmlFor="expense-description">
                    Description
                  </label>
                  <Input
                    id="expense-description"
                    placeholder="What was it for?"
                    value={expenseDescription}
                    onChange={(event) => setExpenseDescription(event.target.value)}
                  />
                  <label className="sr-only" htmlFor="expense-category">
                    Category
                  </label>
                  <Select
                    id="expense-category"
                    value={expenseCategory}
                    onChange={(event) => setExpenseCategory(event.target.value as BudgetCategory)}
                  >
                    {(Object.keys(categoryMeta) as BudgetCategory[]).map((category) => (
                      <option key={category} value={category}>
                        {category}
                      </option>
                    ))}
                  </Select>
                  <label className="sr-only" htmlFor="expense-date">
                    Date
                  </label>
                  <Input
                    id="expense-date"
                    type="date"
                    className="num"
                    value={expenseDate}
                    onChange={(event) => setExpenseDate(event.target.value)}
                  />
                  <Button
                    type="submit"
                    size="md"
                    loading={recordingExpense}
                    disabled={!expenseAmount}
                    icon={<Plus className="size-4" aria-hidden />}
                  >
                    Add
                  </Button>
                </div>
              </form>

              <div className="px-4 py-3">
                {summary.loading && !data ? (
                  <TableSkeleton rows={4} cols={4} />
                ) : summary.error && !data ? (
                  <ErrorNotice error={summary.error} onRetry={summary.refetch} compact />
                ) : !data || data.expenses.length === 0 ? (
                  <EmptyState
                    compact
                    title="Nothing logged yet"
                    description="Every entry here counts against its category cap and the trip total."
                    icon={<Receipt className="size-[18px]" aria-hidden />}
                  />
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full min-w-[34rem] border-collapse text-[13.5px]">
                      <thead>
                        <tr className="border-b border-line text-left">
                          {["Date", "Description", "Category", "Amount"].map((heading) => (
                            <th
                              key={heading}
                              scope="col"
                              className={cn(
                                "pb-2 font-medium text-ink-mute",
                                heading === "Amount" && "text-right",
                              )}
                            >
                              {heading}
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {data.expenses.map((expense) => (
                          <tr key={expense.expense_id} className="border-b border-line last:border-b-0">
                            <td className="num py-2.5 pr-3 text-ink-mute">{expense.expense_date}</td>
                            <td className="py-2.5 pr-3 text-ink">{expense.description}</td>
                            <td className="py-2.5 pr-3 text-ink-soft">{expense.category}</td>
                            <td className="num py-2.5 text-right font-medium text-ink">
                              {money(expense.amount)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </section>

            <section>
              <SectionHeading
                title="Best-value deals"
                description="Transport and stay options under the remaining cap."
              />
              <div className="mt-3 flex flex-col gap-2">
                {deals.loading ? (
                  <>
                    <Skeleton className="h-[86px] rounded-[12px]" />
                    <Skeleton className="h-[86px] rounded-[12px]" />
                  </>
                ) : deals.error ? (
                  <ErrorNotice error={deals.error} onRetry={deals.refetch} compact />
                ) : (deals.data?.items.length ?? 0) === 0 ? (
                  <EmptyState
                    compact
                    title="No deals returned"
                    description="The budget service found nothing under this cap for the destination."
                    icon={<Ticket className="size-[18px]" aria-hidden />}
                  />
                ) : (
                  deals.data?.items.map((deal: Deal) => (
                    <article key={deal.deal_id} className="card p-3.5">
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <Badge tone="brand">{deal.deal_type}</Badge>
                            <span className="text-[12.5px] text-ink-mute">{deal.provider}</span>
                          </div>
                          <h3 className="mt-1.5 text-[14px] font-semibold leading-snug text-ink">
                            {deal.title}
                          </h3>
                          {deal.description && (
                            <p className="mt-0.5 line-clamp-2 text-[12.5px] leading-relaxed text-ink-mute">
                              {deal.description}
                            </p>
                          )}
                        </div>
                        <div className="shrink-0 text-right">
                          <p className="num text-[15px] font-semibold text-ink">{money(deal.price)}</p>
                          {deal.baseline_price && deal.baseline_price > deal.price && (
                            <p className="num text-[12px] text-ink-mute line-through">
                              {money(deal.baseline_price)}
                            </p>
                          )}
                        </div>
                      </div>
                      <div className="mt-2 flex items-center justify-between gap-2 border-t border-line pt-2">
                        {deal.savings ? (
                          <Badge tone="ok">Saves {money(deal.savings)}</Badge>
                        ) : (
                          <span className="text-[12px] text-ink-mute">Within cap</span>
                        )}
                        {deal.booking_url ? (
                          <a
                            href={deal.booking_url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-[12.5px] font-medium text-brand-deep hover:underline"
                          >
                            View deal
                          </a>
                        ) : (
                          <span className="text-[12px] text-ink-mute">No booking link</span>
                        )}
                      </div>
                    </article>
                  ))
                )}
              </div>
            </section>
          </div>
        </>
      )}
    </PageBody>
  );
}

export default function BudgetPage() {
  return (
    <Suspense
      fallback={
        <PageBody>
          <Skeleton className="h-7 w-56" />
          <Skeleton className="mt-4 h-32 w-full rounded-[14px]" />
        </PageBody>
      }
    >
      <BudgetTools />
    </Suspense>
  );
}
