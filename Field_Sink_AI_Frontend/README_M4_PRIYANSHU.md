> Record of an earlier stage (before 17 Dec 2026). For the current setup see [README.md](README.md).

# FieldServe AI · M4 Frontend (Priyanshu)

Status date: 8 Dec 2026 (D-036: Finish job → in-app notification over SSE → customer reviews, rates and closes the ticket; 48-hour auto-close with the flag "customer response missing"; no email, no OTP; role-based sign-in). For wiring the frontend to the backend, read `README_BACKEND_INTEGRATION.md`. Scope: intern Use Case 2, Field-Service and Work-Order Agent. Owner of the whole web frontend (DECISIONS D-003).

Everything in this file was checked against the code in this repository and the C1 contract (`contracts/openapi/fieldserve.v1.yaml`, version 1.0.0). Test results quoted below were produced by running the commands, not estimated. Nothing has been verified against a real backend yet: all evidence is from mock mode.

---

## 1. Overview

FieldServe AI takes a fault from the customer's first chat message to a signed-off repair. The frontend is one React app with exactly three roles:

| Role | Home | What they do |
|---|---|---|
| Customer | `/customer` | Report a fault in chat (text and photos), follow the ticket, check the proof of work, get an in-app notification when the engineer finishes, review, rate and close the ticket (or tap "Fix didn't work") before the 48-hour deadline. |
| Field engineer | `/engineer` | See assigned jobs, open the visit pack, ask Copilot (cited answers), start the visit, finish the job (notes, AI visit log, review and confirm, after photo, request customer sign-off), report a failed fix, work offline. |
| Service lead | `/lead` | Overview, ticket board, Ticket 360, approvals, escalations and audit with undo, knowledge base, and every former Admin function: team and certifications, customer contacts, settings (cost threshold, feature switches, limits). |

There is no Admin login, Admin dashboard, Admin route, Admin role selector, Admin navigation or fourth role. See section 6 for how this is reconciled with the contract.

## 2. Goals

1. Every screen of the three roles is real and connected to the C1 API through the generated client, with honest loading, empty, error and "not available yet" states.
2. The frontend never decides business policy (approval, cost, priority, state transitions). It shows what the API returns and sends what the user decides.
3. Engineer close-out follows the agreed flow: notes, AI visit log, engineer review and explicit confirm, **Finish job**. **Review and close (D-036, 8 Dec 2026, no email, no OTP):** Finish job sends the customer an in-app notification (SSE, polling fallback); the customer reviews, rates and closes the ticket, or reports "Fix didn't work". With no response in 48 hours the backend closes the ticket with the flag "customer response missing". The **Service Lead** sees the customer's rating and review (Ticket 360, notifications, exceptions, audit) but does not close the job. The engineer never closes a work order.
4. Restricted knowledge is never shown to someone the API did not authorise. Nothing is fabricated: no invented diagnoses, SLA times, tools, metrics or counts.
5. Premium, desktop-first and responsive UI on the existing teal brand, usable at 360 px.

## 3. Technology stack

| Layer | Choice | Version (package.json) |
|---|---|---|
| UI | React | 19.3 |
| Language | TypeScript (strict) | 5.9 |
| Build and dev server | Vite | 8 |
| Routing | React Router (`createBrowserRouter`) | 7 |
| Styling | Design tokens and `fs-*` classes in `src/styles/index.css` on top of Tailwind v4 (D-028) | 4 |
| API client | openapi-typescript (generated `src/api/generated/schema.d.ts`) + openapi-fetch (`src/api/client.ts`) | D-027 |
| Mock backend | MSW, driven by the contract and `contracts/fixtures` (`src/mocks`) | 3 |
| Unit tests | Vitest + Testing Library | Vitest 5 |
| End-to-end | Playwright | per lock file |
| Runtime | Node 22 (`.nvmrc`, D-010) | 22 |

## 4. Architecture

```
Browser
 └─ React app (src/main.tsx → src/app/App.tsx)
     ├─ SessionProvider        access token in memory only; refresh through the httpOnly cookie; GET /me → role + permissions
     ├─ RuntimeConfigProvider  GET /config/runtime (flags, languages, limits), reloaded every config.reload_seconds (FSA-697)
     ├─ ToastProvider
     └─ Router (routes.registry.ts → RequireRole guard → Shell → lazy screen)
          Shell: sidebar (grouped nav from nav.registry.ts), top bar, notifications (GET + SSE), online/offline, bottom nav < 960 px
          Screens: src/features/<area>/…   →   src/api/client.ts (openapi-fetch, typed by C1)   →   FastAPI backend /api/v1
                                         →   src/api/sse.ts (fetch-based SSE with bearer token, resume, backoff)
                                         →   src/lib/offline/* (read-through cache, Finish drafts, outbox → POST /sync/batch)
Mock mode (VITE_MOCK_MODE=true): MSW intercepts /api/v1 in the browser and answers from contracts/fixtures + src/mocks/seed.ts.
```

Rules the code follows: the frontend calls only `/api/v1` (never Postgres, Azure AI Search, OpenAI or MCP). There is one client (`src/api/client.ts`); every write gets an `Idempotency-Key` automatically. Problems (RFC 7807) become `ApiProblem` errors through `unwrap()`.

## 5. Three-role model

Roles are data: they come from the route registry (`src/app/routes.registry.ts`), never from literals in foundation code (enforced by `tests/unit/drill-e.test.tsx`). The dev-login buttons, guards and navigation are all generated from the registry. The registry contains exactly `customer`, `engineer` and `lead` (asserted in `tests/unit/lead.test.tsx`).

## 6. Role and permission matrix

`x-roles` is the contract's list per operation. "UI" says where the screen lives.

