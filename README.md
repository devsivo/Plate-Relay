# Plate Relay — NEXUS 2026 UI/UX Round 2 Interactive Prototype

**Team:** TEAM NEXORA  
**Challenge:** NEXUS 2026 | UI/UX (Round 2: Build & Test Your Prototype)  
**Login required:** **None** — opens directly into the interactive prototype with no login wall.

## What this prototype covers
An end-to-end, clickable web app for surplus food redistribution in Colombo across all four roles + community impact:
1. **Donor (`Post surplus food`)**: 20-second quick post, "Repeat last post", Gemini-powered AI photo/listing check with deterministic rule-bounded safety checks, and deterministic **Safe-Until Clock** (`GREEN` / `AMBER` / `RED`).
2. **Volunteer (`Relay offer`)**: Short relay leg (`≤ 20 min`), single offer card with route schematic, 3-point pickup checklist, **"Not now"** decline with zero penalty (rotates to next volunteer or escalates to Hub Steward), transparent AI+rules match breakdown, and weekday surplus forecast nudge.
3. **Hub Steward (`Hub check-in`)**: Arrival 3-point verification, portion count confirmation, **Reject with reason** (stops Care Points), **Hand out by Plate Pass 4-digit code** (no ID required), and **Offline Paper Backup Sheet**.
4. **Neighbour (`Your Plate Pass`)**: Trilingual switcher (`EN | සිංහල | தமிழ்`), private 4-digit Plate Pass, dietary/religious match pills, **"I'm on my way"** & **"Can't come: pass it on"**, zero public lists or photos, and an interactive **Basic Phone SMS Fallback** simulator.
5. **Community (`Our neighbourhood`)**: Weekly neighbourhood progress ring (counts only hub-confirmed plates inside the Safe-Until Clock), daily-capped Care Points & Care Badges, **Volunteer Passport** printable CV hours letter, Donor monthly CSR preview, and a timestamped Handover Explorer in **Activity & Logs** that lets you switch batches and filter events by role. Intentionally omits personal/donor leaderboards to prevent over-production or rushed unsafe food sharing.

## Built-in Normal & Stress-Test Scenarios
Use the **Usability & Stress Test Scenarios** panel on the left (desktop) to test both normal and exception paths:
- **1. Normal end-to-end flow** (Cooked veg rice & curry, 12 portions, green clock)
- **2. Stress: Unsafe listing flagged** (Raw fish tray flagged by simulated AI & blocked by fixed food-safety rule)
- **3. Stress: No volunteer accepts** (All eligible volunteers decline with zero penalty → escalates to Hub Steward)
- **4. Stress: Hub rejects arrival** (Broken seal spotted at Hub → rejected with reason → Care Points paused)
- **5. Stress: Poor connectivity / offline** (Enables Low-Data Lite Mode + SMS & paper backup)

## Demo profiles

Profile creation is optional. Use fictional contact details and a demo-only password. Vite development and preview offer account middleware. A static build uses browser storage.

- [AuthModal](src/components/AuthModal.tsx) collects the profile details and calls the account helpers. [auth.ts](src/logic/auth.ts) keeps profiles in `localStorage` and stores the current profile ID in `sessionStorage`. A tab with no saved profile starts as a guest. The modal can switch between saved local profiles directly.
- Sign-up hashes the password in the browser and tries `POST /api/accounts`, with browser storage as the static/offline fallback. Sign-in checks the local profile first, then tries the endpoint when no local profile matches. The [Vite middleware](vite.config.ts) stores profiles and password verifiers in `.relay-accounts.json` and returns the matching profile, including its verifier.
- This is a demonstration prototype, not production-grade authentication or account security. Password hashing uses a fixed-prefix SHA-256 digest (and a weaker compatibility fallback in unsupported contexts), with no server-issued session tokens. Relay-state requests do not enforce account identity. Do not use real passwords or sensitive personal information.

## Running locally
```bash
npm install
npm run dev
```

## Production build
```bash
npm run build
```

## Disclosures
- **Data:** All donors, volunteers, hubs, counts, and SMS logs are fictional/sample Colombo data.
- **Simulated AI:** Food-photo classification is requested from the configured Gemini API endpoint; the app then applies deterministic, rule-bounded safety checks. Volunteer ranking and surplus forecasting use deterministic in-app rules and sample presets. AI output is advisory and does not replace the Hub Steward’s physical inspection.
- **Libraries & Assets:** React, TypeScript, Vite, Tailwind CSS v4, `@phosphor-icons/react`, Google Fonts (`DM Sans`, `JetBrains Mono`, `Noto Sans Sinhala`, `Noto Sans Tamil`).
