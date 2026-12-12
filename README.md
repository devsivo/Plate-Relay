# Plate Relay

**NEXUS 2026 · UI/UX Round 2 — Build & Test Your Prototype**  
**Team:** TEAM NEXORA  
**Organised by:** Rotaract Club of University of Moratuwa

Plate Relay is a prototype for redistributing surplus food in Colombo through short volunteer journeys and trusted community hubs. It is designed around one traceable journey: a donor lists a food batch, a volunteer accepts and transports it, a hub steward checks and allocates it, and a neighbour reserves and collects a portion using a private Plate Pass.

> **Prototype, not a live food-rescue service.** All people, hubs, donations, quantities, locations and activity records shown in the demo are synthetic. Do not use this prototype to arrange real food donations or make real food-safety decisions.

## Open and run the prototype

**Live prototype link:** Add the verified public deployment URL here after the production build and all core flows have been tested in a browser. The repository URL is not a substitute for a working prototype link.

**Login:** A guest/demo session is available; account creation is optional. Use fictional details only.

### Run locally

Requirements: Node.js 22 or later and npm.

```bash
npm ci
npm run dev
```

Open the local URL printed by Vite. For the Gemini photo-check feature, create a local `.env.local` file and add a server-side key:

```env
GEMINI_API_KEY=your_key_here
```

Never commit API keys or put them in a `VITE_*` browser-exposed variable. The local Vite middleware proxies photo checks without exposing the key to the browser.

### Build and test

```bash
npm run build
npm test
```

The build runs TypeScript checking before Vite production bundling. The current automated test suite covers Plate Pass reservations, portion reconciliation, home-delivery constraints and shared-state deletion merging. It is not a substitute for manual usability testing.

