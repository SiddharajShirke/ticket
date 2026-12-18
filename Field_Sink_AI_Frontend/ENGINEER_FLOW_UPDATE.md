> Record of an earlier stage (before 17 Dec 2026). For the current setup see [README.md](README.md).

# FieldServe AI — Engineer Flow Update

Included: updated desktop-first Engineer shell, My Jobs list with Today / Upcoming / Done filters, compact job cards and action buttons, refreshed ticket detail layout, and corrected Finish Job wizard.

Finish Job flow:
1. Engineer records work notes.
2. AI visit log is generated and reviewed.
3. Engineer confirms the visit log.
4. Engineer requests customer sign-off.
5. Customer enters the OTP in the customer-facing chat. The engineer does not enter the customer's OTP.
6. Engineer sees the awaiting-customer status. Work-order settlement follows customer verification or the documented 48-hour no-response process.

API limitation: the current OpenAPI contract has a request-signoff operation but no distinct engineer action to record "customer unavailable" and start the 48-hour deadline. The UI explains this limitation instead of falsely claiming the deadline was started. Backend/API support is required before wiring that action.

Run with Node.js 22.x:
- Extract the ZIP and open a terminal in Field_Sink_AI_Frontend.
- Run `npm install`.
- Run `npm run dev:mock` for mock mode, or `npm run dev` for configured API mode.

Keep this as a separate working copy; do not overwrite your existing root project.

Validation: `npm run typecheck` passed. Production build could not be verified in the packaging environment because the uploaded node_modules lacked the platform-specific optional Rolldown native binding. Run `npm install` locally, then `npm run build`.
