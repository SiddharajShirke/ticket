# dev.md: who works in which phase, and the end-to-end guide for the frontend (M4 Priyanshu)

**Written:** Mon 30 Nov 2026, after Phase 0 (frontend side). **Deadline:** Sun 6 Dec 2026.
**Sources:** `FieldServe_Master_Plan.md` (Parts 4, 5, 7), `docs/plan/GUIDE_M4_Priyanshu.md`, `docs/plan/GUIDE_M1_Siddharaj.md`, `DECISIONS.md`, `CHANGELOG.md`, `CONTRACT_LOG.md`, and the code in this repo.

**How this file and the personal guide stay in sync.** Section 5 of this file is the same plan as `GUIDE_M4_Priyanshu.md` (same tasks, same order, same dates, same "where" and "done when"). This file adds the "how", written against the code that exists today. If you change one, change the other in the same pull request, and add a row to `CHANGELOG.md`. If they ever disagree, the personal guide and SSOT section 6 win, and you fix this file.

---

## 1. The team

| Person | Role | GitHub | Owns |
|---|---|---|---|
| M1 Siddharaj | Lead, integrator. Foundation, retrieval, learning, ingestion | `@SiddharajShirke` | ingestion repo; backend `retrieval/`, `learning/`, `feedback/`, `mcp/servers/knowledge/`; `team/` |
| M2 Gauri | Core backend | `@toharegauri` | `auth/`, `mock_sms/`, `tool_gateway/`, `mcp/` client and SMS server, `sync/`, config service, `config/registry.yaml` |
| M3 Fatema | Agents and ticket life cycle | `@fatemaparkar` | `agents/`, `tickets/`, `notifications/`, `jobs/`, `spec/states.yaml`, `prompts/` |
| M4 Priyanshu | **Frontend (the whole repo)** | `@priyanshu-parkar` | this repo |
| M5 Deepali | Data, images, platform | `@deepali-parkar` | `fixtures/`, `scripts/seed/`, `images/`, intake graph, `eval/`, `infra/` |

Code ownership in this repo: all five people are owners of every path (decision D-032). Any one of them can approve a pull request. Nobody approves their own pull request.

---

## 2. The phases at a glance

| Phase | Dates | Goal | Gate (what must be true before the next phase) |
|---|---|---|---|
| **0** Foundation | Sun 29 Nov (M1 alone) | Everyone can start without waiting | Tag `phase0-v1`; see section 4 |
| **1** Build on contracts | Mon 30 Nov to Tue 1 Dec | Everyone builds first blocks against contracts and fixtures | Day 1 and 2 tasks Done and merged, CI green, Azure names in SSOT section 8, nobody blocked |
| **2** Core real, first joined run | Wed 2 Dec to Thu 3 Dec | Login, seed data, triage, approvals, Copilot endpoint, chat and lead screens real | Day 3 and 4 tasks Done. **Integration Day 1, Thu 3 Dec 15:00 to 18:00**, steps 1 to 5 pass on real data |
| **3** Full flow wired, second joined run | Fri 4 Dec to Sat 5 Dec | Real index, cited answers, finish and sign-off, offline basics | Day 5 and 6 tasks Done. **Integration Day 2, Sat 5 Dec**, from a clean pull on two laptops |
| **4** Fix, freeze, demo | Sun 6 Dec | Fix bugs, freeze, rehearse, demo | **12:00 freeze**, 14:00 rehearsal, 17:00 M1 tags `release-6dec` |
| After 6 Dec | Mon 7 Dec to about Wed 16 Dec | Rest of the scope, same order | Each guide lists the days |

Daily rhythm for everyone (Part 7.1): stand-up 09:30, pull `main` 09:40 and 13:30, merge window closes 18:00, end-of-day update 18:30 (SSOT status, `CHANGELOG.md`, post `EOD: done / not done / blocked`), M1 posts `MAIN GREEN` or `MAIN RED` at 18:45.

---

## 3. Who is in which phase, and doing what

Numbers are task ids from the plan, with the story points in brackets. Full titles, "done when" checks and folders are in each person's guide.

