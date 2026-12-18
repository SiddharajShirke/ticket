# Task tracker
Statuses: To Do, In Progress, In Review, Done. Update this table with each commit; the team's SSOT (backend repo,
`team/SSOT.md`) is updated too.

| Task | Phase | What | Needs | Status |
|---|---|---|---|---|
| 0.1 | 0 | Look at the dataset files | dataset folder | Done |
| 0.2 | 0 | Answer the open decisions | M1 | Done |
| 540 | 1 | Project base, CLI, CI | - | In Review |
| 165 | 1 | Interfaces, Fake and pgvector stores | 540 | In Review |
| 541 | 2 | Loader and manifest | 540 | Done |
| 542 | 2 | Parser | 0.1, 541 | Done |
| 543 | 2 | Chunker | 542 | Done |
| 549 | 2 | Access, product, canary tags | 543, decision A | Done |
| 544 | 3 | Embedding step | 165, 543 | Done |
| 545 | 3 | Upsert and register | 544 | In Review |
| 547 | 3 | Only changed documents | 545 | In Review |
| 523 | 3 | Design note and duplicate rule final | 545 | In Progress |
| 548 | 4 | Tests | 545 | In Review |
| 672 | 4 | Contract tests | 545 | In Review |
| 600 | 4 | Package (no deployment) | 547 | In Review |
| BD-1 | 5 | Backend: load history cases | decision C | To Do |
| BD-2 | 5 | Backend: `ingest_run` must not report done | - | To Do |
| BD-3, BD-4 | 5 | Hosted database set up, same embedding model | M5 | To Do |
| 546 | 5 | Load all data, validation report | 545, hosted database | To Do |
| 601 | 5 | 5 sample questions on the hosted data | 546 | To Do |
| BD-5 | 5 | Backend: certified engineers may read restricted documents | 165, design approval | To Do |
