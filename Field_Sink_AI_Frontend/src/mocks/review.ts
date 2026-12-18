// MOCK LAYER ONLY. Stands in for the backend's customer-review window and its auto-close job (D-036).
// The real value is a backend setting (proposed registry key `signoff.customer_response_hours`, default 48).
// For a quick demo of the auto-close, start mock mode with VITE_MOCK_REVIEW_WINDOW_HOURS=0.01 (about 36 seconds).
const raw = Number(import.meta.env.VITE_MOCK_REVIEW_WINDOW_HOURS ?? 48);
export const MOCK_REVIEW_WINDOW_MS = (Number.isFinite(raw) && raw > 0 ? raw : 48) * 3_600_000;