### M1 Siddharaj (guide: `GUIDE_M1_Siddharaj.md`)
| Phase | Tasks |
|---|---|
| 0 | Phase 0 for all three repos, change drills, tag `phase0-v1`, hand-off message |
| 1 | 524 (2) split into three repos; 540 (2) ingestion bootstrap; 541 (2) source loader; 165 (2) VectorStore and search index; 542 (3) PDF parser; 676 (1) acceptance criteria |
| 2 | 543 (2) chunker; 544 (2) embedder; 545 (2) upserter; 162 (2) hybrid retrieval; 164 (1) similar work orders; 182 (1) vision extract; 183 (2) Copilot fix path |
| 3 | 166 (2) provider adapters; 184 (3) cited answers; 549 (1) ACL tags; 393 (2) knowledge MCP server; 523 (2) ingestion design; 546 (2) bulk ingestion |
| 4 | 522 (2) retrieval design; 550 (2) query rewrite; 560 (1) learn from closed work order; 612 (1) fast-path design |
| Also | Runs both integration days, approves contract changes, daily `MAIN GREEN` check, tags `release-6dec` |

### M2 Gauri (guide in Master Plan Part 11)
| Phase | Tasks |
|---|---|
| 1 | 102 (2) Dockerfile (CI only); 113 (3) auth: login, refresh cookie, logout, `/me`; 392a (1) SMS MCP schemas; 613 (1) auto-approval design; 121 (3) svc schema and seed loader; 122 (3) mock SMS API; 526 (1) Tool Gateway design |
| 2 | 141 (2) Tool Gateway; 144 (2) approvals; 690 (3) config service; 123 (2) server-side threshold limit; 142 (2) audit log; 193 (1) settle job; 331 (2) sign-off OTP |
| 3 | 103 (3) backend CI/CD; 115 (1) settings service; 332 (1) reopen and deemed-complete; 391 (2) MCP client; 174 (2) visit pack; 392 (3) SMS MCP server; 691 (2) business values into config |
| 4 | 143 (3) undo endpoint; 673 (2) SMS client port; 694 (2) policy rules as data |

### M3 Fatema (guide in Master Plan Part 12)
| Phase | Tasks |
|---|---|
| 1 | 116 (2) job queue; 157a (1) safety prompt set; 171 (2) LangGraph state and tracer; 191 (2) structure notes and draft visit log; 114 (2) RBAC; 117 (2) notifications and SSE stream; 185 (1) Copilot API; 192 (2) engineer review and confirm API |
| 2 | 124 (2) ticket webhook; 155 (3) corpus hand-over; 170 (2) states and transition engine; 172 (3) triage nodes; 176 (1) assign engineer; 177 (2) threshold router; 178 (1) end to end |
| 3 | 173 (3) diagnose and validate; 175b (2) policy module; 181 (2) safety guard; 118 (3) Ticket 360 timeline API; 301 (3) customer sign-up and email OTP; 610 (1) self-healing design |
| 4 | 175 (2) estimator and priority; 176b (2) approval timers; 186 (2) Copilot job intents; 187 (1) action proposals |

### M4 Priyanshu (guide: `GUIDE_M4_Priyanshu.md`, detail in section 5 below)
| Phase | Tasks |
|---|---|
| 1 | 202 (3) jobs list and ticket detail; 204 (2) Finish wizard; 212 (2) approvals queue; 104 (2) frontend CI/CD; 205 (2) design system; 316 (1) live ticket status; 402 (2) upload widget |
| 2 | 203 (3) Copilot chat UI; 528 (3) wireframes; 697 (1) runtime config in the app; 214 (2) admin; 315 (3) customer chat UI; 571 (2) streaming hook |
| 3 | 211 (3) lead board and Ticket 360; 660 (2) PWA offline shell; 713 (2) storage resilience; 403 (1) device test pass; 582 (3) frontend tests; 661 (3) local drafts and queue |
| 4 | 215 (1) metric tiles; 645 (3) after-photo capture and QR scan; 712 (3) sync engine |
| After | 213, 334, 363, 648 (Mon 7 Dec); 168, 382, 572, 605, 657 (Tue 8 Dec); 324, 647, 710 (Wed 9 Dec); 342, 650, 682 (Thu 10 Dec); 573, 588, 683 (Fri 11 Dec); 232 (Mon 14 Dec) |