| Capability | Operation(s) | C1 x-roles | Customer | Engineer | Service lead | UI |
|---|---|---|---|---|---|---|
| Sign in (email/phone + password; the account's role opens its workspace) | `login`, `getMe` | all | ✓ | ✓ | ✓ | `/` |
| Support chat, my tickets | `createChatThread`, `postChatMessage`, `streamChatThread`, `listCustomerTickets` | customer | ✓ | | | `/customer`, `/customer/tickets` |
| Ticket and timeline | `getTicket`, `getTicketTimeline` | customer, engineer, lead, admin | ✓ | ✓ | ✓ | all three |
| Customer reviews, rates and closes / Fix didn't work | `submitFeedback` (CC-006), `reportFixFailed`, `listNotifications` | customer (+engineer for fix-failed) | ✓ | fix-failed only | sees the review only | `/customer/tickets/:id` |
| Not satisfied / fix did not work | `reportFixFailed` | engineer, customer | ✓ | ✓ | | ticket status, job detail, Finish |
| Feedback | `postTicketFeedback` | customer | ✓ | | | ticket status |
| My jobs, visit pack, start | `listEngineerJobs`, `getVisitPack`, `startJob` | engineer | | ✓ | | `/engineer…` |
| Copilot | `createCopilotSession`, `postCopilotMessage`, `streamCopilot` | engineer | | ✓ | | `/engineer/jobs/:id/copilot` |
| Finish: notes, draft log, confirm, request sign-off | `postJobNotes`, `draftVisitLog`, `confirmVisitLog`, `requestSignoff` | engineer | | ✓ | | `/engineer/jobs/:id/finish` |
| KB section viewer | `getKbSection` | lead, engineer | | ✓ | ✓ | drawer |
| Board, exceptions, approvals, undo, learning, KB docs, retrieval logs | `getLeadBoard`, `listLeadExceptions`, `listApprovals`, `decideApproval`, `undoAudit`, `getLearningReport`, `listKbDocuments`, `listRetrievalLogs` | lead | | | ✓ | `/lead…` |
| Audit log | `listAudit` | lead, admin | | | ✓ | `/lead/escalations?tab=audit` |
| Users, certifications, contacts | `listUsers`, `createUser`, `updateUser`, `…Certification…`, `…Contact…` | **admin only** | | | ✓ in UI, **gated** | `/lead/team`, `/lead/contacts` |
| Config values (cost threshold, flags, limits) | `getConfigValue`, `putConfigValue` | **admin only** | | | ✓ in UI, **gated** | `/lead/settings` |

### The Admin mismatch and the proposed fix (CC-002)

Project decision: there is no Admin role; Service Lead performs every Admin function. C1 still lists `admin` as the only role for the `/admin/*` operations, and `GET /me` allows four roles. I did not change any backend or contract file.

What the frontend does today: the three admin screens live under Service Lead and check `GET /me → permissions` (operationIds). When the API has not granted them, the screen shows a clear "not enabled for your account yet" state that names the missing operations and CC-002 (`src/features/lead/shared/PermissionGate.tsx`). The UI never pretends a permission exists.

**CC-002 (smallest coordinated change, needs M1 for C1 and M3 for RBAC FSA-114):** add `lead` to `x-roles` of `listUsers`, `createUser`, `updateUser`, `listCertifications`, `createCertification`, `updateCertification`, `listContacts`, `createContact`, `updateContact`, `getConfigValue`, `putConfigValue`; have `GET /me` return those operationIds for leads. Optionally drop `admin` from the role list later. No frontend change is needed when it lands.

Mock mode simulates CC-002 by default so the screens can be demonstrated, with a visible "Mock mode: proposed lead permissions" banner. Set `VITE_MOCK_PROPOSED_LEAD_ADMIN=false` to see exactly what a lead sees against today's real API.

## 7. Engineer dashboard

| Screen | Path | Contents |
|---|---|---|
| My jobs | `/engineer` | Greeting, "waiting for sign-off" pill, 4 count tiles (assigned, in progress, awaiting customer review, next visit; all counted from API rows), Today / Upcoming / Done tabs with counts, search, job cards (priority, SLA clock from the visit pack, asset, visit time, estimate, fault code), stale-data notice, offline notice. |
| Job detail | `/engineer/jobs/:id` | Hero (status, priority, SLA, key facts), Likely fault (fault code only, with an honest note that diagnosis text is not in the visit pack yet), Safety first (SOP citations shown as written), Procedure with citation chips opening the exact section, Parts and stock, Tools, Seen before (FSA-572 unavailable state), sticky Next step card (Start visit with confirmation, Finish job, Fix didn't work, Ask Copilot), Customer and site (contract gap state), Activity timeline. |
| Copilot | `/engineer/jobs/:id/copilot` | Session scoped to the work order, streaming answer, numbered citation chips (S1, S2…), "No reliable source. Verify before acting" when there are no citations, official-safety badge, photo attach, prompt chips, Sources panel. |
| Finish job | `/engineer/jobs/:id/finish` | 4 steps: Work notes → Review visit log (editable summary, hours, root cause, parts; "I have reviewed…" checkbox required; Confirm) → After photo (camera only) and asset QR/serial field → **Finish job** (`POST /jobs/{id}/request-signoff`), which notifies the customer in the app. No code anywhere. Waiting screen polls every 15 s and explains the customer review and the 48-hour auto-close. Local draft restored after reload. |
| Fix didn't work | dialog | Reason required, actual fix optional → `POST /jobs/{id}/fix-failed`. |
| Job board | `/engineer/board` | Read-only Kanban (To do, In progress, Review, Done) and an Offers inbox unavailable state (no list endpoint). |

## 8. Customer dashboard

| Screen | Path | Contents |
|---|---|---|
| Support chat | `/customer` | Starter prompts, streaming replies with resume after a dropped connection (and a "reconnecting" notice), photo upload with consent, "Based on" sources, ticket card with live status from the stream, open tickets panel, "what happens next" guide. The conversation is kept in memory only. |
| My tickets | `/customer/tickets` | Open / Closed tabs with counts, search, progress bar per ticket, plain-language status, "a repair is waiting for your confirmation" banner. |
| Ticket status | `/customer/tickets/:id` | Six-step progress, status explanation, **Review and close your ticket** card: "Please respond by …" deadline with time left, proof (engineer, finish time, work done, parts used), rating 1–5 (required), review text, **Submit review and close ticket**, **Fix didn't work** (reason required). After closing: **Your review**; after an auto-close: "Closed automatically" notice. Activity timeline. Refreshes on each new notification for this ticket (SSE) and every 20 s. |

## 9. Service Lead dashboard

| Screen | Path | Contents |
|---|---|---|
| Overview | `/lead` | 4 tiles (open tickets, waiting for approval with overdue count, SLA at risk, exceptions), Needs your decision, **Waiting for customer review** (each opens Ticket 360; auto-closed tickets appear under Exceptions as "Customer response missing"), Exceptions, Pipeline by status, Recent changes, Quality metrics unavailable state (FSA-215). |
| Ticket board | `/lead/board` | Board lanes: New & triage, Waiting / blocked, Assigned, In progress, **In review** (awaiting sign-off, "Waiting for customer review" badge), **Done** (closed), optional Cancelled; or a sortable list. Filters: priority, status, SLA at risk, show cancelled, search. Not draggable: state changes come from the workflow. |
| Ticket 360 | `/lead/tickets/:id` | Facts, full timeline, related approvals, exceptions, customer feedback, and a read-only **Customer review** card (rating, review text, respond-by, time left, closed at; or "Closed automatically: customer response missing" with the flag; fix didn't work; review timeline). |
| Approvals | `/lead/approvals` | Waiting / Decided tabs, type filter, search, sortable table, review drawer, Approve (confirmation, optional note), Reject (reason required), 409 "someone else already decided" handling. |
| Escalations & audit | `/lead/escalations` | Exceptions table; Audit log with AI/people filter, before/after view, **Undo** (confirmation → `POST /audit/{id}/undo`, 409 shown). |
| Knowledge base | `/lead/knowledge` | Documents (type filter), Retrieval logs (zero-hit flag), Learning report, link to KB-entry approvals, honest "upload and re-index not available" note. |

## 10. Former Admin functions under Service Lead

| Former Admin function | Now | Path | API |
|---|---|---|---|
| Users and roles | Team & users → Users | `/lead/team` | `GET/POST /admin/users`, `PUT /admin/users/{id}` |
| Engineer certifications | Team & users → Certifications | `/lead/team` | `GET/POST /admin/certifications`, `PUT …/{id}` |
| Customer contacts and sign-off contact | Customer contacts | `/lead/contacts` | `GET/POST /admin/contacts`, `PUT …/{id}` |
| Approval cost threshold | Settings | `/lead/settings` | `GET/PUT /admin/config/approval.cost_threshold` (reason required) |
| Feature switches and limits | Settings | `/lead/settings` | `GET /config/runtime`, `PUT /admin/config/{key}` |
| KB administration | Knowledge base | `/lead/knowledge` | `/kb/*`, `/learning/report` (already lead in C1) |

The role picker in the user form offers only Customer, Field engineer and Service lead. An existing `admin` user from fixtures is shown as "admin (not an app role)".

## 11. End-to-end workflows

1. **Report**: customer chat → `POST /chat/threads` → `POST …/messages` (202) → stream → ticket card appears with live status.
2. **Triage and dispatch** (backend): ticket triaged, work order created, approval requested when above the threshold, engineer assigned. The lead sees approvals, exceptions and the board.
3. **Approve**: lead opens the approval, confirms Approve or Reject with reason → `POST /approvals/{id}/decide`.
4. **Visit**: engineer opens the job → Start visit (confirmation) → `POST /engineer/jobs/{id}/start` → Copilot for cited answers.
5. **Finish**: notes → `POST /jobs/{id}/notes` → `POST /jobs/{id}/draft-log` → engineer edits and ticks "reviewed" → `POST /jobs/{id}/confirm-log` → after photo (camera) → `POST /jobs/{id}/request-signoff` (409 without a confirmed log).
6. **Finish job → review and close**: `request-signoff` → backend writes `signoff_requested` {wo_id, review_due_at, …} and pushes a customer `review_request` notification over SSE → customer sees the proof and the deadline → `POST /tickets/{id}/feedback {rating, comment}` closes the ticket (CC-006), or "Fix didn't work" → `POST /jobs/{wo_id}/fix-failed {reason}`. No response by `review_due_at` → backend job writes `auto_closed` {flag: customer_response_missing} and closes it (CC-007). The Service Lead sees every step in Ticket 360, exceptions and the audit log.
7. **Feedback**: customer rates → `POST /tickets/{id}/feedback` → visible on Ticket 360.
8. **Audit and undo**: every change appears in the audit log; the lead can undo where the server allows it.

Covered by Playwright (mock mode, 360 px phone): role-based sign-in, steps 3–6 (engineer finishes the job, customer gets the notification and reviews, rates and closes, customer fix didn't work, lead sees the auto-close flag), plus the admin-route check (`tests/e2e/flows.spec.ts`).

## 12. State machine

The UI never invents a transition; it displays the status the API returns and offers only the action the API offers for that status.

| Source | States |
|---|---|
| Agreed flow (brief, planning v1.2 §4.3/§8.2) | ASSIGNED → IN_PROGRESS → IN_REVIEW → COMPLETED → CLOSED; REOPENED when the customer is not satisfied; IN_REVIEW needs a confirmed log; COMPLETED after the code or 48 h. |
| Repo C4 `contracts/states.yml` (DRAFT-M1) | new, triaged, awaiting_approval, approved, offered, assigned, scheduled, in_progress, awaiting_signoff, closed, escalated, cancelled. No IN_REVIEW, COMPLETED or REOPENED. |

`src/lib/status.ts` maps **both** vocabularies to a label, tone and display stage, so the UI works with either. Action rules: Start visit only for assigned/accepted/scheduled/open; Finish only for in_progress/reopened; sign-off waiting for awaiting_signoff/in_review. **Needs M1 decision**: align C4 with the agreed flow (add in_review or keep awaiting_signoff, add completed and reopened).

## 13. API integration map

Status: **Connected** = called through the generated client and tested in mock mode. **Gap** = the contract lacks something; the UI shows an honest state. **Gated** = needs CC-002.

| Frontend feature | Role | M4 task | Backend module / API | Status | Notes |
|---|---|---|---|---|---|
| Sign in (role-based) | all | 113, 363, 315 | `POST /auth/login`, `/auth/refresh`, `GET /me` | Connected | No role picker, no OTP step: the role in the token response decides the workspace. Demo accounts in mock mode only. |
| Dev login | all | — | `POST /auth/dev-login` | Connected | Shown only when `DEV` or `VITE_MOCK_MODE=true`. |
| Runtime config | all | 697 | `GET /config/runtime` | Connected | Reloaded every `config.reload_seconds`; `flags.offline_sync` gates offline queueing. |
| Notifications | all | 316 | `GET /notifications`, `GET /notifications/stream` | Connected | SSE with backoff; stops on 401/403/404. |
| Support chat | customer | 315, 571, 316 | `/chat/threads`, `/messages`, `/stream` | Connected | Gap: no `chips` or `summary_card` SSE events in C1 `SseEvent`; starters are UI-only text. |
| My tickets | customer | 315 | `GET /customer/tickets` | Connected | |
| Ticket status | customer | 315, 316 | `GET /tickets/{id}`, `/timeline` | Connected | Gap: no customer ticket stream; polls every 20 s. |
| Review and close | customer | 647, 331, 332, 334 | timeline, `GET /notifications` + `/notifications/stream`, `POST /tickets/{id}/feedback`, `/fix-failed` | Connected | Gaps: CC-006 (feedback closes a ticket waiting for review), CC-007 (48 h auto-close job, `review_due_at`, `auto_closed` event, registry key). `wo_id` from the `signoff_requested` event (CC-004). |
| Sign-off tracking | lead | 316, 342 | `GET /tickets/{id}/timeline`, `/audit`, `/lead/exceptions` | Connected | Read-only. |
| Not fixed | customer | 648 | `POST /jobs/{wo_id}/fix-failed` | Connected | Reason required. |
| Feedback | customer | 334 | `POST /tickets/{id}/feedback` | Connected | |
| Photo upload + consent | customer, engineer | 402, 657, 645 | `POST /uploads`, `GET /uploads/{id}` | Connected (record only) | Gap: `POST /uploads` creates a record; C1 has no byte-transfer or SAS endpoint, so image bytes are not sent. |
| My jobs | engineer | 202 | `GET /engineer/jobs`, `GET /tickets/{id}`, `GET …/visit-pack` | Connected | Gap: WorkOrder has no summary, priority or SLA; loaded from Ticket and VisitPack. No `GET /engineer/jobs/{id}`. |
| Visit pack | engineer | 202 | `GET /engineer/jobs/{id}/visit-pack` | Connected | Gap: no diagnosis text, confidence, similar cases, customer/site/contact. |
| Start visit | engineer | 202 | `POST /engineer/jobs/{id}/start` | Connected | |
| Copilot | engineer | 203 | `/copilot/sessions`, `/messages`, `/stream`; `GET /kb/sections/{chunk_id}` | Connected | Gap: record and action cards (FSA-187) not in C1. Restricted docs filtered by the API; viewer shows "not available" on 403/404. |
| Finish wizard | engineer | 204, 661 | `/jobs/{id}/notes`, `/draft-log`, `/confirm-log`, `/request-signoff` | Connected | Gap: no "customer unavailable" action (48 h runs server side). |
| Fix didn't work | engineer | 648 | `POST /jobs/{id}/fix-failed` | Connected | |
| Offline queue | engineer | 660, 661, 712, 710 | `POST /sync/batch` | Connected | Same `op_id` resent; applied/duplicate/superseded removed; rejected kept. |
| Offers inbox | engineer | 324 | `POST /engineer/offers/{id}/accept|reject` | Gap | No list-offers endpoint, so no inbox; unavailable state shown. |
| Overview | lead | 211, 215, 382 | `/lead/board`, `/approvals`, `/lead/exceptions`, `/tickets?sla_risk=true`, `/audit` | Connected | Gap: no metrics or bot-analytics endpoint (215, 382). |
| Ticket board | lead | 211 | `GET /lead/board`, `GET /tickets?sla_risk=true` | Connected | |
| Ticket 360 | lead | 211, 342 | `GET /tickets/{id}`, `/timeline`, `/approvals`, `/lead/exceptions` | Connected | Approvals have no ticket filter; filtered in the browser (display only). |
| Approvals | lead | 212 | `GET /approvals`, `POST /approvals/{id}/decide` | Connected | Gap: no cost breakdown on Approval. C1 has `note` optional; UI requires it for reject (planning FSA-324), mock enforces 422. |
| Escalations + undo | lead | 213, 650 | `GET /lead/exceptions`, `GET /audit`, `POST /audit/{id}/undo` | Connected | Gap: undo has no reason body. Exceptions have no category field; label read from the reason prefix (display only). |
| Knowledge base | lead | 168, 650 | `GET /kb/documents`, `/kb/retrieval-logs`, `/learning/report` | Connected | Gap: no upload or re-ingest endpoint; RetrievalLog has no chunk ids per answer. |
| Team & users | lead | 214, 342 | `/admin/users`, `/admin/certifications` | Gated (CC-002) | |
| Customer contacts | lead | 214, 363 | `/admin/contacts` | Gated (CC-002) | |
| Settings | lead | 214, 697 | `/admin/config/{key}` | Gated (CC-002) | Cost threshold default is `null` (TODO-M1) and shown as "Not set". |

## 14. Folder structure

```
src/
  api/          client.ts (openapi-fetch), generated/schema.d.ts, auth.ts, token.ts, unwrap.ts, sse.ts
  app/          App.tsx, router.tsx, registry.ts, routes.registry.ts, nav.registry.ts, RequireRole, layout/Shell.tsx,
                login/LoginScreen.tsx, providers/{session,runtimeConfig}.tsx
  components/   design-system primitives (Button, Card, Table, Tabs, Overlay: Modal/ConfirmDialog/Drawer, Toast, …)
  features/
    customer-chat/  CustomerHome (chat), MyTickets, TicketStatus, data.ts
    engineer/       EngineerHome, jobs/{JobsList,JobCard,JobDetail,FixFailedDialog}, copilot/, finish/, board/, data.ts, SlaBadge
    lead/           LeadHome, board/, ticket360/, approvals/, escalations/, knowledge/, admin/{TeamUsers,CustomerContacts,Settings}, shared/
    images/         UploadWidget (consent, camera-only mode, resize, sha256)
    knowledge/      SectionViewer (drawer)
    shared/         events.ts (timeline labels)
  hooks/        useApi, useNow, useOnline, useOutbox, useSSE, useRuntimeConfig
  lib/          format.ts, status.ts, offline/{storage,cache,drafts,outbox}.ts
  mocks/        MOCK MODE ONLY: browser.ts, server.ts, contract.ts, db.ts, handlers.ts, seed.ts, fixtures.ts, otp.ts, review.ts
  styles/       index.css (tokens + fs-* classes)
tests/unit      Vitest suites      tests/e2e   Playwright (smoke.spec.ts, flows.spec.ts)
```

## 15. Design system

- Tokens in `:root` (`src/styles/index.css`): brand teal `#0b827b` (`--brand`, `--brand-50/200/700`), navy sidebar, ink/muted text, semantic `--green/--amber/--red/--blue/--violet` with `-50` tints, radii, shadows, easing.
- Components: buttons (primary, secondary, ghost, subtle, danger, danger-outline; sm/lg; icon; busy), cards, badges and status pills, priority badges, chips, citation chips, pill and underline tabs, form fields, select, text area, sortable table, skeletons, empty and error states, notices, stat tiles, stepper, timeline, modal, confirm dialog, drawer, toasts, avatar, key-values, search.
- Buttons size to their content; only a few primary actions are full width (login, mobile next-step). Hover and visible focus rings on every control. Touch targets: 44 px on coarse pointers (`@media (pointer: coarse)`).
- Layout: desktop-first sidebar shell; under 960 px a top bar with menu drawer and a bottom nav of primary items; under 640 px filters stack and the breadcrumb shortens.

## 16. Authentication and route guards

- Sign-in: email + password → `POST /auth/login`; the role in the token response decides the workspace (no role picker). Session restored from the httpOnly refresh cookie.
- Session: access token in memory only (`src/api/token.ts`); session restore through the httpOnly refresh cookie; nothing in local or session storage (unit-tested). Logout clears the offline cache.
- Guards: `RequireRole` sends a visitor without a session to `/` and a user of another role to their own home. Permission-level checks use `GET /me → permissions` (`useCan`).
- Dev login appears only with `import.meta.env.DEV` or `VITE_MOCK_MODE=true`; production builds never show it.

## 17. SSE and real-time

`src/api/sse.ts` reads `text/event-stream` with `fetch` so the bearer token is sent. Events: token, message, citation, status, notification, ping, error, done (C1 `SseEvent`). `streamUntilDone` resumes with `Last-Event-ID` and exponential backoff with jitter (max retries configurable, `onRetry` callback for "reconnecting" UI). `useSSE` keeps a long-lived subscription for notifications and stops on 401/403/404.

## 18. Uploads

`UploadWidget`: consent checkbox before the first photo (stored on the device), camera, gallery, drag and drop, paste; client-side resize; SHA-256; `POST /uploads` with `consent: true`; progress, retry, remove. `cameraOnly` mode for the after photo (no gallery or file picker; `capture` attribute). Max size used only if the runtime config provides `images.max_upload_mb`. Contract gap: no byte-transfer endpoint yet (section 13).

## 19. Offline and sync

- Storage (`lib/offline/storage.ts`): `fsa:` prefix, crash-safe writes through a temp key, quota guard with eviction of cache entries, `navigator.storage.persist()` request.
- Read-through cache (`cache.ts`): jobs and visit packs; falls back to the last copy only when the network fails, and the UI shows a "saved copy from …" notice.
- Finish drafts (`drafts.ts`): saved on every change, restored after reload with a notice.
- Outbox (`outbox.ts`): queued writes with a stable `op_id`, replayed through `POST /sync/batch` on reconnect and every 20 s; network/5xx/408/429 retry with backoff, other 4xx or "rejected" kept as permanent failures for the user. Queueing follows `flags.offline_sync`; replay always runs if items are already queued.
- Bug fixed during this work: a flush with an empty queue could leave the "flush in progress" promise stuck, so later queued notes never synced. Fixed and covered by a regression test.
- Not done: service worker (offline app shell), queued photo uploads, chunked resumable uploads.

## 20. M4 task tracker

Status values: Not started · In progress · Blocked · Implemented (code + mock-mode tests) · Verified (against the real backend; none yet).

| Task | Feature | Role | Status | Files | API dependency | Acceptance (Done when) | Test evidence | Remaining work |
|---|---|---|---|---|---|---|---|---|
| 202 | My jobs + job detail with visit pack | Eng | Implemented | `features/engineer/jobs/*`, `data.ts` | jobs, visit-pack, tickets | Works at 375 px | `engineer-jobs.test.tsx` (10 pass); browser check 390 px | Verify on real backend |
| 204 | Finish wizard | Eng | Implemented | `features/engineer/finish/FinishWizard.tsx` | notes, draft-log, confirm-log, request-signoff | No IN_REVIEW without confirmed log (409) | `finish.test.tsx` (8 pass), e2e engineer flow | "Customer unavailable" action needs API |
| 212 | Approvals queue | Lead | Implemented | `features/lead/approvals/ApprovalsQueue.tsx` | approvals, decide | Costly-ticket path works | `lead.test.tsx`, e2e lead approve | Cost breakdown needs contract |
| 104 | Frontend CI/CD | — | In progress | `.github/workflows/ci.yml` | — | PR preview + SWA deploy | CI runs lint, typecheck, check:api, test, build, e2e | SWA deploy needs Azure (M5) |
| 205 | Design system, 360 px → desktop, 44 px, bottom nav, PWA manifest | all | In progress | `styles/index.css`, `components/*`, `Shell.tsx` | — | Device checklist | Screens checked at 1440 and 390 px | PWA manifest; device pass (403) |
| 316 | Live ticket status | Cust | In progress | `CustomerHome.tsx`, `TicketStatus.tsx`, `Shell.tsx` | chat stream `status`, notifications stream | Status within 3 s | Chat status card test | Customer ticket stream not in C1 (polls 20 s) |
| 402 | Upload widget | Cust/Eng | In progress | `features/images/UploadWidget.tsx` | `POST /uploads` | Camera opens on Android/iOS | Unit coverage via Finish tests | Byte upload endpoint; device test |
| 203 | Copilot UI | Eng | Implemented | `features/engineer/copilot/CopilotScreen.tsx`, `knowledge/SectionViewer.tsx` | copilot, kb/sections | Restricted citation never rendered | `engineer-copilot-offline.test.tsx` (403 → not available) | Record/action cards need FSA-187 in C1 |
| 528 | UX wireframes | all | Not started | — | — | Reviewed by team | — | Screens built directly; team review of built UI instead |
| 697 | Runtime config consumed | all | Implemented | `providers/runtimeConfig.tsx`, Settings | `/config/runtime` | Flag change without build | `config.test.tsx` | — |
| 214 | Admin: users, certs, contacts, threshold (now Service Lead) | Lead | Blocked (CC-002) | `features/lead/admin/*`, `shared/PermissionGate.tsx` | `/admin/*` | Threshold change restricted | `lead.test.tsx` (gate, reason, 422, roles) | Contract change CC-002 |
| 315 | Customer chat UI | Cust | Implemented | `features/customer-chat/*` | chat | Phone end to end | `customer.test.tsx`, e2e | Chips/summary card events need C1 |
| 571 | Streaming hook with resume | all | Implemented | `api/sse.ts`, `hooks/useSSE.ts` | SSE | Keeps streaming after drop | SSE parse/backoff tests | — |
| 211 | Lead board + Ticket 360 | Lead | Implemented | `lead/board`, `lead/ticket360` | board, tickets, timeline | Any ticket's full trace | Browser check; lead tests | — |
| 660 | PWA offline shell + prefetch | Eng | In progress | `lib/offline/cache.ts` | — | Open job loads with no network | Cache fallback in code | Service worker |
| 713 | Storage resilience | Eng | In progress | `lib/offline/storage.ts` | — | Draft survives app kill | Draft tests | Compression; re-prefetch after clear |
| 403 | Device test pass | all | Not started | — | — | 3 devices green | — | Needs devices |
| 582 | Frontend tests + 3 e2e flows | all | In progress | `tests/unit/*`, `tests/e2e/flows.spec.ts` | — | 3 flows pass on dev backend | 213 unit + 8 e2e pass (mock) | Run against dev backend |
| 661 | Finish drafts + queued sends | Eng | In progress | `drafts.ts`, `outbox.ts` | `/sync/batch` | Draft survives reload; queue syncs | Draft + outbox tests | Queued photo uploads |
| 215 | Metric tiles from eval JSON | Lead | Blocked | `LeadHome.tsx` (unavailable state) | none in C1 | Numbers match report | — | Metrics endpoint |
| 645 | After photo camera-only + QR match | Eng | In progress | `FinishWizard.tsx`, `UploadWidget.tsx` | uploads | No gallery; wrong QR blocks | Camera-only test | Asset QR/serial not in API |
| 712 | Sync engine | Eng | In progress | `outbox.ts`, `Shell.tsx` | `/sync/batch` | Drains after reconnect; failures classified | Applied, rejected, regression tests | Chunked uploads |
| 213 | Escalations + audit + Undo | Lead | Implemented | `lead/escalations/Escalations.tsx` | exceptions, audit, undo | Undo visible and audited | Undo + 409 tests | Undo reason needs API |
| 334 | Feedback | Cust | Implemented | `TicketStatus.tsx`, `Ticket360.tsx` | feedback | Stored with ticket | `customer.test.tsx` | Captured on ticket page, not inside chat |
| 363 | Email + password login (role-based); contacts | Cust/Lead | In progress | `LoginScreen.tsx`, `CustomerContacts.tsx` | auth/login, contacts | Role decides dashboard | `login.test.tsx` | Contacts gated by CC-002 |
| 648 | "Fix did not work" form | Eng/Cust | Implemented | `FixFailedDialog.tsx`, `TicketStatus.tsx` | fix-failed | Maps 1:1 to API | Customer test | — |
| 168 | Retrieval logs + KB admin | Lead | In progress | `lead/knowledge/KnowledgeAdmin.tsx` | kb docs, logs | Lead sees chunks used per answer | Browser check | Re-ingest + chunk ids need API |
| 382 | Bot analytics | Lead | Blocked | — | none in C1 | Tiles on dashboard | — | Endpoint |
| 572 | Recommendation card | Eng | Blocked | `JobDetail.tsx` (unavailable state) | none | Earlier fix shown | — | Visit pack field (FSA-565) |
| 605 | Deploy to SWA + smoke | — | Not started | `staticwebapp.config.json` | — | Screens load on deployed URL | — | Azure access |
| 657 | Consent before first photo | Cust/Eng | Implemented | `UploadWidget.tsx` | uploads (`consent`) | Consent before photo | Browser check | — |
| 324 | Offers inbox + Kanban | Eng | In progress | `engineer/board/JobBoard.tsx` | offers | Reject requires reason | — | List-offers endpoint |
| 647 | Proof of work before the review | Cust | Implemented | `TicketStatus.tsx` | timeline, signoff | Evidence before rating | `customer.test.tsx` | Photos need link in event |
| 710 | Deterministic conflict rules | Eng | In progress | `outbox.ts` | `/sync/batch` | Same input, same result | — | Server-side rules (M2) |
| 342 | Admin panel: users/roles, session trace | Lead | In progress | `TeamUsers.tsx`, `Ticket360.tsx` | admin users, timeline | One screen tells the story | — | CC-002; session-trace endpoint |
| 650 | Exception queue + learning report | Lead | Implemented | `Escalations.tsx`, `KnowledgeAdmin.tsx` | exceptions, learning | Only exceptions | Browser check | Location not in API |
| 682 | Offline tests | Eng | In progress | `engineer-copilot-offline.test.tsx` | — | 3 offline scenarios | Draft, sync, rejected, regression pass | Duplicate-send test |
| 573 | Accessibility + performance | all | Not started | — | — | Lighthouse ≥ 90 | — | Run Lighthouse |
| 588 | Bug triage | all | In progress | — | — | No open blocker | — | Continue |
| 683 | Proof tests | Eng | Blocked | — | backend proof checks | Cases flagged | — | Backend FSA-641/646 |
| 232 | Demo script | all | Not started | — | — | < 12 min | — | After integration |

## 21. Dependencies

| Need | From | Blocks |
|---|---|---|
| CC-002: `lead` on admin operations, `GET /me` permissions | M1 (C1), M3 (RBAC FSA-114) | 214, 342, 363 (contacts) |
| C4 states aligned with the agreed flow (in_review, completed, reopened) | M1 | Exact state labels |
| CC-004: work order id for the customer (on Ticket or a customer job endpoint) | M1, M3 | Less important now (customer no longer calls sign-off) |
| Upload byte transfer (SAS URL or multipart) | M5 (FSA-401) | 402, 645, 712 chunked uploads |
| List offers for an engineer | M3 (FSA-323) | 324 |
| Copilot record/action cards in `SseEvent` | M3 (FSA-187) | 203 cards |
| Chat chips and summary card events | M3 | 315 |
| Metrics and bot analytics endpoints | M5 (FSA-221), M2 | 215, 382 |
| Visit pack: diagnosis, similar cases, site/contact | M1/M3 | 202 detail, 572 |
| KB upload and re-ingest, retrieval chunk ids | M1 | 168 |
| Undo reason, approval cost breakdown, reject note required in C1 | M2 | 213, 212, 324 |
| Customer ticket stream | M3 | 316 |
| Azure Static Web Apps | M5 | 104, 605 |

## 22. Completed work

- Design system and all shared components; new shell (sidebar groups, top bar, notifications, bottom nav, mobile drawer, offline banner, sync badge).
- Premium login: left half a service-map visual with a work-order card; right half only Email, Password, Sign in; role-based redirect. Demo accounts (mock only) in §24a.
- Engineer: My jobs, job detail, Copilot, Finish wizard (no engineer OTP), fix-failed, job board, offline cache, drafts and outbox.
- Customer: chat with resume, my tickets, ticket status with proof, in-app review request (SSE + polling fallback), review, rate and close with a 48-hour deadline, auto-close flag, Fix didn't work.
- Service Lead: In review and Done lanes, Sign-off tickets on the overview, read-only sign-off tracking on Ticket 360, audit entries for every sign-off step.
- Service Lead: overview, board, Ticket 360, approvals, escalations and undo, knowledge base, team and certifications, contacts, settings, all behind honest permission checks.
- Mock-only demo seed (`src/mocks/seed.ts`) and richer mock handlers (409 rules, audit rows, events).
- Tests rewritten for the new UI and new suites for customer, lead, Copilot, SSE and offline.

## 23. Remaining work

Service worker and PWA manifest (660, 205); queued photo uploads and chunked uploads (661, 712; needs the upload endpoint); device pass and Lighthouse (403, 573); deploy (104, 605); everything marked Blocked in section 20 once the dependencies in section 21 land; run the e2e flows against the dev backend (582); demo script (232).

## 24. Testing

| Command | Result on 8 Dec 2026 (D-036 review and close, role-based sign-in) |
|---|---|
| `npm run lint` | Clean |
| `npm run typecheck` | Clean |
| `npm run check:api` | "OK: client matches contract (version 1.0.0)" |
| `npm test` | 12 files passed, 1 skipped; **217 tests passed, 5 skipped**, no unhandled errors (the skipped ones need a real backend: `real-backend.test.ts`). An earlier unhandled error in `login.test.tsx` (an aborted mock notification stream) is fixed. |
| `npm run check` (lint, typecheck, check:api, tests, build) | Passed end to end; main chunk about 375 kB (119 kB gzip), screens lazy-loaded |
| `npm run test:e2e` (with `PW_CHROMIUM_PATH=/opt/pw-browsers/chromium` in this sandbox) | **9 passed, 1 skipped**: engineer finishes the job, customer reviews, rates and closes from the notification, lead sees the auto-close flag, customer fix didn't work, role-based sign-in, approvals, admin-route check, smoke (the reload test needs a real backend) |

Suites: `components`, `config`, `hooks`, `drill-e` (registry and role isolation), `login`, `mocks` (every contract operation answered), `engineer-jobs`, `finish`, `engineer-copilot-offline`, `customer`, `lead`, `real-backend` (skipped without backend); e2e `smoke.spec.ts`, `flows.spec.ts`.

## 24a. Demo sign-in (mock mode)

| Role | Email | Password |
|---|---|---|
| Customer | `customer@fieldserve.demo` | `Customer@123` |
| Field engineer | `engineer@fieldserve.demo` | `Engineer@123` |
| Service lead | `lead@fieldserve.demo` | `Lead@123` |

Run `npm run dev:mock`, type one of these and press Sign in. The server's role for that account opens the customer, engineer or lead dashboard. The page itself shows only the form.

## 25. Local setup

```bash
nvm use            # Node 22
npm ci
cp .env.example .env   # set VITE_API_URL to the backend host
npm run dev            # http://localhost:5173
```

## 26. Mock mode setup

```bash
npm run dev:mock   # reads .env.mock (VITE_MOCK_MODE=true), no backend
```
Sign in with the demo accounts (§24a). Demo data: tickets t-101…t-109 (t-103 is waiting for the customer's review; t-104 was auto-closed with the flag "customer response missing"), approvals ap-101…ap-103, exceptions, audit rows. Set `VITE_MOCK_PROPOSED_LEAD_ADMIN=false` to see the real "not enabled yet" state for the former Admin screens. Set `VITE_MOCK_REVIEW_WINDOW_HOURS=0.01` to watch the auto-close happen in about 36 seconds.

## 27. Backend integration setup

Full step-by-step guide: **`README_BACKEND_INTEGRATION.md`**. Short version: point `VITE_API_URL` at the FastAPI host (no `/api/v1`; the client adds it) or use the Vite proxy: `VITE_DEV_PROXY_TARGET=http://localhost:8000 VITE_API_URL= npm run dev` (D-030). The backend needs CORS and a cross-site cookie setting for the refresh cookie when served from another origin. Real-backend checks: `SMOKE_API_URL=http://localhost:8000 npm run test:e2e` and `real-backend.test.ts`.

## 28. Environment variables

| Variable | Where | Meaning |
|---|---|---|
| `VITE_API_URL` | app | Backend host only. Empty in mock mode or with the dev proxy. |
| `VITE_MOCK_MODE` | app | `true` = MSW answers every endpoint; enables dev login. |
| `VITE_MOCK_PROPOSED_LEAD_ADMIN` | app (mock only) | Default on: simulate CC-002. `false` = today's real permissions. |
| `VITE_DEV_PROXY_TARGET` | dev server | Proxy `/api` to this backend (one origin). |
| `SMOKE_API_URL`, `SMOKE_PROXY_TARGET` | Playwright | Run the smoke test against a real backend. |
| `PW_CHROMIUM_PATH` | Playwright | Optional preinstalled Chromium instead of `npx playwright install`. |

No business values are environment variables: they come from `GET /config/runtime` (C5 registry).

## 29. Build and deployment

`npm run build` → `dist/` (static). `staticwebapp.config.json` is present for Azure Static Web Apps (SPA fallback). CI (`.github/workflows/ci.yml`) runs lint, typecheck, check:api, unit tests, build and the mock e2e on every push and PR. Deployment to SWA is not set up yet (needs Azure access, M5).

## 30. Risks

| Risk | Impact | Mitigation |
|---|---|---|
| CC-002 not agreed | Lead cannot use Team, Contacts, Settings on the real API | Gate shows a clear state; raise with M1 now |
| C4 state names differ from the agreed flow | Wrong labels or missing actions | Dual vocabulary in `lib/status.ts`; needs M1 decision |
| Upload bytes have no endpoint | Photos are records only | Flagged; UI is ready for a SAS/multipart step |
| Customer sign-off depends on an event payload for `wo_id` | Sign-off card missing if the backend omits it | Honest fallback notice; CC-004 |
| No service worker | App shell does not load offline after a reload | Data cache works when the app is open; SW is next |
| Planning v1.2 has a code-based sign-off | Confusion in reviews | User decision D-036 (8 Dec 2026): no email, no OTP; the customer reviews and closes in the app, 48 h auto-close with a flag |

## 31. Team instructions

1. Add a screen: one folder under `src/features/<area>/`, one line in `routes.registry.ts`, one line in `nav.registry.ts` if it needs a menu item. Do not name roles in foundation code.
2. Call the API only through `api` from `src/api/client.ts` and `unwrap()`. After a contract change run `npm run gen:api` and commit the generated file; CI fails on drift.
3. Never put a business rule in React. If the UI needs a number, it comes from the API or `GET /config/runtime`.
4. Use the components in `src/components` and the `fs-*` classes; keep buttons content-sized.
5. Mock data goes only in `src/mocks` (fixtures are read-only for M4); mark it mock-only.
6. Before a push: `npm run check` and `npm run test:e2e`. Do not mark a task Verified until it passed against the real backend.

---

## Appendix A. Gap analysis

| Feature | Expected behaviour | Existing implementation (before this work) | Gap | Task ID |
|---|---|---|---|---|
| Roles | Exactly Customer, Engineer, Service Lead | Registry had customer/engineer/lead; contract has admin ops | Admin functions had no home; contract admin-only | 214, CC-002 |
| Login | Premium email + password, role-based redirect | Basic form | Design; resend cooldown | 315, 363 |
| Design system | Premium, responsive, 44 px, states | Tailwind utility screens | Full system needed | 205 |
| Engineer jobs | Today/Upcoming/Done, SLA, priority | Simple list | Tabs, counts, cards, cache | 202 |
| Job detail | Visit pack with citations, safety, parts, tools | Basic | Citations, viewer, next step, honest gaps | 202, 203 |
| Copilot | Streaming, citations, restricted never shown | Missing | Whole screen | 203 |
| Finish | Notes → AI log → review/confirm → sign-off; no engineer OTP | Old wizard asked the engineer for the code | Rewritten | 204, 645, 661 |
| Customer | Chat, tickets, status, proof, code sign-off, fix didn't work, feedback | Empty screen | Whole area | 315, 316, 334, 647, 648 |
| Lead | Overview, board, 360, approvals, escalations, KB, admin | Approvals list only | Whole area | 211, 212, 213, 168, 214, 342, 650 |
| SSE | Resume and backoff | Missing | Built | 571 |
| Offline | Cache, drafts, outbox | Missing | Built (no SW yet) | 660, 661, 712, 713 |
| Tests | Unit + 3 e2e flows | 6 failing after redesign | Rewritten + new suites | 582, 682 |

## Appendix B. File map

| Screen / component | Role | Responsibility | Task ID | API dependency |
|---|---|---|---|---|
| `app/login/LoginScreen.tsx` | all | Email/phone + password sign-in, role-based redirect | 113, 315, 363 | auth/login, me |
| `mocks/demoAccounts.ts` | mock | One demo sign-in per role (mock only) | — | — |
| `app/layout/Shell.tsx` | all | Navigation, notifications, online state, sync badge | 205, 316, 712 | notifications |
| `app/providers/session.tsx` | all | In-memory session, permissions | 214 | auth, me |
| `app/providers/runtimeConfig.tsx` | all | Flags, limits, hot reload | 697 | config/runtime |
| `features/engineer/jobs/JobsList.tsx` | Eng | My jobs | 202 | engineer/jobs, tickets, visit-pack |
| `features/engineer/jobs/JobDetail.tsx` | Eng | Visit pack, next step | 202, 203, 572 | visit-pack, start |
| `features/engineer/jobs/FixFailedDialog.tsx` | Eng | Failed fix form | 648 | fix-failed |
| `features/engineer/copilot/CopilotScreen.tsx` | Eng | Copilot | 203 | copilot |
| `features/engineer/finish/FinishWizard.tsx` | Eng | Close-out | 204, 645, 661 | finish ops |
| `features/engineer/board/JobBoard.tsx` | Eng | Kanban, offers gap | 324 | engineer/jobs |
| `features/knowledge/SectionViewer.tsx` | Eng, Lead | Cited section | 203 | kb/sections |
| `features/images/UploadWidget.tsx` | Cust, Eng | Photos with consent | 402, 645, 657 | uploads |
| `features/customer-chat/CustomerHome.tsx` | Cust | Chat | 315, 571, 316 | chat |
| `features/customer-chat/MyTickets.tsx` | Cust | Ticket list | 315 | customer/tickets |
| `features/customer-chat/TicketStatus.tsx` | Cust | Status, proof, code sign-off, fix didn't work, feedback | 647, 334, 648 | tickets, notifications, signoff, fix-failed, feedback |
| `features/lead/ticket360/CustomerReview.tsx` | Lead | Read-only customer review / auto-close flag | 316, 342 | timeline |
| `features/shared/review.ts` | All | Review round from the timeline, time left | 331, 332 | timeline |
| `app/login/LoginIllustration.tsx` | all | Inline SVG illustration for the sign-in page | 315 | — |
| `features/lead/LeadHome.tsx` | Lead | Overview | 211, 215 | board, approvals, exceptions, audit |
| `features/lead/board/TicketBoard.tsx` | Lead | Board and list | 211 | lead/board, tickets |
| `features/lead/ticket360/Ticket360.tsx` | Lead | Full trace | 211, 342 | tickets, timeline |
| `features/lead/approvals/ApprovalsQueue.tsx` | Lead | Approvals | 212 | approvals |
| `features/lead/escalations/Escalations.tsx` | Lead | Exceptions, audit, undo | 213, 650 | exceptions, audit |
| `features/lead/knowledge/KnowledgeAdmin.tsx` | Lead | KB admin | 168, 650 | kb, learning |
| `features/lead/admin/TeamUsers.tsx` | Lead | Users, certifications | 214, 342 | admin users/certs (CC-002) |
| `features/lead/admin/CustomerContacts.tsx` | Lead | Contacts | 214, 363 | admin contacts (CC-002) |
| `features/lead/admin/Settings.tsx` | Lead | Threshold, flags, limits | 214, 697 | admin config (CC-002) |
| `features/lead/shared/PermissionGate.tsx` | Lead | Honest permission state | 214 | me |
| `api/sse.ts`, `hooks/useSSE.ts` | all | Streaming | 571 | SSE |
| `lib/offline/*` | Eng | Cache, drafts, outbox | 660, 661, 712, 713 | sync/batch |
| `lib/status.ts` | all | Display mapping for both state vocabularies | — | — |
| `mocks/*` | mock only | Contract-driven mock backend and demo seed | — | — |

## Appendix C. Implementation plan (as executed)

1. Discovery: repo, contracts, planning v1.2, Finalised architecture, task allocation, GUIDE_M4; gap analysis and conflicts (Appendix D).
2. Shared foundation: tokens and components, shell, login, SSE, offline store, status mapping.
3. Phase 1 Engineer, complete: screens, browser check, tests.
4. Phase 2 Customer, complete: screens, browser check, tests.
5. Phase 3 Service Lead including former Admin: screens, permission gate, browser check, tests.
6. Phase 4: full lint, typecheck, check:api, unit, build, e2e; this README.

## Appendix D. Document conflicts found

1. The brief names planning "v3.0"; the supplied planning PDF is v1.2. Its state list matches the brief, so v1.2 was used.
2. C4 `states.yml` (DRAFT-M1) differs from the agreed state flow (section 12). Needs M1.
3. Planning v1.2 (§3.9 Happy OTP, §14.2) says the engineer enters the OTP. The user's decision (customer enters it) is applied; the Finalised architecture and C1 `signoffJob` support it.
4. All `/admin/*` and `/admin/config/{key}` are admin-only in C1; `/audit` is lead and admin; `/me` allows four roles. Proposal CC-002 (section 6).
5. Task allocation assigns FSA-202/203/204 to M5; GUIDE_M4 and D-003 give the whole frontend to M4. GUIDE_M4 followed.
6. The reference artifact link could not be opened from this environment, and the upload contained only code, so the user's written description of the screens was used as the UI reference.
