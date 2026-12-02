---
name: AI1 Travel Planner
description: All-in-one Malaysia travel planner — constraint-solved itineraries in ringgit.
colors:
  forest-deep: "#062A24"
  forest: "#0B3B31"
  forest-light: "#14584C"
  teal-signal: "#0D9488"
  mint: "#7FE3D3"
  route-yellow: "#F4B400"
  route-yellow-ink: "#3D2C00"
  route-yellow-wash: "#FDF1C9"
  ground: "#E6ECE4"
  paper: "#F1F5EC"
  surface: "#FBFDF7"
  surface-sunk: "#E0E7DB"
  ink: "#0A231D"
  ink-soft: "#3B4F46"
  ink-mute: "#55685E"
  line: "#D2DCD0"
  line-strong: "#B3C4B4"
  brand-wash: "#E2EFE7"
  brand-wash-deep: "#C6E2D4"
  danger: "#B3261E"
  danger-wash: "#FBE4E0"
  warn: "#8A5A00"
  warn-wash: "#FBEFD3"
  ok: "#0B6B46"
  ok-wash: "#DCF0E4"
typography:
  display:
    fontFamily: "Big Shoulders, Arial Narrow, ui-sans-serif, sans-serif"
    fontSize: "4.25rem"
    fontWeight: 600
    lineHeight: 0.93
    letterSpacing: "-0.005em"
  title:
    fontFamily: "Big Shoulders, Arial Narrow, ui-sans-serif, sans-serif"
    fontSize: "2.25rem"
    fontWeight: 600
    lineHeight: 1.02
    letterSpacing: "-0.01em"
  heading:
    fontFamily: "Familjen Grotesk, ui-sans-serif, system-ui, sans-serif"
    fontSize: "0.9375rem"
    fontWeight: 600
    lineHeight: 1.3
    letterSpacing: "-0.015em"
  body:
    fontFamily: "Familjen Grotesk, ui-sans-serif, system-ui, sans-serif"
    fontSize: "0.84375rem"
    fontWeight: 400
    lineHeight: 1.6
  label:
    fontFamily: "Familjen Grotesk, ui-sans-serif, system-ui, sans-serif"
    fontSize: "0.78125rem"
    fontWeight: 500
    lineHeight: 1.2
  sign-label:
    fontFamily: "Familjen Grotesk, ui-sans-serif, system-ui, sans-serif"
    fontSize: "0.65625rem"
    fontWeight: 600
    lineHeight: 1
    letterSpacing: "0.14em"
  numeral:
    fontFamily: "Big Shoulders, Arial Narrow, ui-sans-serif, sans-serif"
    fontSize: "1.625rem"
    fontWeight: 600
    fontFeature: "tnum 1"
rounded:
  plate: "3px"
  chip: "4px"
  control: "6px"
  button: "7px"
  card: "12px"
  panel: "14px"
spacing:
  xs: "4px"
  sm: "8px"
  md: "12px"
  lg: "16px"
  xl: "20px"
  section: "32px"
components:
  button-primary:
    backgroundColor: "{colors.forest}"
    textColor: "{colors.surface}"
    rounded: "{rounded.button}"
    padding: "0 16px"
    height: "40px"
  button-primary-hover:
    backgroundColor: "{colors.forest-deep}"
  button-secondary:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    rounded: "{rounded.button}"
    padding: "0 16px"
    height: "40px"
  field:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    rounded: "{rounded.control}"
    padding: "0 12px"
    height: "40px"
  badge-gem:
    backgroundColor: "{colors.route-yellow}"
    textColor: "{colors.route-yellow-ink}"
    rounded: "{rounded.chip}"
    padding: "3px 6px"
  nav-active:
    backgroundColor: "{colors.forest}"
    textColor: "{colors.surface}"
    rounded: "{rounded.control}"
    padding: "0 10px"
    height: "30px"
---

# Design System: AI1 Travel Planner

## Overview

**Creative North Star: "The Highway Signage Ledger"**

The interface is built out of the visual language Malaysia uses to move people: the deep green of a federal route sign, white letters that have to be read at 110 km/h, the yellow of a painted lane, and the tiled floor of an old shophouse. A travel plan is a route, so the product borrows the grammar of a route: numbered markers, kilometre-style counters, lane dashes along the itinerary spine, and a dark "departure board" that lists how the plan is computed.

Two typefaces carry that world and nothing else does. **Big Shoulders** — a tall, condensed signage face — sets only the things a sign would set: page titles, the home headline, waypoint numerals, big counts, the wordmark. **Familjen Grotesk**, a warm humanist grotesque, runs every label, paragraph, input and table. The pairing keeps the Operate surface legible while the display face does the shouting.

The palette commits rather than whispers: a full-bleed forest-green field carries the home first viewport and every map panel, and the light pages sit on a mineral green-grey ground rather than white. Yellow appears as a plate under one headline word, on hidden-gem badges, on the route polyline and on the alert dot. Nothing else is allowed to be yellow.

