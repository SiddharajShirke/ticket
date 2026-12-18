# Build plan: 4 phases

17 December 2026. How we build the 140 tasks listed in `PHASE_PLAN.md`. `B` = backend repo, `F` = frontend repo,
`I` = ingestion repo. `N` items are new tasks.

## Rules for every step
- **Explain first, build after acceptance.** Before each step: what will be built, what changes for the user, which
  parts of the code and database are touched, and how it will be checked. Nothing is built until it is accepted.
- After each step: what was built, what was tested, what was not. Each repository's `DECISION.md` is updated.
- Work in this folder. Commit locally at the end of each step. No push until the new repository is given. No zip.
  No AI attribution.
- The new repository takes all three code bases (backend, frontend, ingestion). Its layout and how the history is
  kept are explained and accepted before anything is connected or pushed.
- Change the contract (`B/contracts`) before the code that uses it, and log it in `team/CONTRACT_LOG.md`.
- Database changes are Alembic migrations, numbered from 0009. Each one is agreed before it is added.
- A new dependency needs approval. Decisions go in `team/DECISIONS.md`.
- A step is done when: new tests pass, `ruff` and the backend tests pass, `npm run check` passes if `F` changed, and
  the screen or API was tried against the real database.
- Anything not tested is reported as not tested.

## Requirements for every phase
| Requirement | What we do | Done when |
|---|---|---|
| Linux or Windows VM | Python programs only, no shell scripts or containers; no fixed paths; service setup for both | Install and start work on both |
| Managed or VM PostgreSQL | One code path chosen by settings; setup checks version, pgvector, logins and row security | The same install works against either |
| Dynamic and database-centric | Data, rules, limits, prompts and agent wiring come from the database or settings | Changing a value changes behaviour with no code change |
| Ingestion end to end | Upload or folder, parse, chunk, restrict, embed, publish, update, remove, status and retry | An uploaded document is cited by Copilot, only to those allowed |
| Frontend | Changed wherever a requirement needs it, against the real API | No sample data in any screen |

## Deployment work, spread over phases 1 to 3
| Phase | Add | Done when |
|---|---|---|
| 1 | One install program: check settings and database, migrate, build frontend, report what is missing | Runs on this laptop in production-like settings |
| 2 | Ingestion run by the server's worker or on a schedule; files in local disk or Azure Blob by setting | Works with both storage settings |
| 3 | Start on boot and restart (Windows service and Linux systemd), HTTPS guide, logs, backup and restore | Written and rehearsed as far as this laptop allows |

Linux, the Azure services and the VM itself cannot be tested on this laptop. They stay "not tested" until run there.

## Migrations expected
| No. | Phase | Adds |
|---|---|---|
| 0009 | 1A | Engineer role, level, years; certifications and who holds them |
| 0010 | 1A | Certificates each repair needs |
| 0011 | 1B | Certificate needed by a restricted document |
| 0012 | 1B | Before and after values needed to undo writes (only if `audit_log` cannot hold them) |
| 0013 | 1C | Consent records |
| later | 2B, 3 | Picture vectors (644), policy rules (694), photo proof fields (641), only if the tables lack them |

## Phase 1: demo and must-fix (28 tasks)

### 1A. Demo updates
| Step | Tasks | Build | Where | Done when |
|---|---|---|---|---|
| 1 (done 17 Dec) | N8 (data), N5 | Migration 0009, load the fields from the seed files | B | Every engineer has role and certificates in the database |
| 2 (done 17 Dec) | N5, 321, 322 | Offer by model certificate and root-cause certificates, shift hours, free time for the estimated hours; store `scheduled_at`; availability API; extend the roster past 20 Dec | B | An uncertified, off-shift or booked engineer is never offered the job |
| 3 (done 17 Dec) | N7 | Sample tickets in all states with matching work orders, offers, engineers and events | B seed | Fresh database shows the agreed mix; no engineer is double-booked |
| 4 (done 17 Dec) | N8, N9 | Profile API and page (view only); remove the Online/Offline badge and banner | B, F | Engineer sees own role and certificates from the database |
| 5 (done 18 Dec) | N6 | `GET /tool-gateway/context`, `POST /tool-gateway/execute`, dashboard with registry, permissions, execute, validation, approvals, audit, repeat-request demo; own-job check for engineers | B, F | Your 8-step demo runs, including the 403 for the engineer |

