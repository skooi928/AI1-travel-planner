# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Stack

Next.js 16 (App Router) + TypeScript + Tailwind CSS v4, Lucide React icons, Recharts for the budget chart. Delivered as frontend only: the FastAPI backend is reached through a typed placeholder API layer.

## Users

Malaysia-focused travellers planning multi-day domestic trips: young adults and families who research online and book themselves, plus visitors arriving in Penang, Melaka, Kuala Lumpur, Ipoh, Sabah or Sarawak. They plan on a laptop at a desk or on a phone while travelling, often on a constrained budget and with dietary requirements (halal being the most common).

Their surveys put hybrid input first: 95.3% prefer a natural-language prompt, or a prompt combined with quick preference toggles, over rigid multi-step dropdown forms.

## Product Purpose

Turn one sentence about a trip into a feasible day-by-day itinerary for a Malaysian destination. The plan must fit a hard budget in MYR, respect opening hours, reserve transit time, honour dietary rules, and surface safety information before departure. Success is a traveller who books the plan without discovering a cost overrun, a closed venue, or a hazard on arrival.

## Positioning

The plan is optimised, not recommended. A constraint solver (CP-SAT behind the API) schedules against explicit ceilings, and every scheduled stop carries a grounded explanation with citations. A neighbouring recommender can imitate the copy but not the feasibility guarantee.

## Operating Context

- **Currency:** Malaysian ringgit, displayed as `RM` everywhere.
- **Input:** free-text prompt plus a small set of quick toggles (destination, days, budget cap, travel pace, hidden-gem focus). Not a wizard.
- **Review:** a split workspace — chronological timeline on the left, route map on the right — with drag reordering and stop replacement.
- **Budget:** hard ceilings per category (accommodation, transport, food, attractions) and an alert threshold percentage.
- **Safety:** a precaution report per destination, live advisories per trip, and an explicit risk acknowledgement before finalising.
- **Explainability:** every activity exposes a "Why this place?" disclosure with its source citations.
- **Degraded reality:** in this build the backend is not connected, so every data surface must show loading, empty and error states that are honest about that.

## Capabilities and Constraints

Frontend only. No backend, database, scheduler or model code is written here. No mock travel dataset may be seeded anywhere in the UI or service layer; all POI, itinerary, budget and safety data is fetched from the API.

Five modules are in scope: M1 user management and profile, M2 destination discovery, M3 budget management, M4 itinerary planning workspace, M5 safety and precaution dashboard.

Contracts are fixed in `src/types/travel.ts` and must match the FastAPI + PostgreSQL schema. Endpoints are listed in `src/services/api/*`. Auth is a JWT bearer token issued by `/api/auth/login`, stored client-side and attached to every request. Map rendering is intentionally a provider-agnostic wrapper until `NEXT_PUBLIC_MAP_PROVIDER` is configured. Live collaboration is a WebSocket placeholder at `/ws/itineraries/{id}`.

## Brand Commitments

- Product name **AI1 Travel Planner**, set in the interface as “AI1” with a “Travel Planner” qualifier. All-in-one planner is the descriptor; the old working name “Jalan” is retired.
- Malaysian wayfinding as the visual world: route-sign forest green (`#0B3B31`, deep `#062A24`), mint lettering (`#7FE3D3`), and a single high-voltage route yellow (`#F4B400`) reserved for hidden gems and route markings. Peranakan floor-tile lattice and terrain contours supply texture.
- Typography is a fixed pair: Big Shoulders (condensed signage) for page titles, numerals and the wordmark only; Familjen Grotesk for every label, control and paragraph.
- Hidden gems must be visually distinguishable from mainstream landmarks at a glance.
- Budget ceilings are shown as hard limits in RM, never as estimates.
- Nothing in the interface may claim a backend capability that is not actually wired.

## Evidence on Hand

No real POI catalogue, itinerary, deal, expense or advisory data exists in this repository. There is no seed file and no fixture. Do not invent places, prices, ratings, providers or safety advisories, and do not present illustrative values as real. Destination names in the selector (Penang, Melaka, Kuala Lumpur, Ipoh, Sabah, Sarawak) are configured UI options that map to backend `destination_id` values, not POI data.

## Product Principles

1. **Feasibility over popularity.** A plan that does not fit the budget and the clock is a failed plan, however famous the stops.
2. **Show the work.** Every automated decision is inspectable: why this place, which sources, which constraint bound.
3. **Hard numbers, no optimism.** Ceilings and conflicts are surfaced in ringgit, before the trip rather than during it.
4. **Diversity is a feature.** Deliberately rank a spread of experiences, and promote lesser-known places instead of the same headline list.
5. **Honest emptiness.** With no backend, say so plainly and offer the next step; never fill the gap with plausible-looking fiction.

## Accessibility & Inclusion

Mobile web is a first-class target: planning happens on phones in the evening, in low light, often before or during a trip. All controls must be keyboard reachable with visible focus, hit targets at least 44px on touch surfaces, status messages announced via live regions, and body text at 4.5:1 contrast or better.