### M5 Deepali (guide in Master Plan Part 14)
| Phase | Tasks |
|---|---|
| 1 | 101 (3) Azure resources; 151 (2) product catalogue; 152 (2) installed base; 154 (2) 300 historical work orders; 156 (3) 60 labelled tickets; 530 (2) Azure deployment design |
| 2 | 003 (1) email domain; 153 (1) engineers and demo users; 303 (2) customer contacts seed and read APIs; 311 (3) customer Intake graph; 304 (1) site contacts; 314 (2) severity and summary; 529 (2) evaluation design; 602 (1) secrets matrix; 611 (1) image memory design |
| 3 | 312 (1) language mirroring; 603 (1) release checklist; 614 (1) privacy design; 640 (2) vision confidence; 667 (2) held-out evaluation; 233 (1) README and runbook; 313 (2) duplicate check; 381 (3) semantic duplicates and FAQ; 696 (1) no-hardcode CI checks |
| 4 | 106 (2) telemetry; 221 (3) evaluation harness; 401 (2) upload API |

### Who hands what to whom (the ones that touch the frontend)
| Frontend task | Needs | From | Ready on |
|---|---|---|---|
| 204 Finish wizard | 192 review and confirm API; 331 sign-off OTP | M3; M2 | Tue 1 Dec; Thu 3 Dec |
| 212 Approvals | 144 approvals | M2 | Wed 2 Dec |
| 104 Deploy | 101 Azure resources | M5 | Mon 30 Nov |
| 316 Live status | 117 notifications and SSE | M3 | Tue 1 Dec |
| 402 Upload widget | 401 upload API | M5 | Sun 6 Dec |
| 203 Copilot UI | 185 Copilot API | M3 | Tue 1 Dec |
| 697 Runtime config | 690 config service | M2 | Wed 2 Dec |
| 214 Admin | 114 RBAC | M3 | Tue 1 Dec |
| 315 Customer chat | 301 customer login | M3 | Sat 5 Dec |
| 211 Board and Ticket 360 | 118 timeline API | M3 | Sat 5 Dec |
| Others need from you | 582 tests (M5, Sat 5 Dec), 712 sync (M5, Sun 6 Dec), 713 storage (M5, Fri 4 Dec) | | |

The producer posts `HANDOVER <task> merged. Use: <one line>. Contract change: none.` The consumer answers `GOT IT` or `PROBLEM <what>` within 2 hours. Until it is ready you build against the contract and fixtures (mock mode), so you never wait.

---

## 4. Phase 0: what was built, checked against the plan

**Frontend items (Part 4.1) and where they live**

| Item | What | Where | State |
|---|---|---|---|
| F1 | Vite + React + TypeScript project, Node 22 pinned, lock file, folder layout from `FIELDSERVE_FOLDER_STRUCTURE_FINAL.md` | `package.json`, `.nvmrc`, `src/` | Done |
| F2 | Routes and role guards for customer, engineer, lead, admin; one empty page per route | `src/app/router.tsx`, `guards/RequireRole.tsx`, `src/features/*/…Home.tsx` | Done |
| F3 | API client generated from the OpenAPI file; CI fails on drift; version check | `src/api/generated/schema.d.ts`, `scripts/*.mjs`, `npm run check:api` | Done |
| F4 | Mock mode (MSW) answering every operation from the shared fixtures, with errors and SSE events | `src/mocks/`, `npm run dev:mock` | Done (53 of 53 operations; a test fails if one is missing) |
| F5 | Dev login, layout, bottom navigation, loading, empty and error components. Also phone or email + code login | `src/app/login/`, `src/app/layout/`, `src/components/` | Done |
| F6 | Runtime config loader (flags, languages, limits). Flags drive the route registry | `src/app/providers/runtimeConfig.tsx` | Done |
| F7 | Vitest and Playwright set up with passing tests; CI workflow | `tests/`, `.github/workflows/ci.yml` | Done locally. **Not yet run on GitHub** |
| F8 | `.env.example`, README with 5 steps | repo root | Done |
| F9 | One route registry and one nav registry | `src/app/routes.registry.ts`, `nav.registry.ts` | Done |

**Steps P0.9 and P0.10:** the four role shells open in mock mode, and the smoke path works in mock mode and against the real backend through the dev proxy.

**Change drill (e):** adding a new role with one screen touched one foundation file by one line (the route registry). The test `tests/unit/drill-e.test.tsx` stays in the repo and runs on every `npm run check`.

**"Complete" list (Part 4.3), frontend items**

