/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** Host only, e.g. http://localhost:8000. The /api/v1 path is added by the client. */
  readonly VITE_API_URL?: string;
  /** "true" = answer every endpoint from contracts/fixtures with no backend. */
  readonly VITE_MOCK_MODE?: string;
  /** Mock mode only. "false" turns off the simulated CC-002 change (lead may call the admin operations). Default on. */
  readonly VITE_MOCK_PROPOSED_LEAD_ADMIN?: string;
}
