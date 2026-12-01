# On-Ramp — build direction (single source of truth)

Full product spec: docs/SPEC.md (the user's brief). This file holds the decisions that keep the build coherent. Read both before any task.

## Stack
- Vite + React 18 + TypeScript (strict). React Router (HashRouter so it works from file:// and any static host).
- Zustand store with `persist` (localStorage key `onramp-v1`) — ONE store for all environments.
- `motion` (framer-motion successor) for UI motion; d3 (d3-geo, d3-shape, d3-scale, d3-sankey, d3-force) for viz math; render with SVG/Canvas ourselves (no chart libs).
- Fonts bundled via @fontsource (no CDN): Archivo Variable (display/UI, uses wdth axis), Instrument Serif (editorial italic accents), Martian Mono (data, labels, timestamps). Same as midterm deck.
- No backend, no network calls at runtime. `npm run build` output must work offline. QR code via local lib (`qrcode`).
- Geography: bundle `us-atlas` / a California TopoJSON locally.

## Visual language
- Palette: forest #0E2A19, ink #0F1A13, cream #F4F5F0, sage #8DB27A, green #2E5B3C, tan #A88450. Extensions: signal #E8FF6B (rare, single "live" accent for the moving point/current stop), line-dim rgba(244,245,240,.14).
- Dark environments (landing, Mission Control, Simulator, Demo Mode, Film) are ink/forest with cream type. Working environments (Student Studio, Campus Studio, Observatory, Finance) are cream paper with ink type. Same type system everywhere.
- Transit wayfinding system: routes are 3–4px strokes with rounded joins, stops are rings (hollow = upcoming, filled = done, signal-colored pulsing = current). Line colors per pillar: Ignite=tan, Access=sage, Community=cream/green. Labels in Martian Mono uppercase 11–12px with letterspacing.
- Navigation = a top "line map" bar: the 4 environments + Simulator are stations on one horizontal line; current station is filled. Not a sidebar.
- Typography: huge Archivo (wdth 75–125 variable) headlines, tight tracking; Instrument Serif italic for one emphasized word per headline max; Martian Mono for numbers.
- Anti-slop: no card grids, no gradient blobs, no glassmorphism, no emoji, no icon soup, minimal border-radius (0–6px), hairline rules, generous negative space, Swiss grid. One primary action per screen.
- Motion: spring transitions; route paths draw with stroke-dashoffset; state changes propagate with a visible "ripple" (ring expanding from source stop). Respect prefers-reduced-motion (global `useReducedMotion` → instant).
- Projector: min body 16px, key numbers ≥ 32px, contrast AA+. Test 1920×1080 and 1280×720.

## Honesty / data provenance (mandatory)
Every number shown carries a provenance tag rendered by a shared `<Prov kind>` component:
- `documented` — from NGF/midterm: 300+ students reached (team count; site says 200+), 20+ colleges, $5,000+ AI credits distributed, Lovable = technology partner, Menlo College workshop (host Crystal Romero, International Business Club, NGF's first of 2026), Foothill College workshop (Weng Han Fong, Startup Club, invited back 2nd year), Alvin College planned Nov 3. Prospects (not committed): Replit, Canva, StreetCode. Target next stops (prospective): De Anza, Cañada, College of San Mateo, Skyline, West Valley. NGF co-founded by John Salvi and Rishi Sadanandan. Team: Joshua Koo, Callen Bronson, John Salvi, Wiley Kendall.
- `projected` — income statement FY ending Oct 31 2027 (src/data/financials.ts): 24 workshops × 25 = 600 slots; grants $8,000; corporate $5,000; individual $2,000; in-kind credits $12,000; expenses: credits distributed $12,000, supplies/food $3,600 ($150/workshop), travel $1,440 ($60/workshop), follow-up tools $600, mgmt & general $2,300, fundraising $500; cash expenses $8,440; total $20,440; surplus $6,560; cash cost/student ≈ $14; total ≈ $34. None committed.
- `synthetic` — Maya (composite student), NightShift, all demo students, cohort data, simulated feedback.
- `illustrative` — simulator assumptions, prospective campus metrics.
Never invent partnerships, funding or outcomes. Real photos: src/assets/photos (copied from midterm repo assets) — only label them as the actual Menlo/Foothill workshops.

## State model (src/state/store.ts)
Single event-sourced-ish store: `events: AppEvent[]` log + derived slices. Every mutating action appends an event `{id, t (sim day), type, source env, payload}` which drives the Ripple (any env can subscribe to recent events and animate). Slices:
- `clock`: simDay (0 = today), academic calendar (quarters), advance(days).
- `student` (Maya by default, editable): profile from onboarding, route (graph path), progress per node, blockers, minutesAvailable, tools, project (NightShift artifact config), validation entries, portfolio, mentorStatus.
- `cohort`: synthetic students per campus with stage (registered→attended→first project→continued→validated→mentoring).
- `campuses`: id, name, lat/lon, status (documented-active | planned | prospective | illustrative-new), leader, successor, readiness components, knowledge items, workshops.
- `org`: resource pools (credits, volunteer hours, mentor hours, kits), allocations, partners, memory (knowledge base docs).
- `finance`: inputs (baseline above) + scenario shocks.
- `sim`: continuity simulator config & interventions.
- `demo`: Demo Mode act index; `resetDemo()` restores seed; `exportState()` JSON download.
Seed data in src/data/seed.ts. Keep engines pure in src/engine/*.ts (routeEngine, allocator, simulator, finance, readiness, search, siteGenerator, feedback, workshopComposer, expansion) with unit tests (vitest).

## Routes
/ landing · /student/* · /campus/* · /mission/* · /observatory/* · /simulator · /present (Demo Mode) · /launch (film + handoff into app) · /film (deterministic film composition, frame-addressable for rendering).
