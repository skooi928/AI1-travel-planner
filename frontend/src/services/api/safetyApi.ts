import { api } from "./client";
import type { PrecautionReport, SafetyAlert } from "@/types/travel";

/**
 * Safety & precaution dashboard (M5) — RAG over historical hazard advisories,
 * live weather and closure monitoring.
 * TODO: Connect to FastAPI endpoint.
 */
export const safetyApi = {
  /** GET /api/safety/precaution-report/{destinationId} */
  getPrecautionReport(
    destinationId: string,
    signal?: AbortSignal,
  ): Promise<PrecautionReport> {
    return api.get<PrecautionReport>(
      `/api/safety/precaution-report/${encodeURIComponent(destinationId)}`,
      { signal },
    );
  },

  /** GET /api/safety/advisories/{tripId} */
  getActiveAdvisories(
    tripId: string,
    signal?: AbortSignal,
  ): Promise<{ items: SafetyAlert[] }> {
    return api.get<{ items: SafetyAlert[] }>(
      `/api/safety/advisories/${encodeURIComponent(tripId)}`,
      { signal },
    );
  },
};
