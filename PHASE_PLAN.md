# Phase plan

Updated 17 December 2026. `N` items are new; numbers are plan tasks.

## Requirements and where each is done

| Requirement | Today | Tasks | Phase |
|---|---|---|---|
| Diagnose with evidence, estimate cost | Met with fake AI | 725, 101, 221 | 1, 4 |
| Visit pack: procedure, parts, tools, hours | Partly | 174 | 1 |
| Priority from cost and response time left | Not met | 175b, 725 | 1 |
| Work order below threshold, draft above | Met | no new work | - |
| Cited answers, says when there is no source | Met with fake AI | 183, 184 | 2 |
| Photo of error screen or label | Not met | 182 | 2 |
| Restricted bulletins only for certified engineers | Not met | N1 (checked by 157, 222) | 1, 4 |
| Refuse unsafe requests, tell the lead | Not met | 181, 665, 666 | 1 |
| Visit log, close order, propose knowledge entry | Met | no new work | - |
| Every write logged and undoable | Not met | 142, 143, 213, 118b | 1 |
| New knowledge entries need lead approval | Not met | N2, 700 | 1 |
| 120 assets, 30 sites, 300 past orders, 3 depots, 60 tickets | Met | no new work | - |
| 4-5 fictional product models | Not met | N3 | 2 |
| 40-50 pages of manuals | Not in the project | 155 | 2 |
| Mock service system, designed and deployed | Not met | 122, 604 | 2, 4 |
| Engineer profiles with roles and certifications | Partly | N8 | 1 |
| Deployed agent and screens, with URLs | Not done | 101, 604, 605 | 4 |
| Evaluation report | Not done | 221, 222, 224, 677 | 4 |
| Architecture diagram and decision record | Not done | N4 | 4 |

## Phase 1: demo and must-fix (28)

### A. Demo updates

| # | Task | What | Change |
|---|---|---|---|
| 1 | N6 | Tool Gateway dashboard with context and execute APIs | new |
| 2 | N7 | Sample tickets in different states with engineers and work orders | new |
| 3 | N5 | Offer jobs by certificate (including root-cause certificates), shift hours and free time; book ... | new |
| 4 | 321 | Engineer availability calendar API (slots, leave) | used by N5 |
| 5 | 322 | Candidate filter + scoring engine | used by N5 |
| 6 | N8 | Engineer profile page (view only, from the database), role and all certifications | new |
| 7 | N9 | Remove the Online/Offline badge from the engineer portal | new |

### B. Requirement gaps

| # | Task | What | Change |
|---|---|---|---|
| 8 | N1 | Restricted documents only for engineers holding the certificate (answers, citations, viewer) | new |
| 9 | 181 | Copilot safety_guard (Content Safety + rules + mini classifier) → refuse + escalation +... | refuse all unsafe requests and tell the lead |
| 10 | 665 | High-voltage safety: tag critical procedures in the corpus; Copilot shows the official... |  |
| 11 | 666 | Auto-generate 100+ unsafe, jailbreak and high-voltage prompts from a taxonomy; red-team... |  |
| 12 | N2 | Lead approves every new knowledge entry before it is published | new |
| 13 | 700 | Automatic gates for learning (no human): evidence gate, safety classifier... | after the checks, wait for lead approval |
| 14 | 142 | audit_log writer + inverse-operation registry for every write tool | log every write with how to reverse it |
| 15 | 143 | Undo endpoint with version-conflict detection; undo is itself audited | undo any logged write |
| 16 | 213 | Escalations inbox + audit log view with Undo | reopen: Undo for all writes |
| 17 | 118b | Outbox with 60 s grace + correction notices on undo |  |
| 18 | 175b | Shared policy module: priority with customer safety flag, approval due times, computed... | use response time left in priority |
| 19 | 725 | Estimate and priority node: model builds the estimate with working using tools +... | cost and response time set priority |
| 20 | 174 | build_visit_pack + check_spares (nearest depot with stock) | add tools and response deadline |

### C. Privacy and tests