| # | Condition | Result |
|---|---|---|
| 2 | Fresh clone runs in mock mode and against the real backend | PASS in mock mode. Real backend PASS through the dev proxy; a direct browser call fails until M1 adds CORS |
| 3 | CI green | **Open.** Nothing is pushed yet. The same steps pass locally |
| 6 | Generated client matches the contract, CI fails if not | PASS |
| 7 | Smoke path (dev login, create a ticket, read back; engineer sees the jobs) | PARTIAL. The real backend does not store a new ticket yet. Mock mode does |
| 9 | No `.sh`, `.bat`, `.ps1`, Makefile | PASS |
| 10 | SSOT, Change Log, Contract Log, Decision Log exist | PASS (files exist). M1 fills SSOT sections |
| 11 | Change drills | (e) PASS. (a) to (d) and (f) are backend |
| 12 | Foundation files in CODEOWNERS | PASS. By decision D-032 all five people own every path |
| 13 | Branch protection on, tag `phase0-v1` exists | **Open.** Done by hand by M1 after CI is green |

**Open items before Phase 0 is fully closed**
1. M1 commits and pushes this repo, and CI turns green on GitHub.
2. M1 turns on branch protection on `main` (require the CI check, one approving review, "Require review from Code Owners").
3. M1 tags `phase0-v1` and sends the hand-off message (Part 4.5).
4. Backend (M1): add CORS; make the refresh cookie work across sites before the Azure deploy; decide how `x-roles` names new roles (CONTRACT CHANGE); the backend must store a ticket when a chat message arrives (M3, tickets module).
5. The contract files are named `registry.yml` and `states.yml` here. The structure file says `.yaml`. M1 decides which name stays.

**Decisions made for the frontend (in `DECISIONS.md`)**
| ID | Decision |
|---|---|
| D-027 | API client generated with openapi-typescript and openapi-fetch |
| D-028 | Mock mode with MSW reading `contracts/fixtures`; styling with Tailwind CSS |
| D-029 | Node 22 pinned; login screen offers dev-login and phone or email with a code |
| D-030 | Dev only: Vite proxies `/api` to the backend (`VITE_DEV_PROXY_TARGET`) until CORS exists |
| D-031 | The two registry files were set to be approved by M4 alone (superseded in this repo by D-032) |
| D-032 | All five team members own every path in this repo's CODEOWNERS |

---

## 5. Priyanshu: end-to-end guide (same plan as `GUIDE_M4_Priyanshu.md`)

### 5.1 Your scope and rules
You own the whole frontend: customer chat, engineer screens (jobs, Copilot, Finish wizard, offers), lead screens (board, Ticket 360, approvals, audit, KB admin, exception queue), admin screens, the PWA, offline drafts and sync, accessibility and the frontend tests. 41 tasks, 83 SP; 49 SP by 6 Dec.

- The frontend has **no business rules, no database, no AI calls, no secrets**. Numbers and messages come from `GET /config/runtime` or the API.
- 360 px phone first. Touch targets 44 px or more. No token in local storage.
- Never edit `contracts/` (read-only copy from the backend) or `src/api/generated/`. To change a contract post `CONTRACT CHANGE` in the channel. You consume C1, C4, C5, C7, and you approve any change to C1 and C4.
- No shell scripts. Node programs only. Add a package only with M1's approval; never regenerate the whole lock file.
- Never commit secrets.

### 5.2 Your first 10 minutes (first-run check, do it first on Day 1)
1. `git pull` on `main`. Use Node 22 (`.nvmrc`). Run `npm ci`.
2. Follow README steps 1 to 5.
3. `npm run dev:mock`. Click the four dev-login buttons (customer, engineer, lead, admin). Each shell opens with its bottom navigation. Try phone login with the phone in `contracts/fixtures/contacts.json` and the mock code in `src/mocks/otp.ts`.
4. `npm run check`, then `npm run test:e2e`.
5. Real backend: `VITE_DEV_PROXY_TARGET=<backend URL> npm run dev` with an empty `VITE_API_URL`. Dev login works. Optional: `REAL_API_URL=<backend URL> npm test`.
6. Post `READY` or `BLOCKED <why>` in the channel.

### 5.3 Your toolbox: what exists and how to use it

