/**
 * Destination options shown in selectors. These are configured product options
 * (ids match the backend `destination_id`), not POI data — the POI catalogue is
 * always fetched from FastAPI.
 *
 * One option per state / federal territory, so every shape on the home map can
 * be selected. Ids follow the map's state ids, except Melaka, whose product id
 * is `melaka` while the map geometry is keyed `malacca`.
 */
export const DESTINATIONS = [
  { id: "perlis", label: "Perlis" },
  { id: "kedah", label: "Kedah" },
  { id: "penang", label: "Penang" },
  { id: "perak", label: "Perak" },
  { id: "kelantan", label: "Kelantan" },
  { id: "terengganu", label: "Terengganu" },
  { id: "pahang", label: "Pahang" },
  { id: "selangor", label: "Selangor" },
  { id: "kuala-lumpur", label: "Kuala Lumpur" },
  { id: "putrajaya", label: "Putrajaya" },
  { id: "negeri-sembilan", label: "Negeri Sembilan" },
  { id: "melaka", label: "Melaka" },
  { id: "johor", label: "Johor" },
  { id: "sabah", label: "Sabah" },
  { id: "sarawak", label: "Sarawak" },
  { id: "labuan", label: "Labuan" },
] as const;

export type DestinationId = (typeof DESTINATIONS)[number]["id"];

/** Default selection across the planner surfaces. */
export const DEFAULT_DESTINATION = "penang";

export function destinationLabel(id: string | null | undefined) {
  if (!id) return "Anywhere in Malaysia";
  return DESTINATIONS.find((destination) => destination.id === id)?.label ?? id;
}

/** Example briefs that fill the prompt field. Copy only — never POI data. */
export const QUICK_PROMPTS = [
  "Quiet heritage cafés and authentic Nyonya street food off the beaten path",
  "Five days in Sabah, nature first, under RM 1,500",
  "A weekend in KL with my parents — nothing above RM 50 a stop, halal only",
];