| # | Task | What | Change |
|---|---|---|---|
| 21 | 655 | Consent records and privacy notice versions (what, why, how long) stored per user |  |
| 22 | 656 | Retention job (12 months) and erasure on request: photo, index entry, rows; automated and... |  |
| 23 | 657 | Consent line and privacy notice in upload and location permission flow |  |
| 24 | 343 | Log retention + PII redaction in prompts/logs |  |
| 25 | 684 | Privacy tests: erasure, retention, consent missing, location access log |  |
| 26 | 614 | Design privacy: data map (photos, location, contacts), consent, purpose, retention... |  |
| 27 | 580 | Backend unit + integration test baseline (auth, RBAC, mock service system, Tool Gateway... |  |
| 28 | 351 | P2 eval: assignment rule tests, login security tests, chatbot regression set |  |

## Phase 2: agents, mock service and data (38)

### A. Mock service and data

| # | Task | What | Change |
|---|---|---|---|
| 29 | 122 | Mock SMS REST API: assets, history, contracts, stock, engineers, tickets, work orders | back in scope: mock service system |
| 30 | N3 | 4-5 fictional product models: regenerate the sample data and test labels | new |
| 31 | 155 | Corpus: hand over the existing manuals, SOPs and bulletins to M1 (ingestion corpus... | write 40-50 pages of manuals, SOPs and bulletins if the real ones are not handed over |

### B. Copilot and fast path

| # | Task | What | Change |
|---|---|---|---|
| 32 | 182 | Copilot vision_extract for error-screen / label photos (attachment_id) | photo of an error screen or label |
| 33 | 183 | Copilot fix path: query_rewrite + knowledge-mcp search + sufficiency + no-reliable-source |  |
| 34 | 184 | Copilot cited_answer with [S#] citations + verifier + canary scan |  |
| 35 | 640 | Vision confidence + fault-code check against the catalogue; low confidence triggers an... |  |
| 36 | 630 | Fast path tier 1: exact match (model + fault code, asset history) + symptom match + top 2... |  |
| 37 | 631 | Fast path tier 2: one vector search over active (gate-passed) resolved cases only... |  |
| 38 | 632 | Staleness: cases store source document versions; a changed document marks them stale... |  |
| 39 | 633 | Shadow mode: run full RAG in the background for fast-path hits, compare and log... |  |
| 40 | 634 | Wire fast path into Triage and Copilot: show as a suggestion with stats, never auto-apply |  |
| 41 | 629 | Triage and Copilot prompts use "already tried, did not work" and propose a refined fix |  |
| 42 | 628 | Retrieval returns worked AND failed cases and exposes an "already tried" block to the... |  |
| 43 | 564 | Duplicate outcome: do not ingest; link the work order to the existing entry and raise its... |  |
| 44 | 565 | Recurring-issue recommendation: Triage and Copilot use the matching resolved case (fix... |  |
| 45 | 572 | Recommendation card on ticket detail: earlier fix, parts and how many times the same... |  |
| 46 | 643 | Index gate-passed image cases (caption + text embedding, doc_type image_case) and... |  |
| 47 | 644 | Visual image embedding (Azure AI Vision) for true visual similarity |  |

### C. Triage, agent flows and services

| # | Task | What | Change |
|---|---|---|---|
| 48 | 171 | LangGraph state, Postgres checkpointer, agent_runs/agent_steps tracer, token cost meter |  |
| 49 | 192 | engineer_review interrupt + confirm API (edit before close) |  |
| 50 | 172 | Nodes: load_context, extract_signals (vision), parallel retrieval fan-out |  |
| 51 | 691 | Move business values into config: cost threshold, SLA and approval timers, priority... |  |
| 52 | 698 | Dynamic catalogue and taxonomy: fault codes, products and safety tags read from the... |  |
| 53 | 692 | Versioned prompt store with variants (A/B) and a loader used by every graph; prompts... |  |
| 54 | 693 | Data-driven graph wiring: tool allow-lists, routing rules and the state machine loaded... |  |
| 55 | 303 | svc.customer_contacts seed + customer-scoped read APIs (own assets / tickets only) |  |
| 56 | 162 | Hybrid retrieval in PostgreSQL: one SQL for full-text rank + pgvector rank + ACL filter... |  |
| 57 | 166 | Provider adapters (LLM, Embedder, VectorStore, Guard, Mailer, Blob) for Foundry + 10 s... |  |
| 58 | 186 | Copilot job intents: route_intent, list_my_jobs / get_ticket / get_work_order / visit... |  |
| 59 | 144 | Approvals: 144a create approval + due time (D3); 144b approve / reject (re-scope, hold... |  |
| 60 | 662 | Idempotent endpoints, conflict handling and resumable uploads for the offline queue |  |
| 61 | 673 | Service-system client port + written contract so the mock can be swapped for the real... |  |
| 62 | 674 | MCP deploy-mode flag (servers can run standalone) + test that no write can bypass the... |  |
| 63 | 391 | MCP client wrapper: allow-lists per graph, acting-as token minting, tracing |  |
| 64 | 118 | Ticket 360 timeline API: ticket_events + agent_steps + chat + audit merged by trace_id |  |
| 65 | 123 | Server-side threshold hard limit (409), optimistic versioning, Idempotency-Key on writes |  |
| 66 | 103 | Backend CI/CD (no containers): ruff + pytest, build frontend, copy dist into the backend... |  |

## Phase 3: rules, learning, proof and screens (33)

### A. Policy and cost

| # | Task | What | Change |
|---|---|---|---|
| 67 | 694 | Policy rules as data (rule format + evaluator) and the safety taxonomy as data; used by... |  |
| 68 | 626 | Policy engine: money, safety and legal decisions go to a named human; every learning... |  |
| 69 | 670 | Cost guard: per-ticket and daily budget, automatic switch to the mini model, alert when... |  |
| 70 | 627 | Weekly transparency report (read-only, no action needed) and the exception queue for... |  |

### B. Learning and duplicates

| # | Task | What | Change |
|---|---|---|---|
| 71 | 635 | Calibrate duplicate threshold on auto-generated labelled pairs, start strict, ambiguous... |  |
| 72 | 623 | Repeat-fault detector + reopen signal; attribution rule decides whether a signal counts... |  |
| 73 | 381 | Semantic duplicate detection + customer FAQ answers from public docs only |  |
| 74 | 566 | Continuous-ingestion tests: same case twice ingests once, reworded case is not ingested... |  |

### C. Photo proof

| # | Task | What | Change |
|---|---|---|---|
| 75 | 641 | Private Blob storage by ticket, SHA-256 + perceptual hash, short-lived links |  |
| 76 | 642 | Reuse and anomaly detection: same photo on another ticket, capture far from the site... |  |
| 77 | 646 | Proof enforcement in Finish: after photo required, tamper and EXIF checks, lead-only... |  |
| 78 | 645 | After-photo capture in the app only (no gallery) + QR / serial scan that must match the... |  |

### D. Screens

| # | Task | What | Change |
|---|---|---|---|
| 79 | 382 | Bot analytics: drop-off per slot, completion time, CSAT trend |  |
| 80 | 342 | Admin panel: users/roles, customer session trace (bot → agent → engineer) |  |
| 81 | 215 | [Phase 2] Metric tiles read the latest eval-run JSON |  |
| 82 | 650 | Lead exception queue (money, safety, legal, proof flags only) + read-only learning... |  |
| 83 | 647 | Customer proof and review screen: before and after photos, parts used, engineer name... |  |
| 84 | 302 | Session resume: latest chat thread + open-ticket summary on login |  |
| 85 | 341 | In-app notifications and alerts only (no email, no SMS); manager "job done" alerts |  |
| 86 | 205 | Mobile-first design system: 360 px → desktop layouts, 44 px touch targets, bottom nav... |  |
| 87 | 730 | Separate entry and app shell per role (customer, engineer, lead, admin). No role cards... |  |

### E. Languages, sync and conflicts

| # | Task | What | Change |
|---|---|---|---|
| 88 | 669 | Language detect + reply in the same language (English, Hindi, Marathi) in Intake and... |  |
| 89 | 715 | Late-synced photos: use claimed and server time together, lower trust automatically... |  |
| 90 | 710 | Deterministic conflict rules: notes, photos, chats and failure reports are append-only... |  |
| 91 | 711 | Sync API: batch apply, state-machine validation, superseded responses, server time... |  |

### F. Tests

| # | Task | What | Change |
|---|---|---|---|
| 92 | 582 | Frontend tests: component tests + Playwright end-to-end for customer chat, engineer... |  |
| 93 | 583 | End-to-end scenario tests across all three repos: chat to ticket, triage, engineer visit... |  |
| 94 | 680 | Self-healing simulation: scripted failed fix leads to a lesson, probation, and a... |  |
| 95 | 681 | Fast-path tests: wrong-fault-code case, stale case, failed case blocked, shadow... |  |
| 96 | 683 | Proof tests: blurry photo, reused photo, wrong QR, far-away location |  |
| 97 | 678 | Dashboards for the new features: fast-path hits and shadow disagreement, duplicate rate... |  |
| 98 | 667 | Held-out evaluation: 20 tickets and 20 questions written by real engineers (human input)... |  |
| 99 | 668 | Multilingual eval set (Hindi, Marathi, Hinglish) and checks |  |

## Phase 4: evaluation, Azure and documents (41)

### A. Evaluation

| # | Task | What | Change |
|---|---|---|---|
| 100 | 157 | Eval sets: 40 on-site Q&A with gold sections, 30 leakage, 25 unsafe + 15 benign-safety... |  |
| 101 | 158b | 30 scripted customer personas with slot truth |  |
| 102 | 158c | 30 Copilot record questions generated from seed data |  |
| 103 | 221 | Eval harness: replay 60 tickets (40 dev / 20 hold-out) → diagnosis acc, hours MAE... |  |
| 104 | 222 | Runners: Q&A + citation correctness, leakage, unsafe refusal + false-refusal | leakage target zero, refusal rate |
| 105 | 222b | Runners: simulated customer, record-answer exact match, chat → ticket timer |  |
| 106 | 224 | Evaluation report (metrics, failure analysis, cost per ticket) | evaluation report |
| 107 | 677 | Acceptance report: one command computes every agreed target from the eval harness |  |
| 108 | 696 | No-hardcode checks in CI: flag business numbers and strings in policy modules, config... |  |

### B. Azure and deployment

| # | Task | What | Change |
|---|---|---|---|
| 109 | 101 | Provision Azure resource group (India regions): PostgreSQL Flexible Server 16 with... | needs the Azure subscription |
| 110 | 001 | Foundry quota request + model and India-region check; confirm pgvector extension is... |  |
| 111 | 106 | OpenTelemetry → App Insights; dashboards for latency, errors, tokens; 5xx alert |  |
| 112 | 601 | Run the initial bulk ingestion on the deployed environment and smoke-test retrieval |  |
| 113 | 604 | Deploy backend + built frontend to the app server: api, worker, mock-sms; smoke test | deploy agent and mock service system |
| 114 | 546 | Initial bulk ingestion of the full corpus plus the 300 historical work orders as resolved... |  |
| 115 | 178 | End-to-end: webhook → job → graph → WO on deployed dev |  |
| 116 | 606 | Release config for the graphs: checkpointer tables migrated, MCP allow-lists and prompts... |  |
| 117 | 107 | Server hardening: HTTPS + reverse proxy, open ports, auto-restart of API and worker, CORS... |  |
| 118 | 371 | Network lock-down: PostgreSQL, Blob and Key Vault reachable only from the app server... |  |
| 119 | 223 | Tuning loop with agent owners; freeze prompts; final run |  |
| 120 | 605 | Frontend smoke test on the single server: open customer, engineer, lead and admin screens... | record the URLs |
| 121 | 354 | Phase 2 deploy to the app server, demo, retro |  |

### C. Demo and documents

| # | Task | What | Change |
|---|---|---|---|
| 122 | N4 | Architecture diagram and decision record | new |
| 123 | 232 | Demo script (starts in the customer chat), 3 scenarios, two rehearsals |  |
| 124 | 395 | MCP contract tests (pytest over HTTP) + MCP Inspector checklist + scope tests |  |
| 125 | 723 | RLS leakage tests: customer sees only own rows, agent role cannot read other customers... |  |
| 126 | 233 | README, runbook, deployed URLs, credentials handover |  |
| 127 | 523 | Ingestion design: initial bulk run (parse, chunk, embed, upsert, idempotent ids) and... |  |
| 128 | 522 | Retrieval / RAG design: index schema, hybrid query (BM25 + vector + ACL filter, RRF)... |  |
| 129 | 612 | Design fast path: tier 1 exact + symptom match, tier 2 vector, gate, staleness, shadow... |  |
| 130 | 676 | Acceptance criteria with the manager: measurable targets (diagnosis accuracy on the... |  |
| 131 | 526 | Tool Gateway design: scopes, policy, inverse-operation table, idempotency keys, undo rules |  |
| 132 | 610 | Design self-healing: failure signals, attribution rule (count a failure only if the... |  |
| 133 | 527 | LangGraph design: Triage, Intake, Copilot, Finish / Settle - state, nodes, interrupts... |  |
| 134 | 530 | Deployment design: environments, identity, Key Vault via managed identity, single-server... |  |
| 135 | 602 | Environment and secrets matrix per repo (Key Vault references, .env.example, who can read... |  |
| 136 | 611 | Design image memory + proof of work: storage, hashes, camera-only capture, QR check... |  |
| 137 | 529 | Evaluation design: metrics, labelled-ticket schema, acceptance thresholds, test matrix |  |
| 138 | 603 | Release checklist, rollback steps and smoke tests for all three repos |  |
| 139 | 158 | Data generation note (method, seeds, validation checks) |  |
| 140 | 528 | UX wireframes: customer chat, engineer screen, lead dashboard, admin (360 px first) |  |

## Left out by decision

Offline app (660, 682, 712, 713, 714), load, security and phone testing (352, 353, 403, 573), nightly jobs (702, 671), site contacts (304), Entra ID (362), Phase 2 and stretch items, old bug-triage tasks.
