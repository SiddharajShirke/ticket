# Decisions and changes: ingestion pipeline

What was changed and why, in plain words. More detail: `ingestion_plan/14_WORK_LOG.md`.

**Rule:** this file is updated at the end of every build step that touches ingestion.

## Where things stand
Loads PDF documents, described by `knowledge_base_metadata.json`, into the application's PostgreSQL. Work is on the
branch `feature/local-e2e`, committed locally and not pushed. Not run on Azure.

## 16 December
- The pipeline with its tests, packaging and run guide: read, split into chunks, embed, store.

## 17 December
- The backend can run it at start: set `CORPUS_DIR` and keep this folder next to the backend (backend D-130).
- Tried with two made-up PDFs: both loaded; a second run skipped both; an engineer saw the public one, the lead both,
  a customer none.
- README, setup note and work log updated.

## Phase 1A (steps 1 and 2)
No ingestion change.

## Not done yet
Certificate-based restriction of documents (Phase 1B), fictional manuals (Phase 2), loading your real documents.
See `../PHASE_BUILD_PLAN.md`.
