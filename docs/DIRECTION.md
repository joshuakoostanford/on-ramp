# On-Ramp — build direction (single source of truth)

Full product spec: docs/SPEC.md (the user's brief). This file holds the decisions that keep the build coherent. Read both before any task.

## Stack
- Vite + React 18 + TypeScript (strict). React Router (HashRouter so it works from file:// and any static host).
- Zustand store with `persist` (localStorage key `onramp-v1`) — ONE store for all environments.
- `motion` (framer-motion successor) for UI motion; d3 (d3-geo, d3-shape, d3-scale, d3-sankey, d3-force) for viz math; render with SVG/Canvas ourselves (no chart libs).
- Fonts bundled via @fontsource (no CDN): Overpass variable (display + UI; it derives from Highway Gothic, the US highway-sign face — the on-ramp metaphor) and Overpass Mono (data, labels, timestamps). Display headlines: Overpass 800–900, tracking -0.04em, tight leading. The On-Ramp wordmark is a custom SVG (letterforms + a route stroke that merges in like a highway on-ramp), not just typed text. NO italics anywhere.
- No backend, no network calls at runtime. `npm run build` output must work offline. QR code via local lib (`qrcode`).
- Geography: bundle `us-atlas` / a California TopoJSON locally.

## Visual language
- Palette: forest #0E2A19, ink #0F1A13, cream #F4F5F0, sage #8DB27A, green #2E5B3C, tan #A88450. Extensions: signal #E8FF6B (rare, single "live" accent for the moving point/current stop), line-dim rgba(244,245,240,.14).
- Dark environments (landing, Mission Control, Simulator, Demo Mode, Film) are ink/forest with cream type. Working environments (Student Studio, Campus Studio, Observatory, Finance) are cream paper with ink type. Same type system everywhere.
- Transit wayfinding system: routes are 3–4px strokes with rounded joins, stops are rings (hollow = upcoming, filled = done, signal-colored pulsing = current). Line colors per pillar: Ignite=tan, Access=sage, Community=cream/green. Labels in Overpass Mono uppercase 11–12px with letterspacing.
- Navigation = a top "line map" bar: the 4 environments + Simulator are stations on one horizontal line; current station is filled. Not a sidebar.
- Typography: huge Overpass headlines; emphasis via weight/color (sage or signal), never italics; Overpass Mono for numbers/labels.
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

## Craft bar (user: "mind blowing, zero AI slop, out-of-this-world motion")
Design-engineering rules (distilled from Emil Kowalski / Vercel Web Interface Guidelines / Rauno-style craft):
- Animate only transform/opacity/clip-path/filter; 60fps on a MacBook. Use springs (stiffness 300–500, damping 30–40) for UI; custom ease-out `cubic-bezier(.2,.8,.2,1)` for reveals, never linear/ease-in for UI entry.
- UI feedback 120–220ms; spatial/scene transitions 500–900ms; cinematic moments may run 1.5–3s but must be skippable (click/Esc).
- Popovers/menus scale from their trigger origin (transform-origin), dialogs rise 8px + fade, never pop from center for anchored UI.
- Press states: scale .97 on :active for every button. Hover: precise, subtle (underline draws, ring fills), no glow spam.
- Shared-element transitions between routes (motion `layoutId`) — e.g. a stop on the nav line morphs into the page header; a campus dot on the map expands into its detail panel.
- Page transitions: a "line wipe" — the transit line sweeps across, the next environment's composition draws in behind it. Consistent everywhere.
- Numbers tween (count-up with mono tabular figures); charts interpolate between states, never re-mount.
- Text reveals: per-line masked rise (overflow hidden + translateY), staggered 40–60ms. Not per-letter confetti.
- Cursor-aware details on hero surfaces (magnetic primary CTA, route that bends slightly toward cursor) — subtle.
- Every animation must explain state (cause → effect). The Ripple travels along actual network edges from source to affected stations.
- Signature moments get bespoke choreography + sound-free clarity: First Route, Reroute, First Build, Ripple, Passing the Torch, One Becomes Many, Stress Test, The Future.
- Command palette (⌘K) with local search across everything (Organizational Memory, campuses, students, tools) — keyboard-first, Mac shortcuts (⌘ not Ctrl in labels).
- Desktop/Mac only (no mobile). Test 1440×900, 1512×982, 1920×1080, 1280×720, Safari + Chrome.
- Slop audit before every report: no card grids, no gradient blobs, no glass, no emoji, no generic icons, no lorem/marketing filler ("unlock", "empower", "seamless", "revolutionize"), no fake testimonials. Copy is short, specific, human.

## Copy voice (user: text must not read as AI)
- Write like Apple/Linear/Stripe product pages: short declaratives, concrete nouns, real numbers, verbs first. One idea per line.
- Banned: em-dash chains, "not just X, but Y", rule-of-three padding, "unlock/empower/seamless/journey awaits/revolutionize/harness/elevate/delve/in today's world", rhetorical questions as headers, exclamation marks, title-case marketing.
- Prefer specifics: "Maya has 15 minutes. Here's what she can finish." over "Personalized learning at your fingertips."
- No italics anywhere.

## ART DIRECTION v2 — "The System" (supersedes conflicting visual notes above)
User feedback: v1 still read generic/AI. New lineage: Massimo Vignelli & Bob Noorda's 1970 NYC Subway Graphic Standards Manual + 1972 diagram, Solari split-flap departure boards, British Rail interlocking signal-box panels, printed tickets & timetables. Real design history, executed with restraint. Not cosplay: no fake grime, no skeuomorphic textures, no stock icons.
- Diagram grammar (all route/network art): lines only at 0°/45°/90°, uniform thick strokes (route at hero scale 10–14px), rounded 45° corner fillets, stations = white disc with ink ring (interchange = pill joining two discs), current station = signal disc. Station names set big, flush-left beside the disc. Everything snaps to an 8px grid.
- Line colors (each has meaning): Access sage #8DB27A, Ignite tan #A88450, Community cream #F4F5F0 on dark / green #2E5B3C on light, Live signal #E8FF6B (current position / "now"), Disruption vermilion #E5482D (blockers, shocks, expired credits — used only for those). Base: ink #0F1A13, forest #0E2A19, cream #F4F5F0.
- Signage bands: section headers are full-width ink bands with a thin top rule and big white Overpass 700 station names + a colored line bullet (circle with letter, like subway route bullets: S = Student, C = Campus, M = Mission Control, O = Observatory, X = Continuity Simulator). These bullets replace icons everywhere.
- Split-flap board (`<FlapBoard>`): ink tiles, Overpass Mono caps, each char flips through intermediate glyphs on change (staggered 20–35ms per char, ~600ms total), subtle hinge line. Used for: Student next action ("NEXT · 15 MIN · Write 3 interview questions"), Demo Mode act titles, simulator date, Mission Control departures (upcoming workshops). Reduced motion → instant.
- Service notices: reroutes/shocks appear as transit service-change notices (vermilion/white band, "SERVICE CHANGE", plain explanation, the alternative route drawn). Recovery = "Service restored".
- Station clock (`<StationClock>`): the simulated academic clock is a railway clock face + mono date; advancing time sweeps the hand.
- Mission Control = signal box: dark panel, the network as an illuminated track diagram (lit segments = active routes, dim = idle, flashing = needs attention), interventions as lever/toggle rows with labeled brass-free (flat) plates. Flat, precise, no gradients.
- Paper artifacts: exports (portfolio, workshop kit, handover package, sponsor brief) render as printable tickets/timetables: perforated edge (CSS mask), ticket number, punched-hole motif, timetable grids. Print CSS included.
- Photography: real NGF photos in high-contrast duotone (ink + cream) with a station-name caption band. Documented captions only.
- Motion signatures: (1) line draw at 45° increments; (2) flap flips; (3) signal blocks lighting in sequence along an edge (the Ripple = signal aspects changing station to station); (4) service-change band wiping in; (5) page transition = a train-length colored band sweeping horizontally in the destination line's color, revealing the next environment.

## Landing scroll choreography (user: "if you scroll background changes... visually stunning")
One continuous pinned scroll film (~600–800vh), not stacked sections. Scroll position = timeline (motion useScroll → scene progress). Scenes:
1. Darkness, one signal point breathing. Scroll: point moves, a 45° route draws behind it at hero thickness.
2. The route reaches a station; the camera zooms *into* the station disc, which grows to fill the screen and becomes the next background color (forest). Color is carried by the diagram, never a fade-to-color.
3. Access: background transitions to cream paper as a sweeping line-band crosses the viewport; real Menlo/Foothill duotone photos reveal through masks shaped like the route stroke; FlapBoard flips "ACCESS ≠ OPPORTUNITY"-style statement in plain words.
4. Agency: the route branches into a build sequence; a NightShift mini prototype assembles in layers with parallax depth (z-separated planes).
5. Impact: zoom out; one station becomes many — the Bay Area diagram draws itself, lines in each line color, background deepens to ink.
6. Renewal: a line loops back to its origin (a new student's start), signal blocks light in sequence around the loop.
7. Finale: wordmark resolves from the diagram strokes; "Every campus is an on-ramp." CTA bands into product.
Smooth scrolling (Lenis, MIT, bundled) for buttery inertia; sticky pinned stage; everything GPU transforms. A thin scroll timetable on the right edge shows the scene stops (clickable to jump). Reduced motion: static stacked scenes.

## Awwwards bar (user: "it's another level. it's clean" — reviewed current SOTD winners: Gladeye "Where Opportunity Takes Root", Studio Freight, cher ami, Kaixa, Active Theory, Lynksen, SANTAL)
What they share, and what we adopt:
- Clean above all: enormous type (display 10–18vw on heroes), vast negative space, ONE accent color per scene, very few elements on screen at once. Restraint is what reads as premium; density reads as AI.
- Monochrome base + a single saturated accent per scene (our line colors, one at a time).
- Full-bleed imagery and type that bleeds off the edge (oversized wordmarks cropped by the viewport, e.g. HUXLEY vertical, SANTAL letterspaced).
- A deliberate preloader/intro (counter 000→100 in mono, then the first scene) — skippable, <2s.
- Smooth inertial scroll (Lenis), pinned scenes, horizontal-scroll chapters inside vertical scroll, scroll-scrubbed (not triggered) animation.
- Custom cursor on hero surfaces: small ring that grows/labels over interactive targets ("DRAG", "OPEN", "PLAY"); magnetic CTAs.
- WebGL/canvas image treatment where it adds meaning (photo reveals with displacement along the route line on hover/scroll) — use sparingly, Three.js or raw WebGL OK if bundled.
- Text: split-line masked reveals, marquee of station names, numbers that roll like odometers.
- Hover states on everything, all slightly different by context, all fast.
- Grid discipline: 12-col with visible alignment; micro labels in mono at corners (index numbers 01/08, coordinates, timestamps) — editorial wayfinding, not decoration.
- Inside the product (non-landing) keep the same cleanliness: one focal element per screen, big type, everything else quiet.
