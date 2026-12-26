# Deal Arbitar

**Fair offers. Clear decisions.**

Deal Arbitar is an evidence-driven AI agent for discount disputes. Built for **BuildSprint 2026, Category 3 — AI Agents for Trust and Support**, it checks offer terms against fictional purchase records, explains its recommendation, and revises it when new evidence arrives. A human reviewer makes the final decision.

## Screenshots

These screenshots show the local deterministic demo. Live Gemini runs are identified separately in the application.

### 1. Case inbox

![Case inbox with status summaries and C101 walkthrough](docs/screenshots/01-case-inbox.png)

### 2. Initial review

![C101 conditional recommendation with missing purchase date](docs/screenshots/02-initial-review.png)

### 3. Decision reversal

![C101 changes from conditional Rs 750 to ineligible Rs 0](docs/screenshots/03-decision-reversal.png)

### 4. Investigation timeline and human review

![Investigation tools and human review controls](docs/screenshots/04-investigation-timeline.png)

### 5. Test suite

![Test suite showing 13 passing scenarios](docs/screenshots/05-test-suite.png)

## Judge walkthrough

1. Open **Case Inbox** and select **Explore C101 walkthrough**.
2. Review the cropped Rs 2,500 bill and the 30% offer. The initial Rs 750 eligibility is conditional because the purchase date is missing.
3. Select **Add Sunday Receipt**. The agent checks the new receipt against the Monday–Saturday rule and revises the recommendation to ineligible, Rs 0.
4. Inspect **Rule checks**, **Timeline**, and **Revisions** to see the cited evidence and changes.
5. Use **Human review** to record an approval, request evidence, or escalate.

All records are fictional. Review actions stay inside the demo and do not send payments or messages.

## How it works

The server retrieves linked offer terms, bill records and historical cases. Gemini can choose investigation tools and summarize their findings. A deterministic evaluator handles dates, valid weekdays, merchant matching, excluded items, minimum spend, discount caps and high-value escalation. The interface exposes tool calls, citations and recommendation revisions.

When a live Gemini call is unavailable, the app labels its deterministic fallback. A configured project alone does not count as a verified live call.

### Project structure

- `src/` — React interface, case workspace, evidence vault and test suite
- `server/agent.ts` — Gemini orchestration and tool execution
- `server/evaluator.ts` — deterministic offer evaluation
- `server/mockData.ts` — fictional cases, offers, bills and test scenarios
- `server/store.ts` — demo case state and evidence history
- `shared/` — shared types
- `tests/` — repeatable automated checks
- `server.ts` — Express API and application server

## Run locally

Requirements are Node.js 22 and npm.

```bash
npm ci
npm run dev
```

Open http://localhost:3000.

```bash
npm test
npm run lint
npm run build
```

The exported project passed **14/14 automated checks**, TypeScript checks and the production build. Tests cover the C101 reversal, valid and expired offers, minimum spend, exclusions, missing and conflicting evidence, high-value escalation, caps and merchant mismatch.

### Test scenario results

All checks below passed in the local test run. No failures were observed.

| Test | Observed result | Status |
|---|---|---|
| T01 · Missing purchase date | Conditional | Pass |
| T02 · Sunday receipt | Ineligible, Rs 0 | Pass |
| T03 · Valid offer | Eligible, Rs 800 | Pass |
| T04 · Expired offer | Ineligible, Rs 0 | Pass |
| T05 · Below minimum | Ineligible, Rs 0 | Pass |
| T06 · Excluded gift card | Ineligible, Rs 0 | Pass |
| T07 · Missing bill | Needs evidence | Pass |
| T08 · Conflicting totals | Escalate | Pass |
| T09 · High-value dispute | Escalate, Rs 13,600 potential | Pass |
| T10 · Discount cap | Eligible, Rs 1,200 | Pass |
| T11 · Partial exclusion | Eligible, Rs 450 | Pass |
| T12 · Merchant mismatch | Ineligible, Rs 0 | Pass |
| T13 · Tuesday receipt | Eligible, Rs 600 | Pass |
| C101 walkthrough | Conditional Rs 750 → ineligible Rs 0; prior evidence retained | Pass |

## Google Cloud

The production server listens on the `PORT` environment variable and serves the built interface. The Dockerfile builds the app for Cloud Run. Set `GOOGLE_CLOUD_PROJECT`, `GOOGLE_CLOUD_LOCATION` (default `global`) and `GEMINI_MODEL` (default `gemini-3.5-flash`) for the server-side Gemini integration.

A C101 investigation was verified live on Cloud Run using Gemini 3.5 Flash. The deployed service currently requires authorized access. Live verification is reported only after a successful model call.

```bash
npm run build
NODE_ENV=production PORT=8080 npm start
```

The demo store is in memory. State can reset when an instance restarts and can differ across instances. This is suitable for the fictional walkthrough and needs persistent storage for production use.

## Credits

Built during BuildSprint 2026 with Google AI Studio, Gemini, React, Vite, Express and Lucide. All example disputes and records are fictional.

## License

Released under the [MIT License](LICENSE).