| You want to | Do this |
|---|---|
| Run the app with no backend | `npm run dev:mock` (mock mode answers from `contracts/fixtures`) |
| Run against the real backend | `VITE_DEV_PROXY_TARGET=http://localhost:8000 npm run dev` (leave `VITE_API_URL` empty). Once M1 adds CORS you may set `VITE_API_URL` to the host instead |
| Add a screen | Create `src/features/<area>/<Screen>.tsx` (default export). Add or edit **one line** in `src/app/routes.registry.ts` (`role`, `path`, `screen`, optional `flag`). Add a label in `src/app/nav.registry.ts` if it belongs in the bottom navigation |
| Hide a screen behind a feature flag | Put `flag: 'offline_sync'` (a key in `GET /config/runtime` flags) on the registry line. The route does not exist while the flag is off |
| Call the API | `import { api } from '../../api/client'`, then `api.GET('/engineer/jobs')`. Fully typed from the contract. The access token and an `Idempotency-Key` on every write are added for you. Errors are RFC 7807 `problem+json` in `error` |
| Read config values | `useRuntimeConfig()` returns `flags`, `languages`, `limits`. Never write these as constants |
| Know the user | `useAuth()` returns `status`, `role`, `user`, `permissions` |
| Use shared UI | `import { Button, FormField, Card, Table, Loading, Empty, ErrorState } from '../../components'` |
| Change the look | Tokens in `src/styles/index.css` (`@theme`). Tailwind classes in components |
| Test | Vitest + Testing Library in `tests/unit/`; Playwright in `tests/e2e/`. Mock server for unit tests: `src/mocks/server.ts` |
| Check everything | `npm run check` (lint, type-check, client check, unit tests, build) then `npm run test:e2e` |
| Regenerate the client | `npm run gen:api` after the backend publishes a new contract version (copy the files into `contracts/` first) |

**Mock mode facts.** All 53 contract operations answer. State is in memory and resets on a page reload (a reload also logs you out in mock mode). A chat message creates a ticket and the stream sends `token`, `citation`, `message`, `status`, `done`. The mock one-time code and password are in `src/mocks/otp.ts` and exist only in the mock layer.

### 5.4 How to do one task, every time
1. Pull `main`. Make one branch per task: `task/<number>-<short-name>`.
2. Read the task's "done when" below. Check "Depends": if the backend part is not ready, build in mock mode.
3. Write the screen in `src/features/...`, add the one registry line, call the API through `api`. Use the base components first; add a new shared component to `src/components` only if two screens need it (that is a foundation change: say so in the pull request).
4. Write or update a test (unit, and a Playwright flow if the task says so).
5. `npm run check`. Fix everything. Test on a 360 px phone width.
6. Open a pull request (template in `.github/pull_request_template.md`). One teammate approves. Merge to `main` before 18:00.
7. Add your row at the end of `CHANGELOG.md`. Set the task Done in SSOT section 6.
8. If anyone depends on it, post `HANDOVER <task> merged. Use: <one line>. Contract change: none.`

### 5.5 Your tasks, by day

**Day 1, Mon 30 Nov (Phase 1), 7 SP**
- **202** (3 SP, A) My jobs list and ticket detail with visit pack (procedure, parts, tools, hours, priority, SLA clock)
  - Where: `src/features/engineer`. Done when: mobile-first, works at 375 px.
  - How: `api.GET('/engineer/jobs')` for the list and `api.GET('/engineer/jobs/{id}/visit-pack', { params: { path: { id } } })` for the detail. Replace the line for `EngineerHome` in `routes.registry.ts` and add a second line for the detail path (for example `/engineer/jobs/:id`). Mock: log in as engineer; you see job `wo-1`. Show the SLA clock from `sla_due_at`. Use `Table` and `Card`.
- **204** (2 SP, A) One Finish job wizard: notes, AI log review, request sign-off, OTP or customer unavailable
  - Where: `src/features/engineer/finish`. Done when: cannot reach IN_REVIEW without a confirmed visit log (API 409). Depends: use fixtures until 192 (M3, Tue 1 Dec) and 331 (M2, Thu 3 Dec).
  - How: steps call `POST /jobs/{id}/notes`, `/draft-log`, `/confirm-log`, `/request-signoff`, `/signoff`. Show a 409 `problem+json` with `ErrorState`. The real backend enforces the rule; the mock does not.
- **212** (2 SP, A) Approvals queue: draft work orders over the cost threshold (money only), cost breakdown, one-click decide
  - Where: `src/features/lead` (approvals). Done when: costly-ticket demo path works. Depends: use fixtures until 144 (M2, Wed 2 Dec).
  - How: `api.GET('/approvals', { params: { query: { status: 'pending' } } })` and `api.POST('/approvals/{id}/decide', { body: { decision: 'approve' } })`. The threshold is a config value (`approval.cost_threshold`); never hard-code it. Mock has one pending approval.

