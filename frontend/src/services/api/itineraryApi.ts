import { ApiError, api } from "./client";
import type {
  GenerateItineraryPayload,
  Itinerary,
  ReschedulePayload,
  ShareLink,
  SwapActivityPayload,
} from "@/types/travel";

export interface SolverConflict {
  message: string;
  /** Constraint names the solver could not satisfy, e.g. ["budget_cap"]. */
  violated_constraints: string[];
  suggestion?: string;
  solver_status: "CONFLICT";
}

/** Normalises the 409 body into a read-able conflict for the UI. */
export function parseConflict(error: unknown): SolverConflict | null {
  if (!(error instanceof ApiError) || !error.isConflict) return null;
  const detail = error.detail;
  if (detail && typeof detail === "object") {
    const record = detail as Record<string, unknown>;
    const inner =
      record.detail && typeof record.detail === "object"
        ? (record.detail as Record<string, unknown>)
        : record;
    return {
      message:
        (typeof inner.message === "string" && inner.message) ||
        (typeof inner.detail === "string" && inner.detail) ||
        error.message,
      violated_constraints: Array.isArray(inner.violated_constraints)
        ? (inner.violated_constraints as string[])
        : Array.isArray(inner.conflicts)
          ? (inner.conflicts as string[])
          : [],
      suggestion:
        typeof inner.suggestion === "string" ? inner.suggestion : undefined,
      solver_status: "CONFLICT",
    };
  }
  return {
    message: typeof detail === "string" ? detail : error.message,
    violated_constraints: [],
    solver_status: "CONFLICT",
  };
}

/**
 * Itinerary generation and constraint solving (CP-SAT behind the API).
 * TODO: Connect to FastAPI endpoint. `/generate` is a long-running call — the
 * UI shows staged progress while awaiting the single JSON response.
 */
export const itineraryApi = {
  /** POST /api/itinerary/generate */
  generate(
    payload: GenerateItineraryPayload,
    signal?: AbortSignal,
  ): Promise<Itinerary> {
    return api.post<Itinerary>("/api/itinerary/generate", payload, { signal });
  },

  /** GET /api/itineraries/{itineraryId} */
  get(itineraryId: string, signal?: AbortSignal): Promise<Itinerary> {
    return api.get<Itinerary>(
      `/api/itineraries/${encodeURIComponent(itineraryId)}`,
      { signal },
    );
  },

  /** PUT /api/itinerary/{itineraryId}/swap — may answer 409 Conflict. */
  swapActivity(
    itineraryId: string,
    payload: SwapActivityPayload,
  ): Promise<Itinerary> {
    return api.put<Itinerary>(
      `/api/itinerary/${encodeURIComponent(itineraryId)}/swap`,
      payload,
    );
  },

  /** POST /api/itinerary/{itineraryId}/reschedule */
  reschedule(
    itineraryId: string,
    payload: ReschedulePayload,
  ): Promise<Itinerary> {
    return api.post<Itinerary>(
      `/api/itinerary/${encodeURIComponent(itineraryId)}/reschedule`,
      payload,
    );
  },

  /** POST /api/itinerary/{itineraryId}/share */
  createShareLink(
    itineraryId: string,
    permissions: "VIEW" | "EDIT",
  ): Promise<ShareLink> {
    return api.post<ShareLink>(
      `/api/itinerary/${encodeURIComponent(itineraryId)}/share`,
      { permission: permissions },
    );
  },
};
