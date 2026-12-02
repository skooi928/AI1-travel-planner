import { api } from "./client";
import type {
  BudgetConstraints,
  BudgetSummary,
  DealsResponse,
  Expense,
  ExpensePayload,
} from "@/types/travel";

/**
 * Budget ceilings, deals, expense tracking and threshold alerts.
 * TODO: Connect to FastAPI endpoint — amounts are MYR from PostgreSQL.
 */
export const budgetApi = {
  /** POST /api/budget/constraints */
  setConstraints(
    payload: BudgetConstraints,
  ): Promise<{ constraints: BudgetConstraints; summary?: BudgetSummary }> {
    return api.post("/api/budget/constraints", payload);
  },

  /** GET /api/budget/summary?trip_id=… */
  getSummary(tripId: string, signal?: AbortSignal): Promise<BudgetSummary> {
    return api.get<BudgetSummary>("/api/budget/summary", {
      query: { trip_id: tripId },
      signal,
    });
  },

  /**
   * GET /api/budget/deals?destination=…&budget_cap=…&depart_at=…&return_at=…
   *
   * Flight offers are sourced from Travelpayouts through FastAPI, which holds the
   * partner token and returns Aviasales booking links, so the browser never sees
   * it. The API also reports why an offer type is missing (Travelpayouts no
   * longer serves hotel inventory), so the notices are passed through as-is.
   */
  getDeals(
    params: {
      destination: string;
      budget_cap?: number;
      depart_at?: string;
      return_at?: string;
    },
    signal?: AbortSignal,
  ): Promise<DealsResponse> {
    return api.get<DealsResponse>("/api/budget/deals", {
      query: {
        destination: params.destination,
        budget_cap: params.budget_cap,
        depart_at: params.depart_at,
        return_at: params.return_at,
      },
      signal,
    });
  },

  /** POST /api/budget/expenses */
  recordExpense(
    payload: ExpensePayload,
  ): Promise<{ expense: Expense; summary: BudgetSummary }> {
    return api.post("/api/budget/expenses", payload);
  },
};