### 1B. Requirement gaps
| Step | Tasks | Build | Where | Done when |
|---|---|---|---|---|
| 6 (done 18 Dec) | N1 | Restricted documents filtered by certificate in search, answers, citations and section viewer | B, I | An uncertified engineer gets no restricted text or citation |
| 7 (done 18 Dec) | 181, 665, 666 | Stronger safety rules, verbatim high-voltage procedure, refusal raised to the lead, generated unsafe prompts | B, F | All unsafe seed prompts refused, harmless ones pass, lead is told |
| 8 (done 18 Dec) | 142, 143, 213, 118b | Every write logged with its reverse; undo endpoint with conflict check; Undo in the audit screen; correction notice | B, F | Each kind of write can be undone, and the undo is logged |
| 9 (done 18 Dec) | N2, 700 | A case that passes the checks waits for the lead; approve or reject in Approvals | B, F | Nothing reaches search without the lead's approval |
| 10 (done 18 Dec) | 175b, 725, 174 | Priority from cost and response time left; tools and deadline in the visit pack | B, F | A near-breach ticket gets a higher priority; pack shows tools and due time |

### 1C. Privacy and tests
| Step | Tasks | Build | Where | Done when |
|---|---|---|---|---|
| 11 (done 18 Dec) | 655, 657, 614 | Consent line and record before upload or location; short privacy note | B, F, docs | No upload is accepted without consent |
| 12 (done 18 Dec) | 656, 343 | Retention and erasure program; personal data removed from prompts and logs | B | Erasure removes photo, index entry and rows |
| 13 (done 18 Dec) | 684, 580, 351 | Privacy, access, assignment and sign-in tests | B | All pass |

## Phase 2: agents, mock service and data (38 tasks)
| Step | Tasks | Build | Where | Done when |
|---|---|---|---|---|
| 1 (dropped: names kept) | N3 | 4-5 fictional models; regenerate seed data and ticket labels | B | No real product names; counts still 120, 30, 300, 3, 60 |
| 2 (done 18 Dec, your documents) | 155 | 40-50 pages of fictional manuals, SOPs, bulletins (or load yours) | I | Loaded once, restricted ones marked |
| 3 (done 18 Dec) | 122, 303 | Mock service system REST API; customer's own-assets list | B | Agents and screens can use it; a customer sees only their own |
| 4 (done 18 Dec) | 182, 183, 184, 640 | Connect the fuller Copilot: photo reading, source check, answer verification | B, F | Photo accepted; unsupported answer says there is no source |
| 5 (done 18 Dec) | 630, 631, 632, 633, 634, 564 | Connect the fast path: match, staleness, shadow check, suggestion | B | A repeat fault shows the proven fix; a stale one does not |
| 6 (done 18 Dec) | 628, 629, 565, 572 | "Already tried" results and recurring-fault recommendation card | B, F | Second ticket shows the earlier fix |
| 7 (done 18 Dec) | 643, 644 | Connect image cases; visual similarity (fake now, Azure later) | B | Similar photo case is returned |
| 8 (done 18 Dec) | 171, 192, 172 | Graph checkpoints and resume; photo signals in Triage | B | A stopped run resumes |
| 9 (done 18 Dec) | 691, 698, 692, 693 | Values, catalogue, prompts and graph wiring read from configuration | B | Changing a value changes behaviour without code |
| 10 (done 18 Dec, see DECISION.md for what was left out) | 162, 166, 186, 144, 662, 673, 674, 391, 118, 123, 103 | Finish the remaining gaps in services, tool servers, timeline and checks. Each is checked first | B | Each task's own "done when" passes |

## Frontend redesign (one task, added 18 Dec; done 18 Dec)
Comes before Phase 3. It takes over task 205 (mobile layout) from Phase 3 step 4.

### Admin tools (agreed 18 Dec)
There is no admin role any more (D-111). Users, certificates and config values stay on the lead screen as today: three
roles, no backend change. This replaces the admin lines of the brief. Order: Phase 3 first, then this redesign.

