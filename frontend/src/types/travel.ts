/**
 * Shared data contracts for the All-In-One Travel Planner frontend.
 * Mirrors the FastAPI + PostgreSQL schema; every value arrives from the API.
 */

export type Role = "TRAVELER" | "ADMIN";
export type DietaryRestriction =
  | "None"
  | "Halal"
  | "Vegetarian"
  | "Vegan"
  | "No Pork/Lard";
export type TravelPace = "Relaxed" | "Moderate" | "Packed";
export type POICategory =
  | "Heritage"
  | "F&B"
  | "Nature"
  | "Attraction"
  | "Accommodation";
export type SolverStatus = "OPTIMAL" | "FEASIBLE" | "CONFLICT";
export type BudgetCategory = "Accommodation" | "Transport" | "Food" | "Attractions";
export type AlertSeverity = "Low" | "Moderate" | "High" | "Critical";
export type AlertType = "Weather" | "Advisory" | "Closure" | "Traffic";
export type FeedbackStatus = "APPROVED" | "REJECTED";

export interface UserPreferences {
  dietary_restriction: DietaryRestriction;
  travel_pace: TravelPace;
  preferred_itinerary_type: string;
  default_budget: number;
  /** Urgent SMTP safety alerts for trips in progress. */
  safety_email_alerts?: boolean;
}

export interface UserProfile {
  user_id: string;
  email: string;
  full_name: string;
  role: Role;
  preferences: UserPreferences;
}

export interface POI {
  poi_id: string;
  destination_id: string;
  name: string;
  category: POICategory;
  description: string;
  rating: number;
  estimated_cost: number;
  open_time: string;
  close_time: string;
  avg_duration_mins: number;
  latitude: number;
  longitude: number;
  is_hidden_gem: boolean;
  metadata_tags: string[];
  image_url?: string;
}

export interface ItineraryItem {
  item_id: string;
  poi: POI;
  day_number: number;
  sequence_order: number;
  scheduled_start_time: string;
  scheduled_end_time: string;
  transit_duration_mins: number;
  projected_cost: number;
  rag_explanation: string;
  source_citations: string[];
  weather_warning?: string;
}

export interface Itinerary {
  itinerary_id: string;
  title: string;
  destination_id: string;
  destination_name: string;
  start_date: string;
  end_date: string;
  duration_days: number;
  total_budget_cap: number;
  total_estimated_cost: number;
  solver_status: SolverStatus;
  share_token?: string;
  items: ItineraryItem[];
}

export interface BudgetConstraints {
  trip_id: string;
  total_budget: number;
  accommodation_cap: number;
  transport_cap: number;
  food_cap: number;
  attraction_cap: number;
  alert_threshold_pct: number;
}

export interface BudgetCategoryBreakdown {
  category: BudgetCategory;
  cap: number;
  spent: number;
}

export interface Expense {
  expense_id: string;
  category: string;
  description: string;
  amount: number;
  expense_date: string;
}

export interface BudgetSummary {
  total_budget: number;
  total_spent: number;
  remaining_balance: number;
  alert_threshold_pct: number;
  threshold_exceeded: boolean;
  category_breakdown: BudgetCategoryBreakdown[];
  expenses: Expense[];
}

export interface SafetyAlert {
  alert_id: string;
  destination_id: string;
  itinerary_id?: string;
  alert_type: AlertType;
  severity_level: AlertSeverity;
  title: string;
  precaution_summary: string;
  source_url: string;
  detected_at: string;
}

/* ------------------------------------------------------------------ */
/* Request payloads                                                    */
/* ------------------------------------------------------------------ */

export interface LoginCredentials {
  email: string;
  password: string;
}

export interface RegisterPayload extends LoginCredentials {
  full_name: string;
}

export interface AuthResponse {
  access_token: string;
  token_type: string;
  user?: UserProfile;
}

export interface UpdatePreferencesPayload {
  full_name?: string;
  preferences?: Partial<UserPreferences>;
}

export interface DiscoverParams {
  destination_id: string;
  start_date?: string;
  end_date?: string;
  days?: number;
  query?: string;
  category?: POICategory | "ALL";
  hidden_gems_only?: boolean;
  limit?: number;
  cursor?: string;
}

export interface DiscoverResponse {
  items: POI[];
  next_cursor?: string | null;
  /** MMR diversity score per POI id, when the ranker returns one. */
  diversity_scores?: Record<string, number>;
}

export interface GenerateItineraryPayload {
  prompt: string;
  destination_id?: string;
  start_date?: string;
  days?: number;
  budget_cap?: number;
  travel_pace?: TravelPace;
  hidden_gem_focus?: boolean;
  dietary_restriction?: DietaryRestriction;
  preference_toggles?: string[];
}

export interface SwapActivityPayload {
  day_number: number;
  item_id: string;
  replacement_poi_id?: string;
  target_sequence_order?: number;
}

export interface ReschedulePayload {
  adjusted_constraints: {
    budget_cap?: number;
    travel_pace?: TravelPace;
    hidden_gem_focus?: boolean;
    drop_item_ids?: string[];
  };
  reason?: string;
}

export interface ExpensePayload {
  trip_id: string;
  amount: number;
  category: BudgetCategory;
  description: string;
  expense_date: string;
}

export interface Deal {
  deal_id: string;
  deal_type: "Transport" | "Accommodation";
  provider: string;
  title: string;
  description?: string;
  price: number;
  baseline_price?: number;
  savings?: number;
  booking_url?: string;
}

export interface DealNotice {
  deal_type: Deal["deal_type"];
  message: string;
}

/** `GET /api/budget/deals` — Travelpayouts offers plus what is missing and why. */
export interface DealsResponse {
  items: Deal[];
  source?: string;
  currency?: string;
  notices?: DealNotice[];
}

export interface PrecautionReport {
  destination_id: string;
  destination_name: string;
  summary: string;
  risk_level: AlertSeverity;
  hazards: {
    hazard_id: string;
    category: string;
    description: string;
    historical_frequency?: string;
    precaution: string;
    source_url?: string;
  }[];
  last_updated: string;
}

export interface ShareLink {
  share_url: string;
  token: string;
  permission: "VIEW" | "EDIT";
  expires_at?: string;
}

export interface BookmarksResponse {
  items: POI[];
}

export interface ItineraryHistoryResponse {
  items: Itinerary[];
}