**Day 2, Tue 1 Dec (Phase 1), 7 SP**
- **104** (2 SP, A) Frontend CI/CD: lint, type-check, build, deploy to Static Web Apps; env config
  - Where: `.github/workflows` + `staticwebapp.config.json`. Done when: PR preview URL and `main` deploys to Static Web Apps. Depends: 101 (M5, Mon 30 Nov).
  - How: `ci.yml` already runs lint, type-check, client check, tests, build and the browser smoke test. Add a deploy job with the Static Web Apps deploy action, pinned to an exact version. The deployment token is a GitHub secret from M5. Set `VITE_API_URL` in the workflow. `staticwebapp.config.json` already has the page fallback. One command per `run:` line. If Azure is not ready, keep working in mock mode and post `BLOCKED`.
- **205** (2 SP, A) Mobile-first design system: 360 px to desktop layouts, 44 px touch targets, bottom nav, PWA manifest
  - Where: `src/components` + `src/styles`. Done when: all screens pass the device checklist.
  - How: base components and the bottom nav exist. Add `public/manifest.webmanifest` and icons, widen the shell for desktop (it is a 448 px column today), and write the device checklist in `docs/`.
- **316** (1 SP, A) Live ticket status in chat (SSE): triaged, engineer assigned, in progress, done
  - Where: `src/features/customer-chat`. Done when: status changes appear within 3 s. Depends: 117 (M3, Tue 1 Dec).
  - How: stream `GET /chat/threads/{id}/stream` and read the `status` events. The browser's `EventSource` cannot send the `Authorization` header, so read the stream with `fetch` and a stream reader (task 571 makes this a shared hook).
- **402** (2 SP, A) Upload widget: camera, gallery, file, drag-drop, paste, client resize, progress, retry
  - Where: `src/features/images`. Done when: camera opens directly on Android Chrome and iOS Safari. Depends: 401 (M5, Sun 6 Dec).
  - How: `POST /uploads` creates the upload record (kind, content type, size, hash, consent). The contract has no route for the file bytes, so agree with M5 how bytes are sent. If a new route is needed, post `CONTRACT CHANGE`. Resize on the phone before sending.

**Day 3, Wed 2 Dec (Phase 2), 7 SP**
- **203** (3 SP, A) Engineer Copilot chat UI: ticket context chip, streaming, photo via upload widget, record, citation and action cards
  - Where: `src/features/engineer/copilot`. Done when: a restricted citation is never rendered for an uncertified user. Depends: 185 (M3, Tue 1 Dec).
  - How: `POST /copilot/sessions`, `POST /copilot/sessions/{id}/messages`, stream `/copilot/sessions/{id}/stream`. Render exactly the `citations` the API returns (the backend filters by role). Show `safety_verbatim` text as written.
- **528** (3 SP, A) UX wireframes: customer chat, engineer screen, lead dashboard, admin (360 px first)
  - Where: `docs/` (wireframes). Done when: reviewed by the team.
  - How: one file per role under `docs/wireframes/`. Post for review.
- **697** (1 SP, B) Runtime config consumed by the app: feature flags, languages, limits; no constants in the UI
  - Where: `src/app/providers/runtimeConfig.tsx`, `src/hooks/useRuntimeConfig.ts`. Done when: a flag change shows in the app without a build. Depends: 690 (M2, Wed 2 Dec).
  - How: the loader exists (Phase 0). Left to do: reload on window focus and on a timer using `limits['config.reload_seconds']`, so a changed flag shows within about 60 s. The router rebuilds when flags change.

**Day 4, Thu 3 Dec (Phase 2), 7 SP. Integration Day 1 at 15:00.**
- **214** (2 SP, A) Admin: users, certifications, customer contacts, cost threshold
  - Where: `src/features/admin`. Done when: the threshold change is admin-only. Depends: 114 (M3, Tue 1 Dec).
  - How: `GET/POST/PUT /admin/users`, `/admin/certifications`, `/admin/contacts`, and `PUT /admin/config/approval.cost_threshold`. A 422 `problem+json` carries bounds errors; show them next to the field.
