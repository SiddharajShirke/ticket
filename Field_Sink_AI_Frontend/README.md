# FieldServe AI: frontend

React, TypeScript and Vite. Screens for the customer, the engineer and the lead. Every screen reads and writes through
the backend API; the only mock data is behind `npm run dev:mock` and in tests.

## Run it with the backend

Start the backend first (`uv run python -m app` in the backend folder), then:

```powershell
npm ci
npm run dev
```

Open http://localhost:5173. Sign-in details are printed by the backend at start. To open it from a phone, see
"Opening it from a phone" in the backend's `OFFICE_SETUP_GUIDE.md` (read its warning first).

## Screens

| Role | Screens |
|---|---|
| Customer | chat with photo, my tickets, review a finished job |
| Engineer | offers and jobs, job page, Copilot with citations and action buttons, finish wizard |
| Lead | ticket board, ticket page (send to an engineer), approvals, people, documents, settings, learning, metrics |

Open screens refresh every 15 seconds and when a notice arrives.

## Rules
- `contracts/` is a read-only copy from the backend repo. Never edit it. To change a contract, post CONTRACT CHANGE in the channel.
- `src/api/generated/` is generated. Never edit it. Regenerate with `npm run gen:api`.
- A new screen or role = a new folder under `src/features/<name>/` plus one line in `src/app/routes.registry.ts`.
- Every path in this repo is owned by all five team members (decision D-032, see `.github/CODEOWNERS`). Any one of them can approve a pull request. Nobody approves their own.
- No shell scripts (`.sh`, `.bat`, `.ps1`), no Makefile. No secrets in git. No hard-coded business numbers or messages: they come from `GET /config/runtime`.

---

# End-to-end setup on your own computer (all five team members)

**Result:** the backend and the frontend run on your laptop, talk to each other, and you can log in as every role. No Docker and no Azure account are needed. **Time:** about 45 minutes the first time.

Commands are for **Windows PowerShell**. Lines that start with `PS>` are what you type. Replace `<you>` with your Windows user name.

## Check it

```powershell
npm run check              # unit tests, lint, build
npx playwright test        # browser tests in mock mode
```

`tests/e2e/journey.spec.ts` runs the whole ticket life against a real backend with an empty database.

## The API contract

`contracts/openapi/fieldserve.v1.yaml` is a copy of the backend's file. After it changes: copy it again and run
`npm run gen:api`.

Older notes (`README_BACKEND_INTEGRATION.md`, `README_M4_PRIYANSHU.md`, `ENGINEER_FLOW_UPDATE.md`) are records of
earlier stages.