### Scope rules
- Frontend only. A backend change only if a screen cannot work without it: first say what is missing, which file and the
  smallest change, and wait for a yes. Never for looks, convenience or cleanup. No change to contracts or role names
  without approval.
- No change to API calls or data flow. Screens show only what the API returns. No hard-coded or local-only data.
- Not a PWA: no service worker, offline mode, web manifest, install prompt or data caching.
- No new libraries: plain CSS, a little canvas and JavaScript. Short labels, no filler text.
- With reduced motion on, all animation is off.

### Roles
- Three screens: customer, engineer, lead. No separate admin dashboard.
- Admin tools are on the lead screen.
- The backend identifies the role at sign-in and the app redirects by role. A wrong role can never open another role's
  screen. That logic stays as it is.

### Steps (in order; tests run and changes reported after each; stop if tests fail)
| Step | Build | Done when |
|---|---|---|
| R1 | All colours in the one variables file, including the ~17 typed in screens; old green and white removed. Light: background #F7F5EF, cards #FFFFFF, border #E4E0D4, text #1B1B18, muted #6B6A62, accent #C2410C. Dark mode: inverted variables, header toggle remembered in the browser, wipe on switch. A soft pill colour for each of the 12 ticket states. Shared Card, Button, Pill, Toggle and Toast used everywhere; each card holds one number, status or action | New theme everywhere, both modes |
| R2 | Phone first (360 px), then laptop; no sideways scroll. Cards, small charts and pills instead of wide tables on phones. Lead board: columns by state with the engineer shown, one state per tab on phones. Filters for status, priority, engineer. Loading, empty and error state on every card. Touch targets 44 px. Cards lift on hover only, no drag. One avatar for the assigned engineer | All three dashboards work at 360 px |
| R3 | Public home page at "/", login moves to "/login" (existing page reused). Short headline, one line, Start and Login, both to /login. Signed-in users go to their dashboard; signed-out users cannot open one. Only two effects: a light canvas hero and light parallax; text decode on the title; magnetic Start button on laptop only. Canvas pauses when the tab is hidden; smooth on a mid-range phone | Home, login and redirects work |
| R4 | Number odometer (open jobs, cost, ratings); checkmark draw after accept, save, confirm, close; toasts from the API (newest on top, auto-hide, at most 3); swipe to Accept/Reject on the engineer's phone list with the buttons kept, Reject always asks "Are you sure?"; collapse when a declined or expired offer leaves the list (no invented delete); spotlight hover on laptop only; no text decode on dashboards. Photo carousel and before/after only where the API really sends photos; list the screens that do not | Animations work and switch off with reduced motion |
| R5 | Tests at 360 px and laptop width: home, login, redirect by role , three dashboards, light and dark. Reduced-motion test. Contrast 4.5:1 in both themes. No hard-coded colour or data. All frontend tests and the build | All pass |

**Done when:** home page, login and all three dashboards use the new theme and work at phone width, role redirect works
for every role, nothing is hard-coded, reduced motion turns animation off, all tests and the build pass, and no backend
file was changed except an approved change.

**Final report:** what changed, what was not touched, any approved backend change, and which screens have no photos from
the API.

## Phase 3: rules, learning, proof and screens (28 tasks)
English only for now. Multilingual support (tasks 669, 668: Hindi, Marathi, Hinglish) is a stretch goal for later.
Tasks 715 and 711 are dropped (they serve an offline app). Task 205 moved to the frontend redesign above.
| Step | Tasks | Build | Where | Done when |
|---|---|---|---|---|
| 1 (done 18 Dec) | 694, 626, 670, 627 | Policy rules and engine, cost guard, weekly report | B | A rule change is applied; spending stops at the limit |
| 2 (done 18 Dec) | 635, 623, 381, 566 | Duplicate threshold, repeat-fault detector, duplicate tickets, ingestion tests | B | Same case twice is stored once |
| 3 (done 18 Dec) | 641, 642, 646, 645 | Photo checks: quality, reuse, location, required after-photo, QR | B, F | Each bad photo case is flagged or blocked |
| 4 (done 18 Dec) | 650, 647, 302, 341, 730 | Exception queue, review screen, webhook gap, notices, separate entry per role | F, B | Screens work at 375 px |
| 5 (done 18 Dec) | 382, 342, 215 | Analytics tiles and session trace | B, F | Numbers come from the database |
| 6 (done 18 Dec) | 710 | Conflict rules: two people changing one job never overwrite notes or photos | B | Same input gives the same result |
| 7 (done 18 Dec, except 667: needs engineers) | 582, 583, 680, 681, 683, 678, 667 | End-to-end, fast-path and proof tests; dashboard check | B, F, I | All pass |

