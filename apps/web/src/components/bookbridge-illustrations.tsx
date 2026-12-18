import React from 'react';

export type EmptySceneVariant =
  | 'books'
  | 'search'
  | 'wishlist'
  | 'chat'
  | 'verification';

export function AuthLibraryScene({ className = '' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 440 320"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      {/* Warm reading halo behind the bridge */}
      <circle cx="220" cy="156" r="118" fill="#E6F2F0" opacity="0.72" />
      <circle cx="220" cy="156" r="88" fill="#FDF3E7" opacity="0.85" />
      <circle
        cx="220"
        cy="156"
        r="118"
        stroke="#134E4A"
        strokeOpacity="0.12"
        strokeWidth="1.5"
        strokeDasharray="5 6"
      />

      {/* Library shelf baseline */}
      <rect x="44" y="252" width="352" height="10" rx="5" fill="#D9CEBD" />
      <rect x="64" y="262" width="312" height="4" rx="2" fill="#E7DFD2" />

      {/* Left book tower (Community shelf) */}
      <g>
        <rect x="68" y="180" width="34" height="72" rx="4" fill="#134E4A" />
        <rect x="74" y="192" width="22" height="4" rx="2" fill="#99F6E4" opacity="0.55" />
        <rect x="74" y="200" width="16" height="3" rx="1.5" fill="#99F6E4" opacity="0.35" />

        <rect x="104" y="196" width="26" height="56" rx="4" fill="#C26D2D" />
        <rect x="109" y="208" width="16" height="3" rx="1.5" fill="#FDE68A" opacity="0.65" />

        <rect x="132" y="210" width="24" height="42" rx="3" fill="#0F766E" />
        <rect x="137" y="220" width="14" height="3" rx="1.5" fill="#CCFBF1" opacity="0.6" />
      </g>

      {/* Right book tower (Campus shelf) */}
      <g>
        <rect x="284" y="204" width="24" height="48" rx="3" fill="#0F766E" />
        <rect x="289" y="214" width="14" height="3" rx="1.5" fill="#CCFBF1" opacity="0.6" />

        <rect x="310" y="190" width="28" height="62" rx="4" fill="#D97706" />
        <rect x="316" y="203" width="16" height="3" rx="1.5" fill="#FEF3C7" opacity="0.7" />

        <rect x="340" y="176" width="32" height="76" rx="4" fill="#134E4A" />
        <rect x="346" y="190" width="20" height="4" rx="2" fill="#99F6E4" opacity="0.55" />
        <rect x="346" y="198" width="14" height="3" rx="1.5" fill="#99F6E4" opacity="0.35" />
      </g>

      {/* Arched BookBridge Span connecting both stacks */}
      <path
        d="M92 184 C146 118, 294 118, 348 184"
        stroke="#134E4A"
        strokeWidth="7"
        strokeLinecap="round"
      />
      <path
        d="M110 198 C160 144, 280 144, 330 198"
        stroke="#C26D2D"
        strokeWidth="3.5"
        strokeLinecap="round"
        strokeDasharray="4 5"
      />
      {/* Vertical bridge cables */}
      <line x1="158" y1="149" x2="158" y2="210" stroke="#134E4A" strokeOpacity="0.22" strokeWidth="2" />
      <line x1="220" y1="135" x2="220" y2="170" stroke="#134E4A" strokeOpacity="0.25" strokeWidth="2" />
      <line x1="282" y1="149" x2="282" y2="204" stroke="#134E4A" strokeOpacity="0.22" strokeWidth="2" />

      {/* Gently floating open book above the bridge crown */}
      <g className="bb-float">
        {/* Soft shadow on the arch */}
        <ellipse cx="220" cy="129" rx="34" ry="5" fill="#134E4A" opacity="0.12" />
        {/* Outer hardcover */}
        <path
          d="M168 62 C192 56, 208 62, 220 71 C232 62, 248 56, 272 62 L276 112 C250 107, 232 111, 220 120 C208 111, 190 107, 164 112 Z"
          fill="#134E4A"
        />
        {/* Left & right open pages */}
        <path
          d="M172 65 C192 60, 207 66, 219 74 L219 115 C206 107, 191 103, 170 107 Z"
          fill="#FAF7F2"
        />
        <path
          d="M268 65 C248 60, 233 66, 221 74 L221 115 C234 107, 249 103, 270 107 Z"
          fill="#F4EFE6"
        />
        {/* Book page typography lines */}
        <line x1="181" y1="77" x2="208" y2="79" stroke="#134E4A" strokeOpacity="0.35" strokeWidth="2.4" strokeLinecap="round" />
        <line x1="181" y1="86" x2="205" y2="88" stroke="#134E4A" strokeOpacity="0.22" strokeWidth="2.2" strokeLinecap="round" />
        <line x1="181" y1="95" x2="202" y2="96" stroke="#134E4A" strokeOpacity="0.22" strokeWidth="2.2" strokeLinecap="round" />

        <line x1="232" y1="79" x2="259" y2="77" stroke="#134E4A" strokeOpacity="0.35" strokeWidth="2.4" strokeLinecap="round" />
        <line x1="234" y1="88" x2="258" y2="86" stroke="#134E4A" strokeOpacity="0.22" strokeWidth="2.2" strokeLinecap="round" />
        <line x1="235" y1="96" x2="254" y2="95" stroke="#134E4A" strokeOpacity="0.22" strokeWidth="2.2" strokeLinecap="round" />
        {/* Terracotta ribbon bookmark */}
        <path d="M236 70 L244 70 L244 127 L240 121 L236 127 Z" fill="#C26D2D" />
      </g>

      {/* Subtle floating mini book accents */}
      <g className="bb-float-slow">
        <rect
          x="108"
          y="88"
          width="24"
          height="18"
          rx="3"
          transform="rotate(-14 108 88)"
          fill="#FFFFFF"
          stroke="#134E4A"
          strokeOpacity="0.25"
          strokeWidth="1.8"
        />
        <line
          x1="114"
          y1="94"
          x2="124"
          y2="92"
          stroke="#C26D2D"
          strokeWidth="2"
          strokeLinecap="round"
        />
      </g>

      <g className="bb-float-slow">
        <rect
          x="312"
          y="78"
          width="26"
          height="20"
          rx="3"
          transform="rotate(12 312 78)"
          fill="#FFFFFF"
          stroke="#134E4A"
          strokeOpacity="0.25"
          strokeWidth="1.8"
        />
        <line
          x1="317"
          y1="86"
          x2="331"
          y2="89"
          stroke="#134E4A"
          strokeOpacity="0.4"
          strokeWidth="2"
          strokeLinecap="round"
        />
      </g>

      {/* Campus reading mug + sparkle */}
      <circle cx="96" cy="144" r="4" fill="#C26D2D" opacity="0.45" />
      <circle cx="348" cy="140" r="3.5" fill="#134E4A" opacity="0.35" />
      <path d="M220 34 L222.5 40 L228.5 42.5 L222.5 45 L220 51 L217.5 45 L211.5 42.5 L217.5 40 Z" fill="#C26D2D" opacity="0.65" />
    </svg>
  );
}

