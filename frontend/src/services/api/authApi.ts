import { api, writeToken } from "./client";
import type {
  AuthResponse,
  LoginCredentials,
  RegisterPayload,
  UserProfile,
} from "@/types/travel";

/**
 * Auth endpoints.
 * TODO: Connect to FastAPI endpoint — expected to return { access_token, token_type }.
 */
export const authApi = {
  /** POST /api/auth/login */
  async login(credentials: LoginCredentials): Promise<AuthResponse> {
    const response = await api.post<AuthResponse>("/api/auth/login", credentials, {
      anonymous: true,
    });
    if (response?.access_token) writeToken(response.access_token);
    return response;
  },

  /** POST /api/auth/register */
  async register(payload: RegisterPayload): Promise<AuthResponse> {
    const response = await api.post<AuthResponse>("/api/auth/register", payload, {
      anonymous: true,
    });
    if (response?.access_token) writeToken(response.access_token);
    return response;
  },

  /** POST /api/auth/logout — best effort; the local token is always cleared. */
  async logout(): Promise<void> {
    try {
      await api.post<void>("/api/auth/logout");
    } finally {
      writeToken(null);
    }
  },

  /** Gmail OAuth — browser redirect initiated by the backend. */
  oauthUrl(provider: "google" = "google") {
    const base =
      process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:8000";
    return `${base.replace(/\/$/, "")}/api/auth/oauth/${provider}`;
  },

  /** GET /api/users/me */
  me(anonymous = false): Promise<UserProfile> {
    return api.get<UserProfile>("/api/users/me", { anonymous });
  },
};
