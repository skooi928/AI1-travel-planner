import { api } from "./client";
import type {
  DiscoverParams,
  DiscoverResponse,
  FeedbackStatus,
  POI,
  ShareLink,
} from "@/types/travel";

/**
 * Place discovery — vector embedding retrieval + MMR diversity ranking.
 * Attractions and food only: stays and transport are not embedded here, they
 * come from Travelpayouts through `budgetApi.getDeals`.
 * TODO: Connect to FastAPI endpoint. The candidate pool, diversity scores and
 * metadata all come from the backend; nothing is seeded on the client.
 */
export const discoveryApi = {
  /** POST /api/destinations/discover */
  discoverPOIs(
    params: DiscoverParams,
    signal?: AbortSignal,
  ): Promise<DiscoverResponse> {
    return api.post<DiscoverResponse>("/api/destinations/discover", params, {
      signal,
    });
  },

  /** GET /api/destinations/pois/{poiId} */
  getPOIDetails(poiId: string, signal?: AbortSignal): Promise<POI> {
    return api.get<POI>(
      `/api/destinations/pois/${encodeURIComponent(poiId)}`,
      { signal },
    );
  },

  /** POST /api/destinations/feedback */
  submitFeedback(
    poiId: string,
    status: FeedbackStatus,
  ): Promise<{ poi_id: string; status: FeedbackStatus }> {
    return api.post<{ poi_id: string; status: FeedbackStatus }>(
      "/api/destinations/feedback",
      { poi_id: poiId, status },
    );
  },

  /** GET /api/destinations/pois/{poiId}/share-link */
  getShareLink(poiId: string): Promise<ShareLink> {
    return api.get<ShareLink>(
      `/api/destinations/pois/${encodeURIComponent(poiId)}/share-link`,
    );
  },
};
