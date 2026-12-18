# Decisions and changes: frontend

What was changed, why, and what is still not done, in plain words. The one-line formal log is `DECISIONS.md`
(numbers `D-...`, this repository's own numbering).

**Rule:** this file is updated at the end of every build step that touches the frontend.

## Where things stand
The screens use the real backend. Work is on the branch `feature/local-e2e`, committed locally and not pushed.

## 16 December
- Newer components added to the first app.
- **One sign-in form** and three roles; screens connected to the backend's API contract.
- A browser test that runs a whole job against the real backend; fixed a crash when the chat scrolled.
- Photo upload, the customer's description and photos in ticket history, engineer Copilot panel.

## 17 December
- **The team's full frontend replaced the earlier screens** and follows the backend as built (D-037): phone or password
  at sign-in, no one-time codes, review to close, offers, photos, phone layout.
- **Screens refresh by themselves** every 15 seconds, on a notification and on focus (D-038).
- Knowledge upload page, engineer offers inbox, lead quality numbers.
- Lead can send an escalated ticket to an engineer.
- "Root cause" field when finishing a job; Copilot action buttons; assigned engineer shown to the lead; the customer
  chat survives a page reload.

### Phase 1A, step 2 (backend availability rules)
- The API contract copy and generated types were updated, and mock mode answers the two new availability calls.
- No screen changed.

### Phase 1A, step 3
- No screen changed. The browser test now reads the engineers from the app instead of a fixed list, sets the shift to
  the whole day first (so it does not depend on the time it runs), and needs `SEED_SAMPLE_STATES=false`.
- Browser test against the real backend: 7 of 7 passed.

### Phase 1A, step 4
- **New page** "My profile" (`/engineer/profile`) in the engineer menu, view only.
- **Removed** the Online/Offline badge and the offline banner from the top bar. Saved drafts and queued sends stay.
- Browser test against the real backend: 7 of 7. It failed twice before that run: once an upload field did not
  appear, once the local test web server refused connections. Cause not found.

### Phase 1A, step 5
- **New page** Tool Gateway (`/lead/tool-gateway`, `/engineer/tool-gateway`): tools and permissions, run a tool with
  JSON input, request and response, repeat key, and for the lead the audit log and approvals.
- Browser test against the real backend: 8 of 8, including the engineer's 403.

### Phase 1B, step 6
- The document upload has a new choice, "Certified engineers only".

### Phase 1B, step 9
- The knowledge screen has a new card, "Fixes waiting for your approval" (approve or reject).

### Phase 1C
- No screen change: the photo upload already asked for consent, and the server now insists on it.

### Phase 2, step 3
- New customer page "My equipment" (`/customer/equipment`).

### Phase 2, steps 5 and 6
- The engineer's job screen and the lead's ticket screen show "Seen before": earlier repairs, what worked,
  and what was already tried and failed.
- A fix that failed on a ticket is not recommended for it again.
- A proven earlier case is suggested first (switch: `flags.fastpath_enabled`).

### Phase 2, step 10
- Approvals have a "Hold" button (write a note first).

### Phase 3, step 3
- Finish job: "Check code" confirms the machine; the after photo sends the location if allowed.

### Phase 3, step 4
- Photos on the customer's review card, chat resume, "Learned fixes" card.

### Phase 3, step 5
- New page `/lead/analytics`.

## Frontend redesign

### R1: colours and dark mode
- Every colour is now in `src/styles/tokens.css`. The rest of the app only uses those names.
- New look: warm light background, orange accent. Dark mode has its own values, a button in the header, and is
  remembered in the browser. Text contrast is tested (4.5:1) for both.
- Each of the 12 ticket states has its own soft pill colour. New `Toggle` component.

### R2: phone first
- At 360 px no screen scrolls sideways. Tables become cards on a phone; boards wrap.
- Lead board: one column per ticket state (one state at a time on a phone), engineer shown, filter by engineer.
- Buttons, tabs, fields and links are at least 44 px on touch screens.

### R3: home page
- New public page at `/`; sign-in moved to `/login`. Signed-in people go straight to their dashboard.
- Drifting dots, light parallax, title decode and a magnetic Start button (laptop only). All off with reduced motion;
  drawing stops when the tab is hidden.

### R4: animations
- Card numbers, costs and ratings count up; a success notice draws its checkmark; new notifications pop up (newest on
  top, three at most); clickable cards light up under the mouse.
- Engineer phone list: swipe right to accept, left to decline; buttons stay. Declining asks "Are you sure?". A declined
  or expired offer folds away, then the list is read again from the server.
- Ticket photos are shown one at a time with previous and next.

### R5: checks
- `tests/e2e/redesign.spec.ts`: home, sign-in, redirect by role and every dashboard page at 360 px and laptop width,
  light and dark; signed-out and reduced-motion cases. Unit tests cover contrast, typed colours, swipe and decline.
- No backend file was changed for the redesign.
- Not checked: a real phone, and speed on a mid-range phone.

## K1: upload types (18 Dec)
- The upload page offers manual, SOP and bulletin (lesson removed: lessons are not uploaded files). Contract copy updated.

## K2: uploads card (18 Dec)
- The upload form takes PDF files and, for a restricted document, the certificates needed.
- New "Uploads" card on the Knowledge page: waiting, loaded (passages), unchanged, or failed with step and reason, and
  a Retry button. Browser test: a PDF upload is loaded, a broken PDF shows "Failed at parse" and can be retried.

## K3: replace, remove, restore (18 Dec)
- Documents table: Replace (the upload form switches to "Replace a document"), Remove (asks "Remove ...?" first) and
  Restore. Browser test: replace gives version 2, remove then restore.

## K6: lessons in Approvals (18 Dec)
- The approvals card lists lessons ("a fix that did not work") next to fixes that worked.

## K9: where the answer came from (18 Dec)
- Each Copilot answer shows a small label: proven fix (same fault / similar problem), from the manuals, or from the
  job records.

## K12: Learning page (18 Dec)
- New lead page Learning (menu Knowledge > Learning): what was learned, the fast path and its breaker, Copilot
  answers by tier, and suggestions the lead may act on. Approvals show a note on safety-critical or contradicting
  lessons.

## Not done yet
Phase 1 is complete. Next: Phase 2. See `../PHASE_BUILD_PLAN.md`.
