import { api } from "./client";
import type {
  BookmarksResponse,
  ItineraryHistoryResponse,
  POI,
  UpdatePreferencesPayload,
  UserProfile,
} from "@/types/travel";

/**
 * Profile, preferences, bookmarks and itinerary history.
 * TODO: Connect to FastAPI endpoint — every call requires a Bearer JWT.
 */
export const userApi = {
  /** GET /api/users/profile */
  getProfile(signal?: AbortSignal): Promise<UserProfile> {
    return api.get<UserProfile>("/api/users/profile", { signal });
  },

  /** PUT /api/users/preferences */
  updatePreferences(payload: UpdatePreferencesPayload): Promise<UserProfile> {
    return api.put<UserProfile>("/api/users/preferences", payload);
  },

  /** GET /api/users/bookmarks */
  getBookmarks(signal?: AbortSignal): Promise<BookmarksResponse> {
    return api.get<BookmarksResponse>("/api/users/bookmarks", { signal });
  },

  /** POST /api/users/bookmarks */
  toggleBookmark(poiId: string): Promise<{ bookmarked: boolean; poi?: POI }> {
    return api.post<{ bookmarked: boolean; poi?: POI }>("/api/users/bookmarks", {
      poi_id: poiId,
    });
  },

  /** @deprecated use toggleBookmark */
  addBookmark(poiId: string) {
    return this.toggleBookmark(poiId);
  },

  /** @deprecated use toggleBookmark */
  removeBookmark(poiId: string) {
    return api.delete<{ bookmarked: boolean }>(
      `/api/users/bookmarks/${encodeURIComponent(poiId)}`,
    );
  },

  /** GET /api/itineraries/history */
  getItineraryHistory(
    signal?: AbortSignal,
  ): Promise<ItineraryHistoryResponse> {
    return api.get<ItineraryHistoryResponse>("/api/itineraries/history", {
      signal,
    });
  },
};