## Phase 4: evaluation, Azure and documents (41 tasks)
| Step | Tasks | Build | Needs from you |
|---|---|---|---|
| 1 | 157, 158b, 158c | Question, leakage, unsafe and persona test sets | - |
| 2 | 221, 222, 222b, 677, 696 | Evaluation runner and acceptance report | A real model for real scores |
| 3 | 101, 001, 106 | Azure resources, access, monitoring | Azure subscription and keys |
| 4 | 178, 107, 371, 606, 546 | Connect model, embeddings, safety and storage; bulk load | Azure keys, on the office laptop |
| 5 | 601, 604, 223, 605, 354 | Deploy agent, screens and mock service; smoke test; record URLs | Server and access |
| 6 | 224, N4 | Evaluation report, architecture diagram, decision record | - |
| 7 | 523, 522, 612, 676, 526, 155 notes, 610, 527, 530, 602, 611, 529, 603, 158, 528, 723, 233, 395 | Design notes, written from the built system | Review by the task owners |
| 8 | 232 | Demo script: one ticket end to end, restricted bulletin withheld, costly ticket held | Two rehearsals by your team |

### Phase 4 as mini phases (agreed 18 Dec; the full how-to is in `PHASE4_AZURE_GUIDE.md`)
Test on the office laptop first, with every real service except deployment. Stop at the first failure.

| Mini phase | Connects | Built today? | Needs from you |
|---|---|---|---|
| 4A | Nothing (fake AI): the baseline run and the demo script | yes | - |
| 4B | Small chat model (route 1: Azure deployment; route 2: local model) | route 1 adapter written, never run; **route 2 adapter not built** | Azure OpenAI/Foundry resource; **approval** for route 2 |
| 4C | Embeddings, then re-embed everything | adapter written, never run | embedding deployment (1536) |
| 4D | Azure AI Content Safety | adapter written, never run | Content Safety resource |
| 4E | Azure AI Vision service (reads photos, instead of a vision chat model) | **not built** (new `vision` port, fake + azure, no new library) | Vision resource; **approval** |
| 4F | Blob storage | adapter written, never run | Storage account |
| 4G | Azure PostgreSQL (optional) | scripts written, never run on Azure | server, pgvector |
| 4H | All together: demo script, smoke tests, evaluation | tests written | the 20 tickets and 20 questions (task 667) |
| 4I | Deployment | later (steps 5 to 8 above) | server and access |

## Completion track K1 to K12: knowledge, Copilot, chatbot and self-learning (proposed 18 Dec, explain first)
**Approved 18 Dec. The exact files, tests and checkpoints are in `FINAL_BUILD_PLAN.md`. Building starts when you write "start".**

Runs on this laptop before Phase 4 steps 2 to 5. Full reasoning in `INGESTION_BUILD_PLAN.md`; the explainer page is the Claude artifact *How FieldServe RAG works*. Order puts ingestion and the learning loop first, because the Copilot depends on how documents are cut and because the learning loop currently has three breaks (lessons never published, staleness never run, switch off by default).

