# Plate Relay

**NEXUS 2026 · UI/UX Round 2 — Develop: Build & Test**  
**Team:** TEAM NEXORA  
**Organised by:** Rotaract Club of University of Moratuwa

Plate Relay is a food-redistribution prototype that connects surplus-food donors, community hubs, volunteers and neighbours. It explores how a coordinated, trackable handover can help surplus food reach people who need it.

## Open the prototype

**[Launch Plate Relay](https://plate-relay.vercel.app/)**

- Opens in a browser; no installation is required.
- A guest/demo session is available. Account creation is optional.
- Please use fictional details only.

## Core experience

1. **Donor:** List surplus food and provide preparation and portion details.
2. **Volunteer:** Accept a collection task and transport the donation to a hub.
3. **Hub steward:** Check the arriving donation, confirm portions and allocate meals.
4. **Neighbour:** Reserve a portion and collect it using a private Plate Pass.
5. **Community:** Review confirmed handovers, activity and impact summaries.

The prototype also demonstrates a recipient home-delivery request, where a volunteer collects from the hub and continues to the recipient.

## Key features

- **Food-check assistance:** AI-assisted photo analysis, supported by rule-based food-safety checks and a Safe-Until Clock.
- **Matching:** Rule-based volunteer eligibility and candidate ranking.
- **Hub coordination:** Arrival checks, portion reconciliation, handover records and a printable backup list.
- **Gamification:** Missions, points, badges, streaks and impact summaries.
- **Inclusive experience:** English, Sinhala and Tamil; responsive layouts, large-text, high-contrast and low-data settings.
- **Recipient dignity:** Private Plate Pass codes and recipient aliases rather than public identity displays.

## Important prototype disclosures

Plate Relay is a demonstration prototype, **not a live food-rescue service**. All people, hubs, donations, quantities, locations, scores and activity shown in the demo are synthetic. Do not use it to arrange real donations or make real food-safety decisions.

- **AI is advisory only.** Photo analysis can estimate visible attributes; it cannot determine bacterial contamination, allergens, internal temperature or food-handling history. It does not certify that food is safe.
- **Matching is rule-based**, not a trained machine-learning model or live dispatch network.
- **Forecasts and example activity are simulated.** Displayed volunteer hours are estimates, not verified attendance.
- **No real SMS gateway, partner hubs, donor integrations or recipient notification service is connected.** Some map, route and tracking elements use illustrative demo locations.
- **Accounts and data handling are prototype-grade.** Do not enter real names, contact details, addresses, passwords or other sensitive information.

## Technology and credits

Built with **React, TypeScript, Vite and Tailwind CSS**. The prototype uses Google Gemini for optional server-side photo analysis, Google Maps for map and direction views, and third-party icon, animation and font libraries.

The technical report contains the project’s fuller implementation notes, testing evidence, limitations, team contributions and third-party asset/tool references.

---

**Plate Relay · TEAM NEXORA**  
*NEXUS 2026 — Connect · Create · Secure*
