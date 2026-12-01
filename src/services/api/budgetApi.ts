import { api } from "./client";
import type {
  BudgetConstraints,
  BudgetSummary,
  Deal,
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

  /** GET /api/budget/deals?trip_id=…&destination=…&budget_cap=… */
  getDeals(
    params: { trip_id: string; destination: string; budget_cap: number },
    signal?: AbortSignal,
  ): Promise<{ items: Deal[] }> {
    return api.get<{ items: Deal[] }>("/api/budget/deals", {
      query: {
        trip_id: params.trip_id,
        destination: params.destination,
        budget_cap: params.budget_cap,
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
