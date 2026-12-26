/**
 * Bespoke local SVG editorial illustration for Deal Arbitar:
 * layered receipts paired with precision balance scales in ink navy,
 * rich teal, warm ivory, soft mint, and restrained amber.
 */
export function ArbitarIllustration({
  compact = false,
  className = '',
}: {
  compact?: boolean;
  className?: string;
}) {
  if (compact) {
    return (
      <svg
        viewBox="0 0 120 84"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className={className}
        aria-hidden="true"
      >
        <rect x="14" y="14" width="38" height="52" rx="4" fill="#FFFFFF" stroke="#B4DAD3" strokeWidth="1.25" />
        <line x1="22" y1="26" x2="44" y2="26" stroke="#0B1829" strokeOpacity="0.2" strokeWidth="2" strokeLinecap="round" />
        <line x1="22" y1="34" x2="38" y2="34" stroke="#0B1829" strokeOpacity="0.14" strokeWidth="2" strokeLinecap="round" />
        <rect x="22" y="44" width="22" height="10" rx="2.5" fill="#FDF6E9" stroke="#EED6AA" strokeWidth="1" />
        <path d="M62 28H106M84 20V64M70 64H98" stroke="#0B1829" strokeWidth="2" strokeLinecap="round" />
        <path d="M64 28L58 43C58 46.5 61 48 64 48C67 48 70 46.5 70 43L64 28Z" fill="#E6F3F0" stroke="#0A6E67" strokeWidth="1.5" strokeLinejoin="round" />
        <path d="M104 28L98 43C98 46.5 101 48 104 48C107 48 110 46.5 110 43L104 28Z" fill="#E6F3F0" stroke="#0A6E67" strokeWidth="1.5" strokeLinejoin="round" />
        <circle cx="84" cy="28" r="3.5" fill="#0A6E67" stroke="#FFFFFF" strokeWidth="1.5" />
      </svg>
    );
  }

  return (
    <svg
      viewBox="0 0 320 156"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <defs>
        <filter id="da-soft-shadow" x="-10%" y="-10%" width="125%" height="130%">
          <feDropShadow dx="0" dy="6" stdDeviation="8" floodColor="#0B1829" floodOpacity="0.06" />
        </filter>
        <linearGradient id="da-mint-disc" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#E6F3F0" />
          <stop offset="100%" stopColor="#D7ECE7" />
        </linearGradient>
        <linearGradient id="da-beam" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#0B1829" />
          <stop offset="50%" stopColor="#1B3554" />
          <stop offset="100%" stopColor="#0B1829" />
        </linearGradient>
      </defs>

      {/* Calm geometric backdrop disc & hairline horizon */}
      <circle cx="196" cy="78" r="64" fill="url(#da-mint-disc)" />
      <line x1="20" y1="138" x2="300" y2="138" stroke="#D5D2C7" strokeWidth="1" strokeDasharray="3 4" />

      {/* Back receipt card (muted ivory, rotated slightly) */}
      <g transform="rotate(-7 74 78)" filter="url(#da-soft-shadow)">
        <path
          d="M36 22C36 18.686 38.686 16 42 16H104C107.314 16 110 18.686 110 22V124L102 119L94 124L86 119L78 124L70 119L62 124L54 119L46 124L36 119V22Z"
          fill="#FBFBF8"
          stroke="#DCDAD0"
          strokeWidth="1.2"
        />
        <rect x="48" y="30" width="32" height="5" rx="2.5" fill="#0B1829" fillOpacity="0.16" />
        <rect x="48" y="42" width="48" height="3.5" rx="1.75" fill="#0B1829" fillOpacity="0.09" />
        <rect x="48" y="51" width="40" height="3.5" rx="1.75" fill="#0B1829" fillOpacity="0.09" />
        <rect x="48" y="60" width="44" height="3.5" rx="1.75" fill="#0B1829" fillOpacity="0.09" />
      </g>

      {/* Front receipt card (crisp white with O101 / B101 cue & amber missing-date notch) */}
      <g transform="rotate(3 102 82)" filter="url(#da-soft-shadow)">
        <path
          d="M66 32C66 28.686 68.686 26 72 26H134C137.314 26 140 28.686 140 32V128L132 123.5L124 128L116 123.5L108 128L100 123.5L92 128L84 123.5L76 128L66 123.5V32Z"
          fill="#FFFFFF"
          stroke="#C7D9D5"
          strokeWidth="1.25"
        />
        {/* Header stripe */}
        <rect x="78" y="38" width="22" height="5" rx="2" fill="#0A6E67" />
        <rect x="116" y="38" width="12" height="5" rx="2" fill="#E6F3F0" />
        {/* Itemized lines */}
        <line x1="78" y1="53" x2="128" y2="53" stroke="#ECEAE2" strokeWidth="1" />
        <rect x="78" y="60" width="34" height="3.5" rx="1.75" fill="#0B1829" fillOpacity="0.22" />
        <rect x="116" y="60" width="12" height="3.5" rx="1.75" fill="#0B1829" fillOpacity="0.16" />
        <rect x="78" y="70" width="26" height="3.5" rx="1.75" fill="#0B1829" fillOpacity="0.14" />
        <rect x="116" y="70" width="12" height="3.5" rx="1.75" fill="#0B1829" fillOpacity="0.14" />
        <rect x="78" y="80" width="30" height="3.5" rx="1.75" fill="#0B1829" fillOpacity="0.14" />
        <rect x="116" y="80" width="12" height="3.5" rx="1.75" fill="#0B1829" fillOpacity="0.14" />
        {/* Highlighted date stamp slot */}
        <rect x="78" y="92" width="50" height="14" rx="3" fill="#FDF6E9" stroke="#EED6AA" strokeWidth="1" />
        <rect x="84" y="97.5" width="22" height="3" rx="1.5" fill="#965A0B" fillOpacity="0.65" />
        <circle cx="120" cy="99" r="2.2" fill="#965A0B" fillOpacity="0.7" />
        {/* Total divider */}
        <line x1="78" y1="113" x2="128" y2="113" stroke="#0B1829" strokeOpacity="0.12" strokeWidth="1" />
      </g>

      {/* Precision Balance Scale on Right */}
      <g filter="url(#da-soft-shadow)">
        {/* Pedestal base */}
        <path d="M198 134C198 129.582 201.582 126 206 126H246C250.418 126 254 129.582 254 134V136H198V134Z" fill="#0B1829" />
        <rect x="210" y="122" width="32" height="4" rx="2" fill="#172B45" />
        {/* Vertical pillar */}
        <rect x="223.5" y="34" width="5" height="88" rx="2.5" fill="url(#da-beam)" />
        {/* Finial cap */}
        <circle cx="226" cy="31" r="4" fill="#0A6E67" />

        {/* Crossbeam */}
        <line x1="170" y1="48" x2="282" y2="48" stroke="url(#da-beam)" strokeWidth="4" strokeLinecap="round" />

        {/* Left pan strings & dish */}
        <path d="M174 48L158 84M174 48L190 84" stroke="#0B1829" strokeOpacity="0.55" strokeWidth="1.4" />
        <path
          d="M153 84H195C194.2 94.5 185.5 101 174 101C162.5 101 153.8 94.5 153 84Z"
          fill="#FFFFFF"
          stroke="#0A6E67"
          strokeWidth="1.8"
          strokeLinejoin="round"
        />
        <rect x="163" y="75" width="22" height="6" rx="2" fill="#FDF6E9" stroke="#EED6AA" strokeWidth="1" />

        {/* Right pan strings & dish */}
        <path d="M278 48L262 84M278 48L294 84" stroke="#0B1829" strokeOpacity="0.55" strokeWidth="1.4" />
        <path
          d="M257 84H299C298.2 94.5 289.5 101 278 101C266.5 101 257.8 94.5 257 84Z"
          fill="#FFFFFF"
          stroke="#0A6E67"
          strokeWidth="1.8"
          strokeLinejoin="round"
        />
        {/* Check mark token resting on right pan */}
        <circle cx="278" cy="76" r="6" fill="#E6F3F0" stroke="#0A6E67" strokeWidth="1.25" />
        <path d="M275.3 76L277.2 77.9L280.8 74.3" stroke="#0A6E67" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />

        {/* Center fulcrum medallion */}
        <circle cx="226" cy="48" r="7.5" fill="#FFFFFF" stroke="#0A6E67" strokeWidth="2.2" />
        <circle cx="226" cy="48" r="2.8" fill="#0A6E67" />
      </g>

      {/* Quiet verified floating tag card */}
      <g filter="url(#da-soft-shadow)">
        <rect x="132" y="106" width="52" height="22" rx="6" fill="#0B1829" />
        <circle cx="143" cy="117" r="4" fill="#0A6E67" />
        <path d="M141.3 117L142.5 118.2L144.8 115.9" stroke="#FFFFFF" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" />
        <rect x="151" y="114.5" width="24" height="2.6" rx="1.3" fill="#FFFFFF" fillOpacity="0.9" />
        <rect x="151" y="119" width="15" height="2" rx="1" fill="#B4DAD3" fillOpacity="0.85" />
      </g>
    </svg>
  );
}
