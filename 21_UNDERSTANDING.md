# 21_UNDERSTANDING: what FieldServe AI is and what has been built (state on 21 December 2026)

Read this to understand the whole application, from the customer's first message to the self-learning loop. It says what each
part does, **what is done by code and what by an AI model**, what has been tested, and what is still open.
How to run it is in `RUN_LOCALLY.md` and `OFFICE_SETUP_GUIDE.md`; how to connect Azure is in `AZURE_CONNECTIVITY.md`.

Contents: 1 What it is · 2 The people · 3 The journey, step by step · 4 Code or model? · 5 The three repositories ·
6 Backend modules · 7 The agents (graphs) · 8 Knowledge and retrieval · 9 Self-learning · 10 Settings and who may change them ·
11 Safety and privacy · 12 Frontend · 13 Azure services · 14 Tests · 15 What changed on 20 and 21 December ·
16 Honest status: tested, untested, open · 17 Where to look · 18 Words used

---

## 1. What it is

FieldServe AI helps a company that repairs equipment at customer sites (the demo data is X-ray baggage scanners and trace
detectors). One application serves three kinds of people, with one sign-in form:

```
Customer reports a problem ─► Intake chat ─► Ticket ─► Triage ─► Engineer offer ─► Visit pack + Copilot ─► Finish ─► Settle
                                                                                                              │
                         Self-learning: what worked and what failed feeds the next ticket ◄───────────────────┘
```

The aim: a ticket should reach the right engineer with a diagnosis, a cost estimate, the procedure, the parts and the past
cases already prepared, and every repair should make the next one easier.

---

## 2. The people

| Role | Sees | Can do |
|---|---|---|
| **Customer** | Own machines, own tickets, public manuals | Chat to report a fault or ask a question, add photos, track a ticket, rate it, reopen it ("fix didn't work") |
| **Engineer** | Own jobs and the knowledge their certificates allow | Accept or decline an offer, open the visit pack, ask the Copilot, start and finish a visit, record what was done |
| **Lead** (service lead) | Everything operational | Ticket board, escalations, approvals, team and users, customer contacts, knowledge documents, learning page, settings |
| **Developer** (not a role in the app) | Server settings | Model names, AI prices and budgets: set in the server environment, **refused to the lead** |

Sign-in: customers use email and phone; staff use email and the staff password. What opens is decided by the account's role
and the permissions the API contract lists for it.

---

## 3. The journey, step by step

