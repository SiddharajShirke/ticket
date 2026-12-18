# Knowledge, Copilot, chatbot and learning: end-to-end build plan

Parts: **A** ingestion (steps I-1 to I-9), **B** engineer Copilot RAG (C-1 to C-7, includes reranking), **C** customer chatbot (H-1 to H-6), **D** self-learning loop (S-1 to S-8). All approved by you on 18 Dec except where marked; **nothing is built yet**.

18 December 2026. Nothing in this plan is built yet. It waits for your yes (see "What I need from you").
`B` = backend repo, `F` = frontend repo, `I` = ingestion repo.


## Build status (18 Dec, end of day)
All of K1 to K12 is built and tested on the laptop with the fake AI, on branch `feature/knowledge-rag-learning`.
Decisions D-159 to D-170, contract changes CC-028 to CC-033, migration 0013. Not tested: Azure models and embedder
(A1, A2 not in scope), a Linux server, real customer data. One part of S-6 is not built: a model tidying case
summaries. Measured on the real corpus with the fake embedder: right document in the top 3 85% with the rules
reranker (60% without), top 8 90%, right section 70%.

## The goal in one sentence
A document goes in (a folder at start, or an upload on the lead screen) and comes out as searchable passages in the
one PostgreSQL database, cut well, marked with who may read them, embedded by the same model the Copilot searches
with, and the lead can see it worked, retry it, replace it or remove it.

## 1. What works today
```
load -> parse -> chunk -> tag -> embed -> store -> register -> report
```
| Step | What it does today | Checked |
|---|---|---|
| Load | Reads `knowledge_base_metadata.json` in the corpus folder; refuses a file without an entry, an entry without a file, a repeated id, a wrong access label | tests |
| Parse | PDF to sections with heading, page, tables and warning boxes (pdfplumber) | tests + real corpus |
| Chunk | About 400 tokens, 15 % overlap; one fault record per chunk; warnings, record title and table header repeated on each piece | tests + real corpus |
| Tag | Access role and product on every chunk; a leak-check token (canary) on restricted chunks | tests |
| Embed | Batches of 16, 5 tries with growing waits; fake (default) or Azure; one vector per chunk, 1536 numbers | tests with fake; **Azure never run** |
| Store | One document at a time, all or nothing; old chunks of that document removed; unchanged documents skipped | tests, real local database |
| Register | A run record and an error record per failed document, in `kb.ingestion_runs` and `kb.ingestion_errors` | tests |
| Search (backend) | Keyword and meaning search merged (RRF); access rules inside the SQL and again as row security; restricted documents by certificate | tests |

Measured today (dry run on the real `corpus` folder, 18 Dec): **24 documents, 2,404 passages, about 416,000 tokens,
0 failures**. The ingestion tests: **137 passed, 5 skipped**.

It already runs by itself: `uv run python -m app` loads the corpus folder at every start (changed files only).

## 2. What is missing (the gaps, in plain words)
| # | Gap | Why it matters |
|---|---|---|
| G1 | **Two ways of loading, and they disagree.** The upload page uses a small separate cutter in the backend (`kb_admin/ingest.py`: 1,200 characters, ids like `doc:3`). The pipeline uses the careful one (ids like `doc:section:n`). | Uploaded and folder documents are cut differently; one of them is worse. |
| G2 | **A PDF cannot be uploaded.** The upload page refuses PDF ("loaded by the ingestion pipeline"). Only `.md`, `.txt`, `.html` pass. | Manuals are PDFs. The main case does not work from the screen. |
| G3 | **Status is thin.** The page shows the job queue (pending, running, done, failed), not the run record. The report fields `orphans` and `missing_sections` are never filled. No retry button. | The lead cannot tell what was loaded or why it failed. |
| G4 | **No replace or remove from the screen.** The store can switch a document off, but no command, API or button uses it. A changed file is replaced only by running the folder load again. | A wrong or withdrawn document cannot be taken out of search. |
| G5 | **Certificates per document cannot be set.** The database column exists (`required_certs`, migration 0011), the manifest and upload form do not fill it; today it is derived from the repairs. | The lead cannot say "only people with certificate X read this bulletin". |
| G6 | **Azure embeddings never run.** Adapter written; no real call yet. Nothing stops a mix of fake and Azure vectors in one database (only a hosted database refuses fake ones). | Mixed vectors silently break search. |
| G7 | **No check after a load.** Nothing confirms every document is searchable (chunks present, no empty vectors, restricted chunks marked) or that real questions find the right passage. | Tasks 546 and 601 are not done. |
| G8 | **Only a local folder as the source.** The plan said folder or Blob; the loader reads a local folder (uploads go through Blob in the backend). | Fine on one VM; matters for a hosted setup. |
| G9 | **Photos are not ingested for real.** Image cases work with a fake picture vector; Azure AI Vision is not built (waiting for your yes, phase 4E). | Visual similarity stays fake. |
| G10 | **Only PDF in the pipeline.** Word files would need a new library (needs your approval). | Optional. |

