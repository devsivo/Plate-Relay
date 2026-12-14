# Plate Relay

**NEXUS 2026 · UI/UX Round 2 — Develop: Build & Test**  
**Team:** TEAM NEXORA  
**Organised by:** Rotaract Club of University of Moratuwa

Plate Relay is a food-redistribution prototype that connects surplus-food donors, community hubs, volunteers and neighbours. It demonstrates a coordinated journey for listing surplus food, checking a donation, arranging handovers and making portions available to the community.

## Open the prototype

**[Launch Plate Relay](https://plate-relay.vercel.app/)**

- Runs in a browser; no installation is required.
- A guest/demo session is available. Account creation is optional.
- Use fictional details only.

## Core journey

1. **Donor:** Add surplus food, upload a photo and provide preparation and portion details.
2. **Volunteer:** Accept a collection task and transport the donation to its assigned hub.
3. **Hub steward:** Review the arriving donation, confirm portions and record the handover.
4. **Neighbour:** Browse available portions, reserve one and use the private Plate Pass collection flow.
5. **Community:** Review activity, missions and impact summaries.

The prototype also demonstrates a recipient home-delivery request, where a volunteer collects an allocated meal from the hub and continues to the recipient.

## Main capabilities

- **Food-check assistance:** Server-side AI photo analysis, supporting rule-based checks and a Safe-Until Clock.
- **Coordinated handovers:** Donation stages, volunteer pickup and hub handoff records.
- **Consistent demo locations:** Donor pickup and hub coordinates are saved with each donation so the same donation keeps its locations across role screens. Volunteer location updates are shown only when tracking is active.
- **Hub operations:** Arrival review, portion reconciliation, handover records and a printable backup list.
- **Delivery controls:** Settings includes a confirmation step to cancel active deliveries and return the demo to its normal starting state. Completed and rejected records are retained.
- **Community engagement:** Missions, points, badges, streaks and impact summaries.
- **Inclusive interface:** English, Sinhala and Tamil, responsive layouts, large-text, high-contrast and low-data settings.

## Connectivity and offline behaviour

- The app detects when the browser goes offline and displays a connection-status notice.
- In-progress donor form details are saved locally so a draft can be restored after a reload on the same device.
- Local state is retained while offline; when the connection returns, the app attempts to reconcile and sync shared state.
- AI photo analysis, map content, live location updates and cross-device changes require an internet connection. AI analysis is not bypassed when offline.
- Reconnection does not guarantee that every remote update will succeed. Check the current status before relying on a handover.

## Important prototype disclosures

Plate Relay is a **demonstration prototype, not a live food-rescue service**. People, hubs, donations, quantities, locations, scores and activity displayed in the demo are synthetic. Do not use it to arrange real donations or make real food-safety decisions.

- **AI is advisory only.** Photo analysis can estimate visible attributes; it cannot determine bacterial contamination, allergens, internal temperature or food-handling history. It does not certify that food is safe.
- **Matching is rule-based**, not a trained machine-learning model or a live dispatch network.
- **Forecasts and example activity are simulated.** Displayed volunteer hours are estimates, not verified attendance.
- **No real SMS gateway, partner-hub network, donor integration or recipient notification service is connected.** Some map and route elements use illustrative demo locations.
- **Accounts and data handling are prototype-grade.** Do not enter real names, contact details, addresses, passwords or other sensitive information.

## Run locally

**Requirements:** Node.js 22 and npm.

```bash
npm ci
npm run dev
```

Open the local URL printed by Vite.

Useful verification commands:

```bash
npm run typecheck
npm test
npm run build
```

The CI workflow runs dependency installation, TypeScript/Vite build verification and the test suite on pushes and pull requests targeting `main`.

## Technology

- **Frontend:** React, TypeScript, Vite and Tailwind CSS.
- **AI photo analysis:** Google Gemini through the server-side `/api/analyze-food` endpoint.
- **Maps:** Google Maps for map and direction views.
- **Motion and interface assets:** GSAP, icon libraries and third-party font assets.

The deployed AI endpoint requires the `GEMINI_API_KEY` environment variable to be configured on the server host. Keep the key out of client-side code and source control. A static frontend host alone cannot run the server API endpoint.

---

**Plate Relay · TEAM NEXORA**  
*NEXUS 2026 — Connect · Create · Secure*