- **315** (3 SP, A) Customer chat UI: OTP login, streaming chat, quick-reply chips, photo, summary card, ticket cards
  - Where: `src/features/customer-chat`. Done when: works on a phone browser end to end. Depends: 301 (M3, Sat 5 Dec).
  - How: the login screen with phone or email and code already exists. Build the chat: `POST /chat/threads`, `POST /chat/threads/{id}/messages`, stream, `GET /customer/tickets`. Use mock mode until 301.
- **571** (2 SP, A) Streaming hook (SSE) for chat, notifications and ticket status with reconnect and resume
  - Where: `src/api` + `src/hooks` (`useSSE`). Done when: chat keeps streaming after a dropped connection.
  - How: one fetch-based reader that parses `event:` and `data:` lines, sends the bearer token, reconnects with backoff and resumes from the last event `id`. Events: `token`, `message`, `citation`, `status`, `notification`, `ping`, `error`, `done`.

**Day 5, Fri 4 Dec (Phase 3), 7 SP**
- **211** (3 SP, A) Lead ticket board (priority, status, SLA risk filters) and Ticket 360 timeline view
  - Where: `src/features/lead`. Done when: the lead can open any ticket's full trace. Depends: 118 (M3, Sat 5 Dec).
  - How: `GET /lead/board` (columns come from the ticket states in the contract, never hard-coded), `GET /tickets` with `status`, `priority`, `sla_risk`, and `GET /tickets/{id}/timeline`.
- **660** (2 SP, B) PWA service worker: offline shell, prefetch assigned jobs and visit packs, offline banner
  - Where: `src/hooks/useOffline` + `src/lib` (offline). Done when: an open job loads with no network. After your own: 202.
  - How: a real service worker is separate from the mock worker (`public/mockServiceWorker.js`, mock mode only). Do not mix them. Keep the service worker file out of the cache (`staticwebapp.config.json` already does).
- **713** (2 SP, B) Storage resilience: request persistent storage, quota guard, compression, crash-safe writes, re-prefetch if the browser clears data
  - Where: `src/hooks/useOffline` + `src/lib` (offline). Done when: a draft survives a forced app kill. After your own: 660.

**Day 6, Sat 5 Dec (Phase 3), 7 SP. Integration Day 2.**
- **403** (1 SP, B) Device test pass: Android Chrome, iOS Safari, laptop Chrome and Edge. Login, chat, upload, Copilot, close-out
  - Where: `docs/` (device test notes) + frontend tests. Done when: checklist green on 3 devices. After your own: 205, 402.
- **582** (3 SP, B) Frontend tests: component tests and Playwright end to end for customer chat, engineer Finish job and lead cost approval
  - Where: `tests/`. Done when: three end-to-end flows pass against the dev backend. After your own: 204, 212.
  - How: `tests/e2e/smoke.spec.ts` shows the pattern. `SMOKE_PROXY_TARGET=<backend URL> npx playwright test` runs against the real backend; without it the tests run in mock mode. M5 needs this for 583.
- **661** (3 SP, B) Local drafts for the Finish wizard plus queued photo uploads and sends with background sync and retry
  - Where: `src/hooks/useOffline` + `src/lib` (offline). Done when: a draft survives a reload and the queue syncs when back online. After your own: 660, 204.

**Day 7, Sun 6 Dec (Phase 4), 7 SP. Freeze 12:00, rehearsal 14:00.** Only bug fixes after 12:00, with M1's approval.
- **215** (1 SP, B) Metric tiles read the latest eval-run JSON
  - Where: `src/features/lead`. Done when: numbers match the eval report. Depends: 221 (M5, Sun 6 Dec).
- **645** (3 SP, B) After-photo capture in the app only (no gallery) plus QR or serial scan that must match the ticket asset, plus capture details sent with the photo
  - Where: `src/features/engineer/finish`. Done when: gallery upload is not offered for the after photo; a wrong QR blocks submit. Depends: 641 (M5, Day 9). After your own: 402.
- **712** (3 SP, B) Sync engine: connectivity detection, exponential backoff with jitter, resumable chunked uploads, failure classification (retry or reject), automatic replay
  - Where: `src/hooks/useOffline` + `src/lib` (offline). Done when: the queue drains by itself after reconnect and permanent failures are classified. Depends: 711 (M2, Day 9). After your own: 661. Uses `POST /sync/batch`.

