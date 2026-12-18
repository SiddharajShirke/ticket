/** DOM event the shell fires for every new in-app notification (SSE or polling fallback). detail = Notification. */
export const NOTIFICATION_EVENT = 'fs:notification';
/** Polling interval used only while the SSE stream is not open. */
export const NOTIFICATION_POLL_MS = 30_000;