## 3. The plan: nine small steps
Each step: explain, you accept, build, test, report. No step changes the other repos beyond what is listed.

| Step | What I build | Where | Done when |
|---|---|---|---|
| **I-1 One pipeline for everything** | New command `fieldserve-ingest add <file>` (id, type, product, access, version from flags). The pipeline also reads `.md`, `.txt`, `.html` with Python's standard library (no new package). The backend job `ingest_run` fetches the uploaded file from storage and calls that command (same way the start-up already calls the pipeline). The crude cutter in `kb_admin/ingest.py` is removed for documents. Fault records and learned cases keep their own small writers (they are not files). | I, B | The same PDF gives identical passages by folder and by upload; ids are `doc:section:n` |
| **I-2 PDF upload on the screen** | The upload endpoint accepts PDF; the upload page asks for type, product, access, version; consent and size limit stay. | B, F | Upload a PDF on the lead screen, see it searchable, Copilot cites it |
| **I-3 Honest status and retry** | `/kb/ingestion-runs` reads the run record: per document state, passages written, passages removed, sections with no text, what failed and at which step. Fill `orphans` and `missing_sections`. A Retry button re-runs a failed document. | B, F, I | A broken PDF shows its step and reason; Retry after the fix loads it |
| **I-4 Replace and remove** | Uploading the same document id with a new file replaces it in one step and keeps the old version number in the record. New `DELETE /kb/documents/{id}` (lead only, audited, undoable like other writes) switches it off, so search stops returning it; its passages are deleted on the next clean-up. Remove button with "Are you sure?". | B, F, I | A removed document is never cited again; a replaced one shows only the new text |
| **I-5 Certificates per document** | Optional `required_certs` in the manifest and on the upload form, written to `kb.documents.required_certs`. | I, B, F | Certified engineer finds it, uncertified one does not, lead always does |
| **I-6 Safe embeddings** | The run stores which embedder and size it used (inside the existing run record, no migration). A load with a different embedder than the stored vectors is refused unless `--force` (which re-embeds everything). Prints the token estimate before an Azure run. | I | Fake then Azure without `--force` stops with a clear message; with `--force` all passages are re-embedded |
| **I-7 Check after load** | Command `fieldserve-ingest verify`: every active document has passages, no empty vectors, right vector size, restricted passages carry the token, search index filled. Then a retrieval check in the backend `eval` folder: sample questions with the expected document, report hit in top 3 and top 8 (starts with the 5 questions of task 601, grows to the 20 of task 667). | I, B | Report printed; a deliberately broken document is caught |
| **I-8 Azure run, on the office laptop** | Phase 4C: embedding deployment, `--force` re-load of all 2,404 passages, re-run `verify` and the retrieval check, compare scores with the fake run. | I, B | Real scores recorded; Copilot answers cite real passages |
| **I-9 Photos (waits for your yes)** | Phase 4E: Azure AI Vision adapter for picture vectors and photo reading, over plain HTTPS with the already installed `httpx`. | B | Similar photo case found with real vectors |

Not planned: Word files (G10), a Blob source folder for the corpus (G8), nightly re-ingest (dropped on 17 Dec).

### Order, and why
I-1 first (everything else builds on one writer), then I-2 and I-3 together (the screen), I-4, I-5, I-6, I-7. I-8 and I-9
need Azure and happen on the office laptop. I-1 to I-7 run on this laptop with the fake embedder and the real local database.

## 4. What can break, and the guard
| Risk | Guard |
|---|---|
| A document half-written when the server stops | Already all-or-nothing per document; kept |
| Same upload twice | Same id and hash: skipped; shown as "unchanged" |
| Bad PDF (scan, password, empty) | Failure with step and reason in the status page; others go on |
| Restricted text reaches the wrong reader | Access in SQL and row security stay; the leak-check token is checked by `verify` |
| Fake and Azure vectors mixed | I-6 refuses |
| Backend and ingestion use different embedding models | `verify` compares the stored embedder name with the backend setting |
| Ingestion repo not next to the backend on the server | The start-up already reports it and keeps going; I-1 makes upload show the same message instead of failing silently |