**After 6 Dec** (same order, same "where" as the guide)
- **Mon 7 Dec (7 SP):** 213 escalations inbox and audit log with Undo (`src/features/lead`, `GET /audit`, `POST /audit/{id}/undo`); 334 feedback in chat (`POST /tickets/{id}/feedback`); 363 customer phone and email linking and contact management (`src/features/admin`); 648 "fix did not work" form in the Finish wizard (`POST /jobs/{id}/fix-failed`).
- **Tue 8 Dec (7 SP):** 168 retrieval logs and KB admin page (`GET /kb/documents`, `/kb/retrieval-logs`); 382 bot analytics tiles; 572 recommendation card on ticket detail; 605 deploy frontend to Static Web Apps with environment config; 657 consent line and privacy notice in the upload flow.
- **Wed 9 Dec (7 SP):** 324 offers inbox and Kanban (`POST /engineer/offers/{id}/accept` and `/reject`, reject needs a reason); 647 customer proof screen before the OTP; 710 deterministic conflict rules for offline merge.
- **Thu 10 Dec (7 SP):** 342 admin panel with the customer session trace; 650 lead exception queue (`GET /lead/exceptions`) and read-only learning report (`GET /learning/report`); 682 offline tests.
- **Fri 11 Dec (4 SP):** 573 accessibility and performance pass (Lighthouse mobile score at least 90); 588 bug triage in your area; 683 proof tests.
- **Mon 14 Dec (2 SP):** 232 demo script (starts in the customer chat), three scenarios, two rehearsals, under 12 minutes.

### 5.6 Who to coordinate with
| With | For | How |
|---|---|---|
| M3 Fatema (`@fatemaparkar`) | you need 114, 117, 118, 185, 192, 301; ticket creation from a chat message | `HANDOVER` / `GOT IT` in the channel; voice call if blocked over 1 hour |
| M2 Gauri (`@toharegauri`) | you need 143, 144, 331, 361, 627, 646, 690, 711; the sign-off OTP flow | same |
| M5 Deepali (`@deepali-parkar`) | you need 101, 221, 401, 641; she needs your 582, 712, 713 | same |
| M1 Siddharaj (`@SiddharajShirke`) | contract changes, new packages, CORS, reviews of contract pull requests, blockers (answers within 2 hours) | channel |

### 5.7 When a task is Done (all must be true)
1. Its "done when" check passes.
2. You wrote or updated a test; tests pass locally and in CI.
3. A teammate approved the pull request and it is merged to `main`.
4. README or docs are updated if you changed how something is used.
5. You added your row to `CHANGELOG.md`.
6. You set the task Done in SSOT section 6.
7. You posted `HANDOVER` if anyone depends on it.

### 5.8 Contract and log rules you will meet
- **Contract change** (Part 6.4): its own pull request, labelled `contract`, a row in `CONTRACT_LOG.md`, approvals as in its table (C1: owner, M4, M1; C4: M3, M2, M4, M1). You approve every C1 and C4 change. A breaking change needs every consumer's approval.
- **Contract issues already known** (raise once as `CONTRACT CHANGE`): `x-roles` on `GET /me` lists only four roles; there is no route for upload bytes; the list of supported languages is TODO-M1.
- **Decisions** go in `DECISIONS.md` the same day, next free id (it was D-032 on 30 Nov; check the backend repo's `team/DECISIONS.md` so ids do not clash).
- **CHANGELOG.md:** one row per merged pull request, added at the end.

### 5.9 Daily routine
Stand-up 09:30 (`DONE`, `TODAY`, `BLOCKED`). Pull `main` 09:40 and 13:30. Merge window closes 18:00. End-of-day update 18:30. Raise a blocker within 30 minutes: `BLOCKED FSA-<n> by <who>. I need <what> by <time>.` Never wait idle: use mock mode or take the next task.

---

## 6. Where each log is used

| File | What goes in | When | Who writes |
|---|---|---|---|
| `DECISIONS.md` | A team decision: id, date, decision, why, who decided, who is affected | The day you decide | Whoever decides; M1 confirms |
| `CHANGELOG.md` | One row per merged pull request | When you merge | The author |
| `CONTRACT_LOG.md` | One row per contract change, with versions and approvals | In the contract pull request | The contract owner |
| `SSOT.md` | Task status (section 6), contract versions (section 7), Azure names (section 8), integration results (section 10), blockers (section 11) | End of day; integration days | Each person for their rows; M1 for the rest |