| Step | Builds | Where | Done when (checked by) | Azure |
|---|---|---|---|---|
| K1 | **I-1** One pipeline: `fieldserve-ingest add <file>`; `.md`, `.txt`, `.html` read with Python's standard library; backend `ingest_run` job calls it; crude cutter removed for files (fault records and learned cases keep their own writers) | I, B | Same PDF by folder and by upload gives identical passage ids and text (test); ingestion and backend suites pass | No |
| K2 | **I-2, I-3, I-5** PDF upload on the lead screen with type, product, access, version and certificates; status from the run record (loaded, removed, empty sections, failed step and reason); Retry | B, F, I | Upload a PDF, see it searchable, Copilot cites it; a broken PDF shows its step; certified engineer finds a certificate-restricted document, uncertified does not (tests, browser test) | No |
| K3 | **I-4, S-3** Replace in one step; remove (lead only, audited, undoable); ingestion marks dependent learned cases stale | B, F, I | A removed document is never cited; a case on a replaced manual leaves tiers 1 and 2 (tests) | No |
| K4 | **I-6, I-7** Embedder name stored per run, mix refused unless forced, token estimate; `verify` command; retrieval check (5 questions, grows to 20) in the backend `eval` folder | I, B | Fake then Azure without force stops; a deliberately broken document is caught (tests) | No |
| K5 | **S-1, S-4** Learning switch on in install and checklist; probation days, demotion rate and minimum successes read from configuration; shown on the lead settings screen | B, F | One lucky success stays on probation; changing a value changes behaviour with no code change (tests) | No |
| K6 | **S-2** Lessons get the gates and a lead decision; approved lessons published as known pitfalls; shown in Copilot and Triage | B, F | Failed fix, approved lesson, next Copilot answer shows the pitfall; a rejected lesson never appears (tests, browser test) | No |
| K7 | **H-1, H-2, H-3** Fault-driven questions, fault suggestion the customer confirms, machine identification | B, F | Conversation tests: vague, several machines (tests) | No |
| K8 | **H-4, H-5, H-6** Status answers, chatbot guardrails and rules-only fallback, conversation tests | B, F | Model-down test still creates a ticket; hidden-instruction test refused (tests) | No |
| K9 | **C-1, C-2, C-3, C-4** One tier workflow with the tier stored on each message, one search, time budget per stage with facts-only fallback, embedder retries | B, F | Trace shows the tier; one embedding call per question; slow-model test still returns job facts (tests) | No |
| K10 | **C-5, C-6** Test harness (top-3 and top-8 hit rate, citations, no-source on out-of-scope, median and slowest time per tier) and guardrail tests | B, I | Report saved; every guardrail test passes with the fake model | No |
| K11 | **C-7** `reranker` adapter slot (fake, rules, model); rules step always on, model step optional with fallback | B | Harness shows top-3 hit rate with and without; kept only if it improves and time stays in budget | Model step needs it |
| K12 | **S-5, S-6, S-7, S-8** Circuit breaker, model suggestions that never decide, threshold suggestions, Learning page for the lead | B, F | Autonomy tests (poisoned lesson, contradicting lessons, safety-critical lesson, breaker trips); no code path lets a model change a status, publish or change a setting | Real model optional |
| A1 | **I-8** On the office laptop: embed all 2,404 passages once with the production embedding model, re-run `verify` and the harness, compare with the fake run | I, B | Real scores recorded | **Yes** |
| A2 | **I-9** Azure AI Vision adapter (only if you say yes) | B | Similar photo case found with real vectors | **Yes** |

### How each step runs (same rule as before)
1. I explain the step in plain words: what changes for the user, which files and tables are touched, how it is checked. **You say yes.**
2. Contract first (`B/contracts`, log `CC-028` on), then code, then the copy in `F`. Decisions go in `team/DECISIONS.md` (from D-159) and each repo's `DECISION.md`.
3. Tests: new tests, `ruff`, the backend suite (and ingestion suite, `npm run check` when `F` changes), and the screen tried against the real local database. Anything not tested is reported as not tested.
4. Local commit with no AI attribution. **Push only when you say "commit and push".**
5. I report what was built, what was tested, what was not, and stop. If a test fails I stop and report it instead of going on.
6. No new migration and no new library are expected. If a step needs one, I stop and ask first.

## Order and risk
1. 1A, then 1B, 1C, 2, 3, 4. Stop after each part, show results, then continue.
2. Phase 4 steps 3 to 5 cannot be done on this laptop.
3. Phase 1B changes behaviour that existing tests expect (automatic publishing, search access). Those tests are updated.
4. N3 changes the sample data that tests and the browser journey use. It is done first in Phase 2.
5. All four phases are unlikely to finish in one day. Phase 1 is the part that matters most.
