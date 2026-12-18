# Final build plan: knowledge, Copilot, chatbot and self-learning

18 December 2026. **Nothing here is built.** Building starts only when you write "start". After that I run the steps on my own, in order, and stop only at the five checkpoints below or when a test fails.
`B` = backend repo, `F` = frontend repo, `I` = ingestion repo. Reasons for every choice: `INGESTION_BUILD_PLAN.md` and the explainer page `RAG_EXPLAINER.html`.


## Build status (18 Dec, end of day)
All of K1 to K12 is built and tested on the laptop with the fake AI, on branch `feature/knowledge-rag-learning`.
Decisions D-159 to D-170, contract changes CC-028 to CC-033, migration 0013. Not tested: Azure models and embedder
(A1, A2 not in scope), a Linux server, real customer data. One part of S-6 is not built: a model tidying case
summaries. Measured on the real corpus with the fake embedder: right document in the top 3 85% with the rules
reranker (60% without), top 8 90%, right section 70%.

## What you approved (18 Dec)
- Steps K1 to K12 in the order below, run on my own, with checkpoints.
- Reranking and its new `reranker` adapter slot; chatbot steps H-1 to H-6.
- The three K1 decisions:
  1. Uploads accept only the three file types (manual, sop, bulletin). Learned cases and lessons keep their own writers.
  2. A lead-only access level is added to the pipeline; `public` maps to `engineer`, as the manifest already does.
  3. Backend tests that call the crude cutter are rewritten to test the new path.
- Azure Vision (A2) is **not** approved yet.

## Rules while I build (same as before)
1. Contract first (`B/contracts`, copy to `F`), logged in `team/CONTRACT_LOG.md` from CC-028. Then code.
2. Decisions in `team/DECISIONS.md` from D-159, and each repo's `DECISION.md`, at the end of every step.
3. Tests per step: new tests, `ruff`, the backend suite, the ingestion suite, and `npm run check` when `F` changes. The screen is tried on the real local database with the fake AI. Anything not tested is reported as not tested.
4. Local commit per step, no AI attribution. **No push unless you say "commit and push".**
5. If a test fails I stop and report it. If a step needs a new migration or library, I stop and ask first.
6. Fake AI only. Nothing in K1 to K12 calls Azure.