export function HeroBridgeWatermark({ className = '' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 360 220"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <circle cx="250" cy="110" r="88" stroke="#FFFFFF" strokeOpacity="0.08" strokeWidth="1.5" strokeDasharray="6 6" />
      <path d="M52 178 C118 96, 242 96, 308 178" stroke="#99F6E4" strokeOpacity="0.18" strokeWidth="5" strokeLinecap="round" />
      <path d="M72 190 C130 124, 230 124, 288 190" stroke="#FDE68A" strokeOpacity="0.18" strokeWidth="2.5" strokeLinecap="round" strokeDasharray="4 5" />
      <rect x="64" y="148" width="22" height="48" rx="3" fill="#FFFFFF" fillOpacity="0.1" />
      <rect x="274" y="142" width="24" height="54" rx="3" fill="#FFFFFF" fillOpacity="0.1" />
    </svg>
  );
}

export function EmptyScene({
  variant = 'books',
  className = '',
}: {
  variant?: EmptySceneVariant;
  className?: string;
}) {
  return (
    <svg
      viewBox="0 0 180 128"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <circle cx="90" cy="64" r="50" fill="#E6F2F0" opacity="0.8" />
      <circle cx="90" cy="64" r="36" fill="#FDF3E7" opacity="0.9" />
      <rect x="34" y="102" width="112" height="6" rx="3" fill="#D9CEBD" />

      {variant === 'wishlist' ? (
        <g className="bb-float">
          <rect x="58" y="42" width="64" height="54" rx="8" fill="#FFFFFF" stroke="#134E4A" strokeWidth="2" />
          <path
            d="M90 79 C90 79 73 68 73 57.5 C73 52.5 77 49 81.5 49 C85 49 88.2 51.2 90 54 C91.8 51.2 95 49 98.5 49 C103 49 107 52.5 107 57.5 C107 68 90 79 90 79 Z"
            fill="#C26D2D"
            fillOpacity="0.2"
            stroke="#C26D2D"
            strokeWidth="2.2"
          />
          <rect x="76" y="34" width="28" height="8" rx="4" fill="#134E4A" />
        </g>
      ) : variant === 'chat' ? (
        <g className="bb-float">
          <rect x="44" y="36" width="62" height="36" rx="10" fill="#134E4A" />
          <line x1="56" y1="49" x2="90" y2="49" stroke="#CCFBF1" strokeWidth="3" strokeLinecap="round" />
          <line x1="56" y1="58" x2="78" y2="58" stroke="#99F6E4" strokeOpacity="0.7" strokeWidth="2.5" strokeLinecap="round" />
          <rect x="72" y="58" width="64" height="34" rx="10" fill="#FFFFFF" stroke="#C26D2D" strokeWidth="2" />
          <line x1="84" y1="71" x2="122" y2="71" stroke="#134E4A" strokeOpacity="0.45" strokeWidth="2.8" strokeLinecap="round" />
          <line x1="84" y1="80" x2="110" y2="80" stroke="#C26D2D" strokeOpacity="0.55" strokeWidth="2.5" strokeLinecap="round" />
        </g>
      ) : variant === 'search' ? (
        <g className="bb-float">
          <rect x="48" y="42" width="54" height="54" rx="6" fill="#FFFFFF" stroke="#134E4A" strokeWidth="2" />
          <line x1="58" y1="55" x2="88" y2="55" stroke="#134E4A" strokeOpacity="0.35" strokeWidth="2.5" strokeLinecap="round" />
          <line x1="58" y1="65" x2="82" y2="65" stroke="#134E4A" strokeOpacity="0.22" strokeWidth="2.5" strokeLinecap="round" />
          <line x1="58" y1="75" x2="78" y2="75" stroke="#134E4A" strokeOpacity="0.22" strokeWidth="2.5" strokeLinecap="round" />
          <circle cx="108" cy="64" r="18" fill="#FAF7F2" stroke="#C26D2D" strokeWidth="3" />
          <line x1="121" y1="77" x2="134" y2="90" stroke="#134E4A" strokeWidth="4.5" strokeLinecap="round" />
        </g>
      ) : variant === 'verification' ? (
        <g className="bb-float">
          <rect x="46" y="40" width="88" height="54" rx="8" fill="#FFFFFF" stroke="#134E4A" strokeWidth="2" />
          <rect x="56" y="52" width="22" height="26" rx="4" fill="#E6F2F0" stroke="#134E4A" strokeOpacity="0.35" strokeWidth="1.5" />
          <circle cx="67" cy="61" r="4.5" fill="#134E4A" />
          <path d="M59 75 C60 69, 74 69, 75 75" fill="#134E4A" />
          <line x1="86" y1="56" x2="122" y2="56" stroke="#134E4A" strokeWidth="2.8" strokeLinecap="round" />
          <line x1="86" y1="66" x2="116" y2="66" stroke="#134E4A" strokeOpacity="0.35" strokeWidth="2.4" strokeLinecap="round" />
          <circle cx="118" cy="80" r="9" fill="#C26D2D" />
          <path d="M114 80 L117 83 L122.5 77" stroke="#FFFFFF" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
        </g>
      ) : (
        <g className="bb-float">
          <rect x="48" y="64" width="20" height="38" rx="3" fill="#134E4A" />
          <rect x="70" y="50" width="22" height="52" rx="3" fill="#C26D2D" />
          <rect x="94" y="58" width="20" height="44" rx="3" fill="#0F766E" />
          <path d="M46 58 C68 34, 112 34, 134 58" stroke="#134E4A" strokeWidth="3" strokeLinecap="round" />
          <rect x="116" y="66" width="16" height="36" rx="3" fill="#FFFFFF" stroke="#134E4A" strokeWidth="1.8" />
        </g>
      )}
    </svg>
  );
}
