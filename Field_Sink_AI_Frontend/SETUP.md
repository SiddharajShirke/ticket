# Frontend setup

Needs Node.js 22. Start the backend first (see its `SETUP.md`).

```powershell
npm ci
npm run dev
```

Open http://localhost:5173. The app calls the backend on http://localhost:8000 (`.env.development`).

Check: `npm run check`. Browser tests need `npx playwright install chromium` once.