## The sequence
| Step | Builds | Files touched | Done when (test) |
|---|---|---|---|
| **K1** | One pipeline for folder and upload | I: `ingest/cli.py` (new `add`), `ingest/loaders/metadata.py` (entry from one file), `ingest/parsers/` (dispatch by file type, new text parser using the standard library for .md .txt .html), `ingest/tagging/` (lead level), `ingest/pipeline.py`. B: `app/jobs/handlers/ingest_run.py` (fetch file from storage, call `add`), `app/modules/kb_admin/ingest.py` (crude cutter removed; fault-record loader kept), `kb_admin/service.py` (three file types, access mapping). Contract: only if it lists the document types (CC-028) | Same PDF by folder and by upload gives identical passage ids and text; markdown upload cut by the pipeline; a missing ingestion folder gives a clear message; rewritten upload and ingest tests pass |
| **K2** | PDF upload, real status, Retry, certificates | Contract (upload fields, run status, retry) then B `kb_admin/` and I store (failure step and counts), F `UploadDocument.tsx`, `KnowledgeAdmin.tsx` | Upload a PDF on the screen, search finds it, Copilot cites it; broken PDF shows step and reason; Retry loads it; certified engineer finds a certificate-restricted document, uncertified does not; browser test |
| **K3** | Replace, remove, mark dependent cases stale | Contract (`DELETE /kb/documents/{id}`), B `kb_admin/`, `retrieval/fastpath/` (call `mark_stale` when a document changes), audit and undo; I store (deactivate); F Knowledge page | Replaced document shows only new text; removed document is never cited and can be undone; a case built on it leaves tiers 1 and 2 |
| **Checkpoint 1** | I stop: ingestion is complete on screen | | |
| **K4** | Safe embeddings, verify, retrieval check | I `ingest/` (embedder name stored in the run record, mix refused unless `--force`, token estimate, `verify` command); B `eval/` (retrieval check, 5 questions) | Fake then Azure without force stops with a clear message; `verify` catches a deliberately broken document |
| **K5** | Learning switch and values from configuration | B `config/registry.yaml`, `learning/`, `feedback/outcomes.py`, `scripts/localdb.py`/install check; F settings screen | Flag reported by the install check; probation days, demotion rate and minimum successes are read from configuration; one success stays on probation |
| **K6** | Lessons complete the loop | B `feedback/service.py`, `learning/gates.py`, `retrieval/cases.py`, `agents/copilot.py` facts; contract (approvals include lessons); F Approvals | Failed fix, approved lesson, next Copilot answer shows the pitfall; rejected lesson never appears |
| **Checkpoint 2** | I stop: the learning loop is closed | | |
| **K7** | Chatbot: fault-driven questions, fault suggestion, machine identification | B `agents/graphs/intake/`, `agents/chat.py`, catalogue reads; F chat screen if needed | Vague and several-machine conversations pass |
| **K8** | Chatbot: status, guardrails, rules-only fallback, tests | same files | Model-down test still creates a ticket; hidden-instruction test refused |
| **Checkpoint 3** | I stop: the customer chatbot is finished | | |
| **K9** | Copilot: one tier workflow, one search, time budget, retries | B `agents/copilot.py`, `graphs/copilot/`, `retrieval/service.py`, `retrieval/fastpath/`, embedder adapter; contract (message carries its tier); F session trace | Tier on every answer; one embedding call per question; slow-model test still returns job facts |
| **K10** | Test harness and guardrail tests | B `eval/`, `tests/` (top-3 and top-8 hit rate, citations, no-source on out-of-scope, median and slowest time per tier; leaks, hidden instructions, unsafe requests, personal data; strict path also with a safety procedure) | Report saved; all guardrail tests pass with the fake model |
| **K11** | Reranking | B `app/providers/reranker/` (new slot: fake, rules, model) and `registry.py`, `retrieval/service.py` | Harness shows top-3 with and without; left on only if it helps and time stays in budget |
| **Checkpoint 4** | I stop: the Copilot is measured | | |
| **K12** | Circuit breaker, suggestions that never decide, Learning page | B `learning/`, `retrieval/fastpath/` (breaker), `calibrate.py` wired, contract; F Learning page | Autonomy tests: poisoned lesson, contradicting lessons, safety-critical lesson, breaker trips; no code path lets a model change a status, publish or change a setting |
| **Checkpoint 5** | I stop: everything runs on this laptop with the fake AI; full backend, ingestion, frontend and browser tests re-run; status PDF and task tracker updated | | |
| **A1** | Office laptop, needs Azure keys: embed all 2,404 passages once with the production model, re-run `verify` and the harness | I, B | Real scores recorded |
| **A2** | Azure AI Vision | B | Only with your yes |

## What I update as I go
- After each step: `DECISION.md` (B, F, I), `team/DECISIONS.md`, `team/CONTRACT_LOG.md`.
- At Checkpoints 1, 3 and 5: `team/SSOT.md` and `ingestion_plan/07_TASKS.md` (new tasks added), and `STATUS_PDF.pdf`.
- The explainer page `RAG_EXPLAINER.html` is updated at Checkpoint 5 to show what was built.

## What can go wrong in the build itself
| Risk | What I do |
|---|---|
| K1 changes how uploads work and existing tests assume the old path | Rewrite them to the new path; if behaviour changes for a user, stop and tell you |
| A step needs a migration | Stop and ask |
| Windows test crash (known, rare) | Re-run once; report it |
| Fake AI hides real behaviour | Say so in each report; A1 gives the real numbers |

To begin, write **start**. I will run K1, K2 and K3 on my own and stop at Checkpoint 1.
