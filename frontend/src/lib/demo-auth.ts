import type { UserProfile } from "@/types/travel";

export const DEMO_AUTH_ENABLED =
  process.env.NODE_ENV === "development" &&
  process.env.NEXT_PUBLIC_DEMO_AUTH === "true";

const DEMO_TOKEN = "demo-local-only-token";

export function createDemoToken() {
  return DEMO_TOKEN;
}

export function isDemoToken(token: string | null) {
  return token === DEMO_TOKEN;
}

export function createDemoProfile(): UserProfile {
  return {
    user_id: "demo-user",
    email: "demo@example.com",
    full_name: "Demo Traveler",
    role: "TRAVELER",
    preferences: {
      dietary_restriction: "None",
      travel_pace: "Moderate",
      preferred_itinerary_type: "Balanced",
      default_budget: 800,
      safety_email_alerts: false,
    },
  };
}