1. **Intake (customer chat).** The customer writes. The assistant asks which machine (it knows the customer's own
   installed equipment) and what is wrong, suggests a fault it believes fits (the customer confirms), judges the priority, and
   creates the ticket. A customer who only **asks a question** ("explain belt tracking in simple words", "what is the status of
   my ticket?") gets a plain-words answer instead; a message that is really a fault report is passed to the ticket flow.
2. **Triage (background job).** For the new ticket the system:
   1. checks the text against safety and legal words (those go straight to the lead);
   2. looks the symptoms up in the knowledge base;
   3. **diagnoses** the fault: first by the fault code or the title words, then by the closest fault record, and only if those
      cannot decide, it asks the chat model to choose **one of this machine's known faults** (it may never invent one);
   4. **estimates** hours and cost (the model works it out with the calculator tool, Python checks it);
   5. routes it:
      - estimate under the approval threshold: a work order is created and an **engineer offer** is made;
      - at or over the threshold: a draft work order goes to **approval** by the lead;
      - cannot decide: it goes to the lead with the reason, and the closest known fault as a marked guess.
3. **Assignment.** Candidates are engineers with the right certificates, a free slot inside shift hours (default 09:00 to 18:00,
   +05:30) in the next 7 days. They are ranked by the `assignment.rank_order` setting: earliest day, **experience** (jobs of the
   same fault they closed before), fewest open jobs, shortest distance. Up to 3 offers are made, each valid for 30
   minutes. After three unanswered or expired offers, or for a critical ticket outside shift hours, the lead decides.
4. **Visit pack.** For the engineer: the machine, the customer's report, the fault, likely causes and fixes, the procedure from the
   manual, parts with stock, tools, past repairs of this fault, and lessons the lead approved. If no fault is known, the pack
   shows the manual sections that best match the ticket text.
5. **Copilot (engineer chat).** The engineer asks about the job. Order of answering: a proven fix for this model and fault
   (tier 1), a proven fix for a similar problem (tier 2), then the manuals with citations (tier 3). When the manuals do not
   settle it, the model answers like a colleague from the job facts and the conversation so far. Safety procedures are quoted
   word for word, never reworded. Each answer shows which tier it came from.
6. **Finish.** The engineer records the work; a log is drafted and checked; the work order is closed.
7. **Settle.** Parts, hours and cost are settled; the customer is notified in the app and can rate or reopen.
8. **Learning.** The outcome is stored as a case. Cases that keep working become proven fixes the Copilot offers first; failures
   become lessons the lead can approve as known pitfalls (section 9).

Every step is written to the ticket timeline, so the lead can see why something happened (for example `status.escalated`
with its reason).

---

## 4. Code or model?

| Task | Done by | Notes |
|---|---|---|
| Fault code or title matching | Code | First attempt in triage |
| Knowledge search, ranking | Code + embedding model | The embedding model turns text into numbers; it writes nothing |
| Choosing the fault when code cannot | **Chat model** | Only one of the machine's known fault ids is accepted |
| **Cost estimate** | **Chat model through the calculator tool** | Every sum, product and division is a tool call (`calculator-mcp`). Python then re-checks all numbers from the database facts and sends the model back to retry; after the retries the lead decides |
| Engineer assignment and ranking | Code | Certificates, roster, distance, workload, experience, from settings |
| Visit pack | Code | Reads the database; the search for manual sections uses the embedder |
| Customer chat: summary, severity | Chat model (with rules as a fallback) | If the model is down, the rules still create the ticket |
| Customer chat: plain-words answers | **Chat model** | Sees only the customer's own machines, tickets and public manuals; contact details are stripped from replies |
| Copilot answers | **Chat model** (tier 3) or stored proven fixes (tiers 1 and 2) | Cited answers are checked by a verifier; safety text is verbatim |
| Safety guard on every message | Azure Content Safety + our own rules | Both directions: question and answer |
| Photos | Azure AI Vision or the chat model | Reads fault codes and a description |
| Cheaper model after the budget is spent | Small model (`agents.mini_model`, deployment `fsai-slm`) | If it is not set, calls return no text and rules take over |

Without Azure, a **stand-in model** is used: it keeps the app running and the tests deterministic. It cannot hold a
conversation, so the Copilot and the customer assistant then quote the documents as before, and it follows the calculator
steps so estimates still work.

---

## 5. The three repositories

All are on branch `feature/knowledge-rag-learning`; the push copy for GitHub (`SiddharajShirke/ticket`) is one folder with all three.

| Folder | What it is |
|---|---|
| `1_backend_Field_Sink_AI_Backend` | The API, the agents, the database scripts, migrations, prompts, contracts, tests (Python 3.12, FastAPI, SQLAlchemy, LangGraph, PostgreSQL with pgvector) |
| `Field_Sink_AI_Frontend` | The web application (React, Vite, TypeScript, Playwright tests) |
| `2_ingestion_Feild_Sink_AI_Ingestion-pipeline` | Loads documents (PDF, md, txt, html) into the knowledge base: read, chunk, tag, embed, store |
| `corpus` (beside them) | The 24 PDFs and `knowledge_base_metadata.json` |

The API contract (`contracts/openapi/fieldserve.v1.yaml`) is the single source: the frontend types are generated from it and a
test checks the copies match. Changes to contracts are logged in `team/CONTRACT_LOG.md` (CC-001 to CC-039) and decisions in
`team/DECISIONS.md` (D-001 to D-176).

---

## 6. Backend modules (`app/modules`)

| Module | Job |
|---|---|
| `auth` | Sign-in, tokens, roles, users, the `/me` view with permissions; adds an engineer record when the lead creates an engineer |
| `core` | Configuration service and settings API, contacts, catalogue |
| `tickets` | Tickets, work orders, offers, assignment ranking, visit pack, estimates, approvals, the ticket timeline |
| `agents` | Customer chat, triage service, Copilot, finish/settle, actions, tracing; the graphs live in `agents/graphs` |
| `retrieval` | Search, rewriting, the proven-fix fast path (tiers 1 and 2), answer quality, retrieval checks |
| `learning` | Cases, gates, suggestions, calibration, image cases, privacy filter for stored cases, the lead's overview |
| `kb_admin` | The lead's document screens: upload, replace, remove and restore, status |
| `images` | Photo uploads and reading |
| `jobs` | The background job queue and handlers (triage, ingestion run, timers) |
| `mcp` | MCP tool servers: `knowledge` (search), `sms` (service system), `calculator` (arithmetic), `toolbox` |
| `tool_gateway` | The controlled way for an agent to change data |
| `mock_sms` | Our own stand-in for the customer's service system |
| `feedback`, `notifications`, `privacy`, `sync` | Ratings, in-app notices, data erasure and exports, offline sync (not finished) |

Database: PostgreSQL, 13 migrations. **Row-level security** is on: the database itself hides rows a role may not see (a customer
cannot read another customer's tickets even if the code were wrong). Five database logins with different rights: app, agent,
worker, ingest, migrator.

**Adapters** (`app/providers`): every outside service sits behind a port with a real and a fake version, chosen by settings
(`ADAPTERS__LLM`, `__EMBEDDER`, `__GUARD`, `__BLOBSTORE`, `__VISION`, `__VECTORSTORE`, `__RERANKER`, `__NOTIFIER`). Production
refuses fake ones. Real language models are wrapped so emails and phone numbers are removed before text leaves the system.

---

## 7. The agents (LangGraph graphs)

| Graph | Steps | Notes |
|---|---|---|
| `intake` | rules + model: understand, ask, suggest fault, create ticket | Rules fallback keeps working when the model is down |
| `assist` | one step: answer in plain words | **New (21 Dec).** Customer questions; own data only; replies `RAISE_TICKET` when the message is a fault report |
| `triage` | diagnose → estimate → check | **Changed (21 Dec).** The estimate step is model plus calculator tool plus Python check |
| `copilot` | compose → verify | **Changed (21 Dec).** Reads the conversation history; answers like a colleague when the manuals do not settle it |
| `copilot_cited` (fix path) | photo → search → enough? → cited answer → checks | Fails closed: no reliable source means no answer |
| `finish_settle` | draft log → settle | Closing the job |

Every run is traced (graph, steps, tokens, cost) and counted against the budget. Over the budget, calls move to the small model.

The **calculator MCP server** (`app/modules/mcp/servers/calculator`) offers `sum`, `multiply`, `divide`, `percent` and
`hours_to_sla`, with exact decimal arithmetic and optional rounding. Decision D-020 said the model must not do maths alone; it was
built but never connected until 21 December (D-176).

---

## 8. Knowledge and retrieval

- **Ingestion** reads each document, cuts it into chunks that follow its sections, tags it (type, product, access level,
  certificates), embeds the chunks (1,536 numbers each), and stores them in `kb.documents` and `kb.chunks` with pgvector.
  It skips unchanged files, records every run, and refuses to mix two embedding models unless forced.
- **Fault records** (115 faults for the demo machines, each with causes and fixes) are stored as chunks too, so symptoms can be
  matched to faults.
- **Search** = keyword and vector search, then a rules re-ranking step (an optional model step exists), always limited by what
  the caller's role and certificates may read. Restricted documents carry hidden marker tokens; an answer that contains one is
  blocked (canary check).
- **Document changes:** replacing or removing a document marks the learned cases that depended on it as stale.
- **Retrieval check:** a small question set measures top-3 and top-8 hit rate, citations and "no source" on out-of-scope questions.

---

## 9. Self-learning

1. When a job closes, the case (symptoms, fault, fix, parts, hours, result) is stored after personal data is removed.
2. A case has to pass **gates** before it is offered: probation days, a minimum number of confirmed successes, a maximum failure
   rate. All numbers come from settings and are visible to the lead.
3. Passing cases form the **fast path**: tier 1 (same model and fault code, with enough symptom overlap), tier 2 (same meaning by
   embedding). A **circuit breaker** switches the fast path off if followed fixes fail too often.
4. A fix that failed produces a **lesson**; the lead approves or rejects it. Approved lessons appear as "known pitfalls" in the
   Copilot and in Triage. Something already tried on this job is never proposed again.
5. Model suggestions (for example threshold ideas) are only suggestions: they never decide anything.
6. The lead's **Learning page** shows the funnel, cases, fast-path health, answers by tier and the suggestions.

Learning is switched on by the setting `flags.learning_enabled` (on in the install defaults).

---

## 10. Settings and who may change them

- `config/registry.yaml` defines every setting (type, limits, default, owner). The lead edits business settings on the Settings
  screen; every change is logged. Examples: approval threshold, offer expiry minutes, labour rate per hour, shift hours, ranking
  order, learning gates, estimate retries and calculator rounds, Copilot history length.
- **Developer-only settings** (`developer_only: true`) are read from the server environment and are **refused through the API**:
  `agents.mini_model`, `agents.triage_model`, the token prices and `budget.per_ticket` / `budget.per_day`. They live in the
  backend `.env` (names such as `AGENTS__MINI_MODEL`, `BUDGET__PER_DAY`).
- Demo defaults applied to any new database: approval threshold 100000, offer expiry 30 minutes, lockout 15 minutes, labour rate
  2200 per hour, learning on.

---

## 11. Safety and privacy

- **Two layers on every message:** our own rules (attacks, bypassing an interlock, live equipment, other customers' data,
  passwords) plus Azure Content Safety.
- **Safety procedures** are shown word for word with a "shown as written" label.
- **Contact details** (emails, phone numbers) are removed from text sent to the model and from model replies shown to the customer.
- **Row-level security** in the database; **role checks** on every API call; an engineer cannot open another engineer's job.
- **Hidden instructions** in documents or messages are ignored (a passage that tries to give orders is dropped).
- The assistant's prompts forbid revealing costs, rates, estimates, budgets, approvals, internal settings or other customers.
- **Secrets** are never in files: they are read from Key Vault into memory (`scripts/run_with_vault.py`, section 13 and
  `AZURE_CONNECTIVITY.md`).

---

## 12. Frontend

Three areas behind one sign-in, in `src/features`:

- **customer-chat:** the chat, photo upload, my tickets, rating and reopen.
- **engineer:** job board and offers, job screen with visit pack, **Copilot** (with citations, tier badge, proposed actions),
  finish flow, profile.
- **lead:** ticket board and ticket 360, escalations, approvals, analytics and reports, **knowledge** (documents, upload status,
  replace, remove), **learning** page, **admin** (team and users, customer contacts, settings).

`PermissionGate` shows a screen only when the API contract allows the role. `npm run dev:mock` shows every screen with made-up
data. Browser tests (Playwright) click through the admin screens and the customer-to-engineer journey.

---

## 13. Azure services

| Service | Used for | Port / setting | Tested against real Azure? |
|---|---|---|---|
| PostgreSQL Flexible Server (pgvector) | The database | `ADMIN_DATABASE_URL` | Yes (personal account) |
| Foundry / Azure OpenAI chat (`fsai-chat`, gpt-4.1-mini) | Triage, chat, Copilot | `ADAPTERS__LLM=azure` | Smoke test yes; **new triage estimate, assistant and Copilot changes not yet** |
| Embeddings (`fsai-embed`, text-embedding-3-small) | Search | `ADAPTERS__EMBEDDER=azure` | Yes |
| Content Safety | The guard | `ADAPTERS__GUARD=azure` | Yes |
| AI Vision | Reading photos | `ADAPTERS__VISION=azure` | Yes (smoke) |
| Small model (`fsai-slm`, Phi-4-mini) | After the budget is spent | `AGENTS__MINI_MODEL` | **No** |
| Blob Storage | Photos and uploaded documents | `ADAPTERS__BLOBSTORE=azure_entra` | **No** |
| Key Vault | Every secret | `scripts/run_with_vault.py` (laptop), `scripts/server.py` (VM) | Reader written and unit-tested; **not yet run against your vault** |

---

## 14. Tests

| Where | What | State on 21 Dec |
|---|---|---|
| Backend `tests/` | Unit, graph, contract, integration (real PostgreSQL), drills, seed, smoke (Azure, opt-in) | About 1,200 pass, 5 skipped, lint clean. Some integration files need a role created by `test_database.py`, so run them in the normal order, not alone as the first file |
| Frontend | Type check, unit tests, build; Playwright journeys | 281 unit tests and the build pass; admin journeys click-tested |
| Ingestion | Unit and pipeline tests | 165 passed earlier (20 Dec) |

Azure smoke tests: `$env:AZURE_SMOKE="1"` then `uv run python scripts/run_with_vault.py -- uv run pytest -q tests/smoke`.

---

## 15. What changed on 20 and 21 December

1. **Lead admin screens** (Settings, Team and users, Customer contacts) opened with "not enabled": fixed; `/me` now lists the
   permissions of the role; new engineers get an engineer record so certification works.
2. **Developer-only settings** for models, prices and budgets (refused to the lead). `.env` files created for backend and frontend.
3. **Triage found no fault** (your server log): the model only saw fault titles and could answer "none", so triage stopped with
   `needs_review`, the visit pack was empty and the engineer saw no past cases. Now the model sees each fault's possible causes,
   the closest known fault is kept as a marked guess, and a visit pack without a fault lists the best manual sections.
4. **Engineer allocation** also ranks by experience with the same fault; the offer records why the engineer was chosen.
5. **Customer assistant** answers questions in plain words from the customer's own data and the public manuals (new `assist` graph).
6. **Triage estimate by the model through the calculator tool**, checked by Python (D-176). The calculator got `divide` and rounding.
7. **Copilot** reads the conversation and answers like a colleague instead of one fixed sentence; the off-topic stop applies only to the stand-in.
8. **Key Vault launcher** `scripts/run_with_vault.py` and `.env.azure.example`, so no secret is in `.env`; this document and `AZURE_CONNECTIVITY.md`.

Commits (backend, local, not pushed): 30f53e7, 1aea875, 9ee527b, bdb671e, 66d5cb0 and the Key Vault launcher.

---

## 16. Honest status

**Works and was verified**
- The full local journey with the stand-in model and a local database, by code tests and by browser clicks.
- Against real Azure (personal account): database, embeddings, chat model smoke, content safety, vision smoke.
- Your server log showed the real chat model answering during triage; the "no fault found" cause was found and fixed.

**Built and unit-tested, never run against real Azure**
- The new triage estimate (model + calculator + check). Expect 3 to 6 more model calls per ticket; a weak model that cannot
  produce the call format sends the ticket to the lead with a reason.
- The customer assistant and the new Copilot voice.
- The Key Vault launcher (needs `az login` and permission on your vault).

**Not tested at all**
- Blob Storage on Azure; the Phi small model deployment; the Linux VM files and scripts.

**Open work**
- `app/__main__.py` lacks the `--setup-only` option that `scripts/server.py first-setup` calls (VM only).
- The small model keeps serving retrieval answers after the budget is spent.
- The application budget is not an Azure billing cap: keep an Azure budget alert and stop PostgreSQL when idle.
- Similarity thresholds (proven fix 0.9, duplicate 0.92) were set with the stand-in embedder; measure them with real embeddings.
- Other languages (English only for now), audit undo, learning report, offline sync are not built.
- The token prices in `.env` are from memory of the list prices; check them against the Azure price page.

**Rules that stay**
- Commits carry no assistant name; push only to the feature branch of the ticket repository, never to `main`.
- No secret in any file. Passwords and keys stay in Key Vault or your PowerShell window.

---

## 17. Where to look

| Question | File |
|---|---|
| How do I run it? | `RUN_LOCALLY.md`, `OFFICE_SETUP_GUIDE.md` |
| How do I connect Azure? | `AZURE_CONNECTIVITY.md` (this folder), `PHASE4_AZURE_GUIDE.md` |
| What was built in which step? | `PHASE_BUILD_PLAN.md` (K1 to K12), `team/DECISIONS.md`, `team/CONTRACT_LOG.md` |
| How does triage work? | `app/modules/agents/triage.py`, `app/modules/agents/graphs/triage/` |
| How are engineers chosen? | `app/modules/tickets/service.py` (`candidates_for`, `rank_engineers`) |
| How does the Copilot answer? | `app/modules/agents/copilot.py`, `graphs/copilot/` |
| What does the customer chat do? | `app/modules/agents/chat.py`, `faq.py`, `graphs/intake/`, `graphs/assist/` |
| Which settings exist? | `config/registry.yaml` |
| How do secrets reach the program? | `scripts/run_with_vault.py`, `scripts/server.py` |
| Which prompts does the model get? | `prompts/` (triage, copilot, assist) |

---

## 18. Words used

| Word | Meaning |
|---|---|
| Ticket | A customer's problem report |
| Work order | The job for an engineer, created from a ticket |
| Visit pack | What the engineer gets before the visit: procedure, parts, tools, past cases |
| Triage | Diagnose, estimate and route a new ticket |
| Escalation | A ticket handed to the lead, with a reason |
| Copilot | The engineer's chat assistant |
| Tier 1, 2, 3 | Proven fix (same fault), proven fix (similar), manuals |
| Adapter, port | A swappable connection to an outside service (real or fake) |
| Embedding | Text turned into numbers so that similar meaning can be found |
| RLS | Row-level security: the database hides rows a role may not see |
| MCP | Model Context Protocol: the controlled tools an agent may call (search, calculator) |
| Key Vault | Azure's safe for secrets |
| Stand-in model | The local fake language model used without Azure |