**Latest repository CI:** [Plate Relay CI](https://github.com/devsivo/Plate-Relay/actions/runs/49021768552) — passed for commit `5a082397d5b28f03d15e9f17a7a5c6e6480f971f` (12 December 2026). The separate [GitHub Pages deployment](https://github.com/devsivo/Plate-Relay/actions/runs/49021766789) was still pending when this README was updated.

## The core journey

1. **Donor — list surplus.** Add a food photo, food details, portion count, source and preparation information. The photo-check request uses Gemini when the server is configured. A rule-based Safe-Until Clock bounds the available time and blocks prohibited listings.
2. **Volunteer — accept and collect.** Review a relay offer, accept or decline, follow the pickup and hub journey, and complete the pickup checklist. Declining is not treated as a safety failure.
3. **Hub steward — inspect and allocate.** Confirm the arrival checklist and received portion count, or reject the batch with a reason. Allocate portions and hand them out using Plate Pass codes. A printable paper sheet is available as a manual backup.
4. **Neighbour — reserve and collect.** Review available food and dietary tags, reserve portions, view a private code, mark the journey to collect, or pass the reservation on.
5. **Community — review impact.** View hub-confirmed portion totals, weekly mission progress, badges, activity/handover records, a printable volunteer-hours summary and a donor summary.

## What is implemented, and what is simulated

| Area | Current prototype behaviour | Important boundary |
|---|---|---|
| Donor listing | Interactive listing form, photo upload/sample presets, repeat-last-post and Safe-Until Clock | Sample presets are not real donations. |
| Photo analysis | Gemini 3.5 Flash Lite Vision is called through `/api/analyze-food` when configured | It estimates visible attributes only. A photo cannot establish temperature history, bacteria, allergens or whether food is safe to eat. |
| Food-safety decisions | Deterministic rule checks, time-window countdown, blocking flags and expiry cancellation | Rule windows are prototype assumptions, not approval by Sri Lankan health authorities. Hub inspection remains necessary. |
| Volunteer matching | Deterministic eligibility and candidate ranking, offer acceptance/decline and checklist | This is rules-based matching, not a trained AI matching model or a live dispatch network. |
| Surplus forecasting | Sample forecast cards and pledge interactions | Forecasts are sample/demo data; no validated predictive model is trained on real donor history. |
| Hub workflow | Arrival confirmation, portion reconciliation, rejection reasons, Plate Pass handout and printable backup | No real hub partners or physical handovers are connected. |
| Neighbour workflow | Portion reservation, private pickup code, dietary preferences, pass-on and directions | No real recipient accounts or notifications are connected. |
| SMS / offline | Illustrative SMS-style messages, low-data presentation mode, browser-local state persistence, saved donor drafts, offline status banner and reconnect synchronisation | **No SMS gateway is integrated.** Maps, live GPS, AI photo analysis and cross-device updates require connectivity. Offline changes remain on the current device until reconnection and successful sync. |
| Maps and tracking | Map embeds, route links and a live-tracking interface; each donation snapshots its donor pickup and hub coordinates for consistent use across role screens | Sample locations/routes remain illustrative. Volunteer GPS is live only while tracking is active; this is not a production dispatch or navigation service. |
| Gamification | Points, tiers, badges, streaks, mission progress, activity records and printable summaries | Seeded scores and example rewards are synthetic; rewards are not redeemable partner offers. |
| Languages and accessibility | English, Sinhala and Tamil copy, large-text and high-contrast settings, low-data mode and responsive layouts | These are implemented design features, not evidence of a completed WCAG 2.2 AA audit or testing with assistive-technology users. |

## AI, matching and food-safety disclosures

### Photo analysis

The donor photo is sent to the server-side Gemini endpoint. The model returns a structured estimate of the visible food category, portion count, possible visual concerns and related attributes. The application then applies deterministic safety rules and caps the time window; AI output cannot extend a rule limit or override a blocking flag.

**AI is advisory, not a food-safety certificate.** Images cannot reliably reveal bacterial contamination, allergens, internal temperature or the full handling history. A positive visual result must never be interpreted as proof that food is safe. The hub steward's physical checks and applicable public-health guidance take precedence. The prototype's time limits still need review with relevant Sri Lankan food-safety authorities before any real deployment.

### Volunteer matching and forecasting

Volunteer candidate ranking is deterministic and rule-based. Forecast cards are seeded examples rather than predictions trained on real operational data. These features should be described to reviewers as rules/sample-data demonstrations, not as machine-learning systems.

## Gamification and integrity notes

The prototype includes care points, badges, streaks, a neighbourhood mission, a volunteer-hours summary and donor summaries. Points are intended to reward confirmed, careful participation rather than the amount of food donated.

Two items need a product decision before judging:

- **A public volunteer leaderboard currently exists in the code.** This conflicts with the Round 1 proposal's commitment not to rank people. Decide whether to remove/disable it or revise the proposal and explain how ranking will not pressure volunteers or undermine recipient dignity.
- **The current points implementation should be checked against the stated daily cap.** The daily progress value is capped, but the total-points update path can still add the full reward. Do not claim that total rewards are daily-capped until this is corrected and tested.

The Volunteer Passport's displayed hours are calculated from fixed prototype estimates based on confirmed batches and volunteer legs; they are not measured attendance or verified real-world hours. Label them as estimates in the demo/report, or implement actual confirmed time records before calling them verified hours.

## Data, privacy and technical limitations

- **Synthetic data only:** sample donors, volunteers, hubs, recipient aliases, quantities, forecasts, scores and activity records are fictional. Keep real names, phone numbers, addresses and passwords out of the demo.
- **Browser-local persistence and offline recovery:** the frontend stores working state and in-progress donor form drafts (including the selected photo) in browser storage. When the connection returns, it fetches the shared snapshot, merges local changes and retries synchronisation. This is a best-effort prototype queue, not a guaranteed durable multi-device database; clearing browser storage or changing devices can lose unsynchronised changes.
- **Connectivity boundaries:** offline mode keeps supported local work available and pauses server polling. The app shows an offline banner; reconnecting triggers a sync attempt. Gemini photo analysis requires a connection to the configured server endpoint. It times out and retries transient failures, but it does not bypass the AI check when unavailable. Maps, live GPS and cross-device updates are not available offline.
- **Location consistency:** donor pickup and hub coordinates are captured on the donation record and reused across donor, volunteer and hub tracking screens, rather than recalculated from changing profile locations. Volunteer position is a separate live tracking value and changes while tracking is active.
- **Local development API:** `vite.config.ts` supplies development/preview middleware for `/api/analyze-food`, `/api/relay-state` and `/api/accounts`. The relay-state and account middleware are not production serverless endpoints in this repository.
- **Hosted API:** `api/analyze-food.js` is a Vercel-style serverless endpoint and `workers/analyze-food.js` is a Cloudflare Worker entry point for the Gemini photo check. A static GitHub Pages deployment cannot execute these server-side endpoints. Configure a supported backend and `GEMINI_API_KEY` for hosted AI analysis.
- **Demo authentication only:** profiles use browser storage and a prototype password digest; there are no production-grade sessions or account authorization. The relay-state API does not enforce user identity. Do not use real credentials or sensitive information.
- **No real SMS, partner hubs, donor integrations or recipient notifications** are connected.

**Hosting note:** the repository CI build is green, but that alone does not prove the public Pages site is serving the Vite-built application or that its API is available. Before sharing a live link, deploy the built `dist/` application to a host configured for Vite/SPA routing, configure the Gemini server endpoint, and test the URL in a clean browser session.

## Accessibility and recipient dignity

The interface provides English, Sinhala and Tamil; large-text and high-contrast settings; responsive role screens; private Plate Pass codes; dietary preference filters; and no requirement to display a recipient's identity publicly. The prototype uses fictional recipient aliases and does not require recipient photos.

The low-data mode, local draft persistence, reconnect sync attempt and printable hub sheet improve resilience under limited connectivity. They do not replace a guaranteed offline-first database, real SMS service, or field-tested assisted-access process.

## Testing status

### Automated checks

- `npm run build` — TypeScript check and production bundle.
- `npm test` — Node test suite for Plate Pass and reservation logic.
- CI runs both commands on pushes and pull requests to `main`.

### Human usability testing — required before submission

No real participant results are claimed in this repository. The Round 1 proposal states that the team had not yet conducted its own interviews. Complete and record the two Round 2 scenarios with 3–5 participants, using fictional prototype data:

**Scenario A — normal conditions**
- Ask a tester to post a sample donation, accept the volunteer leg, complete pickup checks, confirm the hub arrival, reserve a portion and reach the impact view.
- Record participant role (without unnecessary personal details), device, task completion, errors, time taken and points of confusion.

**Scenario B — stress / exception**
- Test at least one exception such as an unsafe listing, no volunteer accepting, hub rejection or limited connectivity.
- Record what happened, whether the user understood the safety outcome, where they struggled and what the team changed afterwards.

Keep raw notes anonymised. Clearly separate real observations from assumptions and simulated scenario results. Do not invent participants, timings, completion rates or impact numbers.

## NEXUS Round 2 submission checklist

- [ ] Deploy the Vite-built app to a public URL and verify it opens without login in a clean browser.
- [ ] Test the full donor → volunteer → hub → neighbour → impact journey from start to finish.
- [ ] Fix the leaderboard / no-ranking inconsistency and the daily points-cap issue.
- [ ] Label Volunteer Passport hours as estimates or implement genuinely measured and confirmed hours.
- [ ] Replace any wording that suggests a photo check certifies food as safe; make its advisory limits visible in the UI.
- [ ] Decide whether to implement real SMS or clearly present the current SMS content as a simulator.
- [ ] Test offline startup, editing a donor draft, reloading while offline, reconnect merging and AI timeout/retry on the target devices and browsers.
- [ ] Conduct and document both required usability scenarios with 3–5 real testers; include changes made after testing.
- [ ] Prepare the technical report (maximum 5 pages excluding references) with problem evidence, solution flow, AI/gamification data and risks, prototype/testing, 2–4 KPIs with baselines/targets/assumptions, feasibility, privacy and references.
- [ ] Record a demo video of no more than 5 minutes showing the prototype in use, especially the complete core journey and one exception case.
- [ ] Put the PDF report, working prototype link/README and demo video in one Google Drive folder with view access.
- [ ] Add every team member's actual role to the report; verify all sources, assets, icons, fonts and library licences.

## Technology and third-party resources

- **Application:** React, TypeScript, Vite and Tailwind CSS.
- **Icons:** `@phosphor-icons/react` and `lucide-react`.
- **Animation:** GSAP and `@gsap/react` are project dependencies.
- **AI:** Google Gemini 3.5 Flash Lite Vision via a server-side API endpoint.
- **Maps:** Google Maps embeds and directions links.
- **Fonts loaded by the interface:** Cabinet Grotesk (Fontshare); Caveat, Plus Jakarta Sans, Acme, Akshar, Aladin, IBM Plex Mono, Noto Sans Sinhala and Noto Sans Tamil (Google Fonts).
- **Local visual assets:** app logo, favicon files, role illustrations and `img/gal.jpeg`. The team must verify and add the original creator/source and licence for each asset before submission; do not assume an asset is original or licence-free merely because it is stored in this repository.

For the technical report, retain the Round 1 research references and add any new sources used during Round 2. Disclose AI assistance and describe which work was completed by team members. The prototype is a demonstration of a proposed workflow, not evidence of real meals delivered, people helped, volunteer hours or measured environmental impact.
