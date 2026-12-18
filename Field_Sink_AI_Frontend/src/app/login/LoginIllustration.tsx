import { Icon } from '../../components';

/**
 * Hero visual for the left half of the sign-in page: a dark service map with a glowing route from the customer site
 * to the engineer, and one glass "work order" card that shows the job moving from reported to closed.
 * Inline SVG + CSS in the app's teal/navy palette; no external images. Illustrative only (not live data);
 * hidden from screen readers.
 */
export function LoginIllustration() {
  return (
    <div className="fs-login-visual" aria-hidden="true">
      <svg className="fs-login-map" viewBox="0 0 560 420" role="presentation" focusable="false" preserveAspectRatio="xMidYMid slice">
        <defs>
          <linearGradient id="lg-route" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="var(--panel-accent)" />
            <stop offset="100%" stopColor="var(--panel-accent)" />
          </linearGradient>
          <radialGradient id="lg-pin" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="var(--panel-accent)" stopOpacity="0.55" />
            <stop offset="100%" stopColor="var(--panel-accent)" stopOpacity="0" />
          </radialGradient>
          <radialGradient id="lg-fade" cx="50%" cy="50%" r="60%">
            <stop offset="60%" stopColor="var(--shade)" stopOpacity="0" />
            <stop offset="100%" stopColor="var(--panel)" stopOpacity="1" />
          </radialGradient>
        </defs>

        {/* city blocks */}
        <g fill="var(--panel-2)" opacity="0.75">
          <rect x="20" y="30" width="110" height="70" rx="8" />
          <rect x="150" y="30" width="70" height="70" rx="8" />
          <rect x="240" y="30" width="140" height="70" rx="8" />
          <rect x="400" y="30" width="140" height="70" rx="8" />
          <rect x="20" y="120" width="70" height="110" rx="8" />
          <rect x="110" y="120" width="150" height="110" rx="8" />
          <rect x="280" y="120" width="100" height="50" rx="8" />
          <rect x="280" y="190" width="100" height="40" rx="8" />
          <rect x="400" y="120" width="140" height="110" rx="8" />
          <rect x="20" y="250" width="160" height="70" rx="8" />
          <rect x="200" y="250" width="90" height="70" rx="8" />
          <rect x="310" y="250" width="110" height="140" rx="8" />
          <rect x="440" y="250" width="100" height="70" rx="8" />
          <rect x="20" y="340" width="270" height="60" rx="8" />
          <rect x="440" y="340" width="100" height="60" rx="8" />
        </g>
        {/* streets */}
        <g stroke="var(--panel-2)" strokeWidth="1" opacity="0.6">
          <path d="M0 110H560M0 240H560M0 330H560M140 0V420M270 0V420M390 0V420" />
        </g>

        {/* route */}
        <path d="M70 120 L140 120 L140 240 L270 240 L270 330 L390 330 L390 300" fill="none" stroke="var(--panel-accent)" strokeOpacity="0.18" strokeWidth="10" strokeLinecap="round" strokeLinejoin="round" />
        <path
          className="fs-login-route"
          d="M70 120 L140 120 L140 240 L270 240 L270 330 L390 330 L390 300"
          fill="none"
          stroke="url(#lg-route)"
          strokeWidth="3"
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeDasharray="8 10"
        />

        {/* engineer (start) */}
        <circle cx="70" cy="120" r="26" fill="url(#lg-pin)" />
        <circle cx="70" cy="120" r="9" fill="var(--panel)" stroke="var(--panel-accent)" strokeWidth="3" />
        {/* customer site (end) */}
        <g transform="translate(-65 104)">
          <circle cx="455" cy="175" r="34" fill="url(#lg-pin)" className="fs-login-pulse" />
          <path d="M455 196c-12-14-18-23-18-31a18 18 0 0 1 36 0c0 8-6 17-18 31z" fill="var(--panel-accent)" />
          <circle cx="455" cy="165" r="6" fill="var(--panel)" />
        </g>

        <rect width="560" height="420" fill="url(#lg-fade)" />
      </svg>

      <div className="fs-login-wo">
        <div className="fs-login-wo-head">
          <span className="fs-login-wo-ico">
            <Icon name="wrench" size={16} />
          </span>
          <div style={{ minWidth: 0 }}>
            <strong>Chiller not cooling</strong>
            <small>Work order · Priority high</small>
          </div>
          <span className="fs-login-wo-pill">
            <Icon name="checkCircle" size={12} /> Closed
          </span>
        </div>
        <ol className="fs-login-wo-steps">
          <li className="is-done">
            <span />
            Reported in chat
          </li>
          <li className="is-done">
            <span />
            AI diagnosis &amp; dispatch
          </li>
          <li className="is-done">
            <span />
            Engineer repair
          </li>
          <li className="is-done">
            <span />
            Customer reviewed &amp; closed
          </li>
        </ol>
      </div>
    </div>
  );
}