**Key Characteristics:**
- Forest-green signage fields against a mineral paper ground; yellow as the only signal colour.
- Condensed uppercase display type for titles and numerals only; humanist grotesque for everything functional.
- A real state-level map of Malaysia as the home hero field, with a full-bleed graticule and Peranakan floor-tile lattice kept for the auth panel.
- Plates and markers are rectangles with 3–6px corners, not pills: this is signage, not a chat app.
- One orchestrated entrance (staggered rise) and one drawn route; no scattered hover effects.

## Colors

A committed forest-and-paper scheme with a single high-voltage yellow: dark fields carry the brand, light fields carry the work.

### Primary
- **Route Sign Green** (#0B3B31): the brand field and primary button; nav active plate; the map ground.
- **Deep Night Green** (#062A24): hero gradient terminus, footer band, map depth, primary hover.
- **Lantern Green** (#14584C): the radial highlight inside dark fields; a lit version of the same green.
- **Mint** (#7FE3D3): type and icons on dark fields — the "white lettering" of a sign, warmed toward the brand.
- **Teal Signal** (#0D9488): focus outlines and the progress accent only; never a large fill.
- **Pale Mint Wash** (#E2EFE7): selected rows, explanation drawers, the "reading as" strip.

### Secondary
- **Route Yellow** (#F4B400): hidden-gem badges, the hero highlight plate, map polyline, API status dot, drag targets. The system's single loud colour.
- **Yellow Ink** (#3D2C00): text on yellow, 7:1.

### Neutral
- **Mineral Ground** (#E6ECE4): the page field. Cooler and greener than paper, so cards read as laid on top.
- **Paper** (#F1F5EC): inset strips, hover grounds, quiet fills.
- **Card White** (#FBFDF7): cards, panels, inputs, navigation — warm white, never pure #FFF.
- **Ink** (#0A231D) headings and values · **Ink Soft** (#3B4F46) body · **Ink Mute** (#55685E) metadata, held at ~5:1 on the ground.

### Semantic
- **Conflict Red** (#B3261E) over-budget and solver conflict · **Caution Ochre** (#8A5A00) thresholds and weather · **Cleared Green** (#0B6B46) optimal and acknowledged.

### Named Rules
**The One Loud Colour Rule.** Yellow is the only high-chroma accent. It is spent on hidden gems, the hero's one highlight plate, the route line and the live-status dot — never on decoration, never twice in a row.

**The Dark Field Rule.** Dark green is a *surface*, not a text colour: it appears as whole fields (hero, map, footer, auth panel) with mint type, never as a tint or a gradient behind body copy.

## Typography

**Display Font:** Big Shoulders (with Arial Narrow, ui-sans-serif)
**Body / UI Font:** Familjen Grotesk (with ui-sans-serif, system-ui)
**Label Font:** Familjen Grotesk, 600 weight, 0.14em tracking for sign-style group labels.

**Character:** A condensed American-signage display face against a soft Scandinavian grotesque. The contrast is the point: one is carved and tall, the other is warm and round. Big Shoulders never appears below 18px and never sets a label, button, input or table cell.

### Hierarchy
- **Hero** (600, 46–68px, 0.93 line-height, uppercase): home only, three lines, one word on a yellow plate.
- **Page title** (600, 30–36px, 1.02): every view, its own weight, no kicker above it.
- **Section title** (600, 20–24px, uppercase, 0.02em): panel headers on the home and result counts.
- **Heading** (600, 15px, Familjen): panel and list headings inside dense work areas.
- **Body** (400, 13.5px, 1.6, ≤ 68ch): descriptions; 14.5px on dark fields.
- **Sign label** (600, 10.5px, 0.14em, uppercase): group labels like "start from a brief" and board headers.
- **Numeral** (600 display, tabular): waypoint numbers, duration counts, pipeline steps.

### Named Rules
**The Two-Voice Rule.** Condensed display never touches a control, a label or a paragraph. If Big Shoulders appears in an input, a button or a table, it is a bug.

**The Tabular Rule.** Money, clock times, counts and coordinates always use tabular figures, in either family.

## Layout

A 1360px-max centred column on the mineral ground, 16px gutters (24px from 640px). The header is 58px, white paper, with a green plate marking the active destination. The home opens with a full-bleed dark map band (≈960px tall at 1440) holding the headline, the interactive Malaysia map and a full-width prompt plate; the band closes on a 4px yellow rule. Working pages use asymmetric grids — `1.52fr / 1fr` home, `1.18fr / 1fr` planner, `1.06fr / 1fr` itinerary, `1.32fr / 1fr` budget — with right-hand panes sticky at `top-[74px]`. Cards are 12px, panels 14px, controls 6–7px. Section rhythm is 32px with more space above a heading than below it. Below 1024px every working grid collapses to one column.

## Elevation & Depth

Depth comes from value and pattern, not from shadows: the dark fields sit visually above the ground, cards are white paper on mineral, and the tile lattice plus contour lines provide texture in the same way a printed map does. Shadows exist only for things that genuinely float — dialogs, toasts, and the prompt plate lifted off the dark hero.

### Shadow Vocabulary
- **Prompt plate** (`0 28px 70px -34px rgba(0,0,0,0.8)`): the composer over the hero field.
- **Floating layer** (`0 28px 70px -28px rgba(6,42,36,0.5)`): dialogs.
- **Toast** (`0 14px 36px -14px rgba(6,42,36,0.35)`): notifications.

### Named Rules
**The One-Depth Rule.** A bordered surface never also carries a shadow. Borders at rest, shadow only when lifted above the page.

## Shapes

Rectangles with tightened corners: 3px for plates and tags, 4px for badges, 6px for controls and markers, 7px for buttons, 12px for cards, 14px for panels. No pills except status dots and avatars — this is signage, not chat. Waypoint markers are 31px squares with display numerals; the map's stop markers are 27px squares. Icons are Lucide at 1.6–1.8 stroke, 12–18px. The tile lattice (30px diamond grid) and 1px contour lines are the only patterns.

## Components

### Buttons
- **Shape:** 7px radius, 40px default (32 small, 44 large), Familjen 500 at 13.5px.
- **Primary:** Route Sign Green fill, white text; hover to Deep Night Green; 1px press translate.
- **Secondary:** Card White with a `line-strong` border; hover shifts border toward forest and fills pale mint.
- **Ghost:** ink-soft with a mint hover wash. **Gem:** Route Yellow with Yellow Ink.

### Chips / Tags
- **Style:** 4px radius, 10.5px/600 uppercase with 0.04em tracking, 6px × 3px padding.
- **State:** selected filters fill Route Sign Green with white text; the hidden-gem toggle uses pale yellow with a yellow border.

### Cards / Containers
- **Corner Style:** 12px cards, 14px panels.
- **Background:** Card White on the mineral ground; dark panels invert to Deep Night Green.
- **Border:** 1px `line`, shifting to `line-strong` on interactive hover.
- **Internal Padding:** 14–16px.

### Inputs / Fields
- **Style:** 40px, 6px radius, `line-strong` border, card-white ground, Familjen 13.5px.
- **Focus:** border to Teal Signal plus the 2px outline; error swaps the border to Conflict Red.
- **Chips inside the composer:** 6px radius, 36px tall, icon + inline input, border darkens on hover.

### Navigation
58px paper bar with a hairline. Wordmark: 30px green tile with a mint route glyph, "AI1" in 25px condensed uppercase, "TRAVEL PLANNER" as a 9px tracked outline plate (hidden between 768–1023px to protect the nav). Active destination is a green plate with white text; inactive links hover to pale mint. Under 768px everything collapses into a menu button and a full-width sheet. The footer is a Deep Night Green band with mint condensed wordmark.

### Signature Components
**Country map field.** The home's hero: a real, simplified state map of Malaysia (geoBoundaries ADM1, static data) with `#0E4A3C` land over the forest sea and `#7FE3D3` state hairlines. Hovering a state lifts it to `#1E7362` and shows its name on a small dark plate; six destination markers carry leader-line labels and set the planner destination on click, filling that state with Route Yellow. A full-bleed graticule runs behind the whole band. That map field replaced the earlier contour-and-tile hero, and the departure board was removed so the prompt plate runs the full width of the band.

**Route map field.** Deep Night Green with a 44px graticule, a 2px Route Yellow polyline that traces in on mount, white square stop markers with condensed numerals, yellow markers for hidden gems, and a bottom sheet for the selected stop. Labelled `SCHEMATIC` until a provider is mounted.

**Waypoint timeline.** A dashed lane-marking spine with 31px square numbered plates, cards carrying time range, venue, tags and a "Why this place?" disclosure, with transit pills between stops.

## Do's and Don'ts

### Do:
- **Do** set page titles and numerals in Big Shoulders uppercase; keep every control in Familjen.
- **Do** give the home its dark signage band and close it with the 4px yellow rule.
- **Do** show money as a hard ceiling (`RM 640 / RM 800`) and move the bar to yellow at 85%, red past 100%.
- **Do** use the tile lattice and contours as fields behind content, never over text.
- **Do** keep body text at 4.5:1 on the mineral ground and 44px touch targets.

### Don't:
- **Don't** add a kicker or eyebrow above a heading; the display face already carries it.
- **Don't** use Big Shoulders for buttons, labels, inputs, table cells or body copy.
- **Don't** introduce a second high-chroma hue; no purple, no neon, no rainbow category colours.
- **Don't** put a shadow on a bordered card, a coloured side stripe on a callout, or a pill on a control.
- **Don't** invent places, prices, providers or advisories to fill an empty screen.