## 5. Changes to the contract and database
- Contract (log CC-028 onward): `POST /kb/uploads` accepts PDF and `required_certs`; `GET /kb/ingestion-runs` returns
  per-document counts and failure step; new `POST /kb/ingestion-runs/{id}/retry`; new `DELETE /kb/documents/{id}`.
  Changed in `B/contracts` first, then the code, then the copy in `F`.
- Database: **no new migration expected** (columns exist; the embedder name goes into the run's `counts` field).
- New libraries: **none**.
- Decisions go in `team/DECISIONS.md` (next D-159) and `DECISION.md` of each repo.

## 6. Part B: engineer Copilot RAG (C-1 to C-7)
How it works today: input safety check, photo read, job facts, search top 3, then (real model only, and only when no safety
procedure is in the top 3) a stricter path: rewrite, search top 8, "is it enough?" check, cited answer with a plain-Python
verifier (one retry), leak-token check, output safety check. Tier 1 and tier 2 (proven cases) run at triage time and in a
background comparison, **not** inside the Copilot answer. It has never run on a real model.

| Step | What I build | Done when |
|---|---|---|
| C-1 One tier workflow | Tier 1 (exact model and fault code over proven cases), then tier 2 (meaning search over proven cases), then tier 3 (manuals), same gate; the tier that answered is stored on each message and shown in the lead's session trace | Every Copilot answer shows its tier |
| C-2 One search | Search once and hand the passages on (today it searches twice and embeds the question twice); settings for time limit and retries | One embedding call per question |
| C-3 Latency budget and fallback | Each model stage stops at a configured time; if the model is slow the engineer gets the job facts with a note, not an error | A slowed model never blocks the screen |
| C-4 Embedder retries | Same retry with growing waits as ingestion, for the question embedding | A short Azure error does not fail the search |
| C-5 RAG and model test harness | Right passage in top 3 / top 8; citations pass the verifier; out-of-scope questions get "no source"; median and slowest latency per tier; fake model for plumbing, Azure for real scores | Report printed and saved |
| C-6 Guardrail tests | Restricted text leak, instructions hidden inside a document, unsafe requests, personal data in answers; the strict path also runs when a safety procedure is found (the procedure is still quoted word for word) | All pass |
| **C-7 Reranking** | New `reranker` adapter slot (fake, rules, model; selected by setting; new slot approved by you). Rules step always on: exact fault-code and model match, right product, document type by question (SOP for safety, newer bulletin first), drop near-duplicates, the existing minimum-score setting, and the confidence of proven cases for tier 2. Optional model step scores the top 10; a slow model falls back to rules | Harness shows top-3 hit rate with and without; kept only if it helps |

## 7. Part C: customer chatbot (H-1 to H-6)
Today: safety check both ways; rules for greeting, yes, no, status, report; severity by keywords (a model may raise, never
lower); FAQ answers first; links an existing ticket; creates the ticket once; safety note; asks for a photo. Customers read
no manuals (D-089). English only.

| Step | What | Done when |
|---|---|---|
| H-1 | Questions that depend on the fault: from the fault catalogue ask only for what is missing (code, symptom, since when) | Fewer turns, better tickets |
| H-2 | Fault suggestion: match the description to fault codes and symptoms, ask "Is this E126, belt does not start?" | Triage starts with the confirmed fault |
| H-3 | Machine identification by serial, model or site; ask only when several match | Fewer wrong-machine tickets |
| H-4 | Status answers with who accepted, when expected, what waits | Fewer repeat questions |
| H-5 | Guardrails and fallback: hidden instructions, off-topic, abuse, offer to reach a person, rules-only path when the model is slow or down | Always answers, safely |
| H-6 | Conversation tests (vague, several machines, unsafe) in the same harness | All pass |

## 8. Part D: self-learning loop (S-1 to S-8)
### What is connected today (checked in the code, 18 Dec)
```
ticket closed (settle) -> learn_case job -> same fingerprint? link and stop -> similar case >= 0.92? link and stop
 -> candidate case -> gates: customer confirmed the fix, cause and fix written, safety check
 -> waits for the lead -> approve: probation + published to the knowledge base (embedded)
 -> used by: triage recommendation, tier 1 / tier 2 fast path, Copilot "worked before / already tried"
 -> next close: outcome recorded (followed? worked?) -> success counts, failure counts only if the fix was followed
 -> followed and worked: active. repeated failures with a bad share: demoted and withdrawn from search
 -> same fault on the same machine soon after: counted against the earlier fix
 -> failed fix: reflect_failure job writes a lesson (a model may only reword the engineer's own words; checked)
```
### What is broken or missing
| # | Finding | Effect |
|---|---|---|
| F1 | **Lessons never leave "candidate".** Nothing promotes, approves or publishes them, and nothing reads them | A failed fix teaches the system nothing beyond a counter |
| F2 | **Staleness is not run.** `mark_stale` (cases whose source document changed or was removed) is called only by tests | A case based on a replaced manual stays proven |
| F3 | **`flags.learning_enabled` is off by default**; only the local start-up sets it on | On a fresh server, learning silently does nothing |
| F4 | **Settings that are never read**: `learning.probation_days` (empty), `learning.demote_failure_rate` (code uses a fixed 0.5) | The lead cannot tune what the screen suggests is tunable |
| F5 | **Activation is one success.** Followed once and worked means active | A lucky single result promotes a case |
| F6 | **No nightly check** of learned cases (removed from scope 17 Dec) and no circuit breaker | A bad case is found only after repeated failures |
| F7 | **The threshold helper is not wired.** `calibrate.suggest` exists but nothing uses it | The 0.92 duplicate threshold and the tier-2 gate are guesses |

### Proposal: make it dynamic (values in the database, lead controls them, no code change)
| Step | What | Where |
|---|---|---|
| S-1 Switches and values real | Turn the flag on in the install program and in the Azure checklist; read `probation_days`, `demote_failure_rate`, `min_successes_to_activate` (new setting, default 2) from the configuration service; show them on the lead settings screen | B, F |
| S-2 Lessons complete the loop | Lessons get the same gates as cases (faithful, safe) and a lead decision in Approvals; approved lessons are embedded and published as `lesson` passages; Copilot and Triage show "known pitfall" next to "already tried" | B, F |
| S-3 Ingestion tells learning | When a document is replaced or removed (step I-4) or the ingestion run ends, call `mark_stale`; stale cases leave tier 1 and tier 2 and are queued for re-check | I, B |
| S-4 Probation by evidence | Active only after N followed successes (setting) or `probation_days`; demotion uses the configured failure rate | B |
| S-5 Circuit breaker (plan task 703) | Per-case and overall failure rate of fast-path suggestions over a window; above the limit the fast path switches itself off (`flags.fastpath_enabled`), the lead is notified, and the lead switches it back on. Uses the shadow-run table that exists | B, F |
| S-6 Model help, always checked | (a) a model may judge borderline duplicates (similarity 0.85 to 0.92: "same fix?") and only suggests to the lead; (b) a model may tidy a case summary from the engineer's notes, accepted only if the same faithfulness check used for lessons passes; (c) the confidence of a case becomes a reranking signal (ties to C-7). A model never approves, publishes or changes a setting | B |
| S-7 Threshold suggestions | Wire `calibrate.suggest` to the lead's own approve and reject decisions as labels; the screen proposes a new duplicate threshold, the lead accepts or not (bounded; never automatic; money, safety and legal decisions stay with a named person, task 626) | B, F |
| S-8 Learning screen | One lead page: funnel (candidate, probation, active, demoted, quarantined, lessons waiting), per-case success and failure, fast-path disagreement, breaker state, and an undo for each decision | B, F |
Optional later: learn which passages engineers mark helpful (feeds C-5 and C-7); learn symptom phrases customers use for H-2 as candidates the lead reviews.

Plan tasks behind this: 703 (breaker), 695 (tuner, here as suggestions only), 704 (autonomy tests: poisoned lesson, contradicting lessons, safety-critical lesson, breaker), 624, 625, 626, 700.

## 9. Final build sequence (K1 to K12, then Azure A1 and A2)
**Approved 18 Dec. The exact files, tests and checkpoints are in `FINAL_BUILD_PLAN.md`. Building starts when you write "start".**

Ingestion and the learning loop first, then the chatbot, then the Copilot and its harness, reranking last because it must be measured. Azure steps happen on the office laptop.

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

## 10. Contract, database, libraries
- Contract (CC-028 on): upload accepts PDF and certificates; run status per document; retry; remove; Copilot message carries its tier; learning approvals include lessons; settings for the new learning values.
- Database: **no new migration expected** (embedder name goes in the run record; lessons table and status exist). A migration is asked first if a step turns out to need one.
- Libraries: **none**. New adapter slot: `reranker` (approved).

## 11. What I need from you
1. Approved: C-1 to C-7, `reranker` slot, H-1 to H-6. **Still to approve: S-1 to S-8** and I-1 to I-7.
2. Yes or no to I-9 (Azure AI Vision).
3. Confirm that the lead alone does upload, replace, remove, retry and the learning decisions.
