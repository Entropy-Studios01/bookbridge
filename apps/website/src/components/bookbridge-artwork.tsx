import React from 'react';

export function BookBridgeMark({ className = 'h-9 w-9' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 48 48"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="bbMarkGrad" x1="4" y1="4" x2="44" y2="44" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#2563EB" />
          <stop offset="100%" stopColor="#0A2E5C" />
        </linearGradient>
      </defs>
      <rect width="48" height="48" rx="13" fill="url(#bbMarkGrad)" />
      <path
        d="M9.5 32.5 C17 20, 31 20, 38.5 32.5"
        stroke="#F59E0B"
        strokeWidth="2.5"
        strokeLinecap="round"
      />
      <path
        d="M11.5 35 C18.5 24.5, 29.5 24.5, 36.5 35"
        stroke="#FFFFFF"
        strokeWidth="3"
        strokeLinecap="round"
      />
      <path
        d="M12.5 16.5 C18.5 14.5, 22 16.5, 24 19 C26 16.5, 29.5 14.5, 35.5 16.5 L36.5 27 C30.5 25.5, 26 26.5, 24 29.5 C22 26.5, 17.5 25.5, 11.5 27 Z"
        fill="#FFFFFF"
      />
      <line x1="24" y1="19" x2="24" y2="29" stroke="#1D4ED8" strokeWidth="1.5" strokeLinecap="round" />
      <path d="M29.5 16.5 L32.5 16.5 L32.5 25.5 L31 24 L29.5 25.5 Z" fill="#F59E0B" />
    </svg>
  );
}

export function HeroBridgeIllustration({ className = '' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 560 410"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      role="img"
      aria-label="Illustration of stacked books connected by the BookBridge arch with an open book suspended above"
    >
      <defs>
        <linearGradient id="heroSkyGlow" x1="110" y1="40" x2="450" y2="340" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#DBEAFE" stopOpacity="0.85" />
          <stop offset="55%" stopColor="#EFF6FF" stopOpacity="0.9" />
          <stop offset="100%" stopColor="#FEF3C7" stopOpacity="0.65" />
        </linearGradient>
        <linearGradient id="archBlue" x1="110" y1="180" x2="450" y2="265" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#0B4F9C" />
          <stop offset="50%" stopColor="#1D4ED8" />
          <stop offset="100%" stopColor="#2563EB" />
        </linearGradient>
        <linearGradient id="goldArc" x1="140" y1="110" x2="420" y2="210" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#D97706" />
          <stop offset="50%" stopColor="#F59E0B" />
          <stop offset="100%" stopColor="#D97706" />
        </linearGradient>
      </defs>

      {/* Editorial backdrop halo */}
      <circle cx="280" cy="196" r="158" fill="url(#heroSkyGlow)" />
      <circle
        cx="280"
        cy="196"
        r="158"
        stroke="#1D4ED8"
        strokeOpacity="0.14"
        strokeWidth="1.5"
        strokeDasharray="6 7"
      />
      <circle
        cx="280"
        cy="196"
        r="116"
        stroke="#D97706"
        strokeOpacity="0.18"
        strokeWidth="1.2"
        strokeDasharray="4 6"
      />

      {/* Library shelf horizon */}
      <rect x="44" y="330" width="472" height="12" rx="6" fill="#CBD5E1" />
      <rect x="74" y="342" width="412" height="5" rx="2.5" fill="#E2E8F0" />

      {/* Left Book Stack — Reader Sharing Books */}
      <g>
        {/* Horizontal stack */}
        <rect x="64" y="302" width="110" height="28" rx="5" fill="#0B4F9C" />
        <rect x="74" y="310" width="70" height="4" rx="2" fill="#93C5FD" opacity="0.7" />
        <rect x="74" y="318" width="46" height="3" rx="1.5" fill="#93C5FD" opacity="0.45" />

        <rect x="72" y="274" width="96" height="26" rx="5" fill="#1D4ED8" />
        <rect x="82" y="282" width="60" height="4" rx="2" fill="#DBEAFE" opacity="0.8" />
        <rect x="150" y="274" width="10" height="26" fill="#F59E0B" opacity="0.9" />

        {/* Vertical books leaning */}
        <rect x="80" y="204" width="32" height="70" rx="4" fill="#0A2E5C" />
        <rect x="87" y="218" width="18" height="4" rx="2" fill="#93C5FD" opacity="0.65" />
        <rect x="87" y="227" width="12" height="3" rx="1.5" fill="#93C5FD" opacity="0.4" />

        <rect x="115" y="216" width="28" height="58" rx="4" fill="#D97706" />
        <rect x="121" y="228" width="16" height="3.5" rx="1.75" fill="#FEF3C7" opacity="0.8" />

        <rect x="146" y="226" width="26" height="48" rx="4" fill="#2563EB" />
        <rect x="152" y="237" width="14" height="3" rx="1.5" fill="#EFF6FF" opacity="0.85" />
      </g>

      {/* Right Book Stack — Reader Discovering Books */}
      <g>
        <rect x="386" y="302" width="110" height="28" rx="5" fill="#0A2E5C" />
        <rect x="404" y="310" width="70" height="4" rx="2" fill="#93C5FD" opacity="0.7" />
        <rect x="404" y="318" width="44" height="3" rx="1.5" fill="#93C5FD" opacity="0.45" />

        <rect x="392" y="274" width="96" height="26" rx="5" fill="#2563EB" />
        <rect x="406" y="282" width="60" height="4" rx="2" fill="#DBEAFE" opacity="0.8" />
        <rect x="398" y="274" width="10" height="26" fill="#10B981" opacity="0.85" />

        <rect x="388" y="222" width="26" height="52" rx="4" fill="#1D4ED8" />
        <rect x="394" y="234" width="14" height="3" rx="1.5" fill="#DBEAFE" opacity="0.8" />

        <rect x="417" y="208" width="30" height="66" rx="4" fill="#0B4F9C" />
        <rect x="424" y="222" width="16" height="4" rx="2" fill="#93C5FD" opacity="0.65" />

        <rect x="450" y="218" width="28" height="56" rx="4" fill="#D97706" />
        <rect x="456" y="230" width="16" height="3.5" rx="1.75" fill="#FEF3C7" opacity="0.85" />
      </g>

      {/* Architectural BookBridge Span */}
      <path
        d="M116 228 C186 138, 374 138, 444 228"
        stroke="url(#archBlue)"
        strokeWidth="10"
        strokeLinecap="round"
      />
      <path
        d="M136 244 C202 172, 358 172, 424 244"
        stroke="url(#goldArc)"
        strokeWidth="4"
        strokeLinecap="round"
        strokeDasharray="6 7"
        className="bb-bridge-dash"
      />
      {/* Bridge vertical suspension pillars */}
      <line x1="184" y1="180" x2="184" y2="328" stroke="#1D4ED8" strokeOpacity="0.22" strokeWidth="2.2" />
      <line x1="232" y1="164" x2="232" y2="328" stroke="#1D4ED8" strokeOpacity="0.18" strokeWidth="2.2" />
      <line x1="280" y1="158" x2="280" y2="328" stroke="#1D4ED8" strokeOpacity="0.26" strokeWidth="2.5" />
      <line x1="328" y1="164" x2="328" y2="328" stroke="#1D4ED8" strokeOpacity="0.18" strokeWidth="2.2" />
      <line x1="376" y1="180" x2="376" y2="328" stroke="#1D4ED8" strokeOpacity="0.22" strokeWidth="2.2" />

      {/* Bridge deck */}
      <rect x="150" y="256" width="260" height="8" rx="4" fill="#FFFFFF" stroke="#1D4ED8" strokeOpacity="0.25" strokeWidth="1.5" />

      {/* Node indicators representing connected readers */}
      <circle cx="122" cy="228" r="7" fill="#FFFFFF" stroke="#0B4F9C" strokeWidth="3.5" />
      <circle cx="438" cy="228" r="7" fill="#FFFFFF" stroke="#2563EB" strokeWidth="3.5" />

      {/* Central Floating Open Book above the bridge */}
      <g className="bb-float">
        <ellipse cx="280" cy="148" rx="48" ry="7" fill="#0B4F9C" opacity="0.14" />
        {/* Hardcover base */}
        <path
          d="M210 64 C242 56, 264 64, 280 76 C296 64, 318 56, 350 64 L356 128 C322 122, 296 127, 280 139 C264 127, 238 122, 204 128 Z"
          fill="#0B4F9C"
        />
        {/* Left & Right paper pages */}
        <path
          d="M216 68 C242 62, 262 69, 278 80 L278 133 C261 122, 241 118, 212 122 Z"
          fill="#FFFFFF"
        />
        <path
          d="M344 68 C318 62, 298 69, 282 80 L282 133 C299 122, 319 118, 348 122 Z"
          fill="#F3F1EC"
        />
        {/* Page text lines */}
        <line x1="227" y1="84" x2="264" y2="87" stroke="#0B4F9C" strokeOpacity="0.4" strokeWidth="2.8" strokeLinecap="round" />
        <line x1="227" y1="95" x2="260" y2="97" stroke="#334155" strokeOpacity="0.24" strokeWidth="2.5" strokeLinecap="round" />
        <line x1="227" y1="106" x2="255" y2="108" stroke="#334155" strokeOpacity="0.24" strokeWidth="2.5" strokeLinecap="round" />

        <line x1="296" y1="87" x2="333" y2="84" stroke="#0B4F9C" strokeOpacity="0.4" strokeWidth="2.8" strokeLinecap="round" />
        <line x1="298" y1="97" x2="331" y2="95" stroke="#334155" strokeOpacity="0.24" strokeWidth="2.5" strokeLinecap="round" />
        <line x1="300" y1="108" x2="326" y2="106" stroke="#334155" strokeOpacity="0.24" strokeWidth="2.5" strokeLinecap="round" />

        {/* Amber bookmark ribbon */}
        <path d="M304 74 L314 74 L314 148 L309 141 L304 148 Z" fill="#F59E0B" />
      </g>

      {/* Subtle floating mini book notes */}
      <g className="bb-float-slow">
        <rect
          x="128"
          y="96"
          width="34"
          height="24"
          rx="5"
          transform="rotate(-12 128 96)"
          fill="#FFFFFF"
          stroke="#1D4ED8"
          strokeOpacity="0.3"
          strokeWidth="1.8"
        />
        <line x1="136" y1="105" x2="152" y2="102" stroke="#F59E0B" strokeWidth="2.4" strokeLinecap="round" />
        <line x1="137" y1="112" x2="149" y2="110" stroke="#1D4ED8" strokeOpacity="0.35" strokeWidth="2" strokeLinecap="round" />
      </g>

      <g className="bb-float-slow">
        <rect
          x="402"
          y="88"
          width="36"
          height="26"
          rx="5"
          transform="rotate(11 402 88)"
          fill="#FFFFFF"
          stroke="#1D4ED8"
          strokeOpacity="0.3"
          strokeWidth="1.8"
        />
        <line x1="409" y1="98" x2="429" y2="102" stroke="#1D4ED8" strokeOpacity="0.55" strokeWidth="2.4" strokeLinecap="round" />
        <line x1="408" y1="105" x2="423" y2="108" stroke="#10B981" strokeOpacity="0.65" strokeWidth="2" strokeLinecap="round" />
      </g>

      {/* Sparkle star */}
      <path
        d="M280 28 L283 36 L291 39 L283 42 L280 50 L277 42 L269 39 L277 36 Z"
        fill="#F59E0B"
        opacity="0.8"
      />
    </svg>
  );
}

export function MissionBridgeIllustration({ className = '' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 460 340"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      role="img"
      aria-label="Illustration of readers passing books across a bridge for their next chapter"
    >
      <rect x="20" y="20" width="420" height="300" rx="28" fill="#EFF6FF" />
      <circle cx="230" cy="165" r="108" fill="#FFFFFF" />
      <circle cx="230" cy="165" r="108" stroke="#DBEAFE" strokeWidth="2" />

      {/* Bridge path */}
      <path d="M74 236 C150 166, 310 166, 386 236" stroke="#0B4F9C" strokeWidth="8" strokeLinecap="round" />
      <path d="M96 248 C164 190, 296 190, 364 248" stroke="#F59E0B" strokeWidth="3.5" strokeLinecap="round" strokeDasharray="5 6" />

      {/* Left reader silhouette */}
      <circle cx="116" cy="164" r="18" fill="#0B4F9C" />
      <path d="M88 228 C88 198, 144 198, 144 228 Z" fill="#1D4ED8" />

      {/* Right reader silhouette */}
      <circle cx="344" cy="164" r="18" fill="#2563EB" />
      <path d="M316 228 C316 198, 372 198, 372 228 Z" fill="#0A2E5C" />

      {/* Book moving along the bridge */}
      <g className="bb-float">
        <rect x="198" y="122" width="64" height="48" rx="8" fill="#0B4F9C" />
        <rect x="206" y="128" width="48" height="36" rx="4" fill="#FFFFFF" />
        <line x1="215" y1="140" x2="245" y2="140" stroke="#1D4ED8" strokeWidth="3" strokeLinecap="round" />
        <line x1="215" y1="149" x2="238" y2="149" stroke="#94A3B8" strokeWidth="2.5" strokeLinecap="round" />
        <path d="M238 128 L245 128 L245 162 L241.5 158 L238 162 Z" fill="#F59E0B" />
      </g>

      {/* Directional dots */}
      <circle cx="164" cy="164" r="4" fill="#F59E0B" />
      <circle cx="179" cy="154" r="3" fill="#2563EB" opacity="0.6" />
      <circle cx="281" cy="154" r="3" fill="#2563EB" opacity="0.6" />
      <circle cx="296" cy="164" r="4" fill="#F59E0B" />

      {/* Shelf base */}
      <rect x="64" y="256" width="332" height="10" rx="5" fill="#CBD5E1" />
    </svg>
  );
}

export function BridgeWatermark({ className = '' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 600 260"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <circle cx="460" cy="130" r="110" stroke="#FFFFFF" strokeOpacity="0.1" strokeWidth="1.5" strokeDasharray="6 6" />
      <path d="M60 220 C180 95, 420 95, 540 220" stroke="#93C5FD" strokeOpacity="0.18" strokeWidth="6" strokeLinecap="round" />
      <path d="M95 236 C200 132, 400 132, 505 236" stroke="#FCD34D" strokeOpacity="0.2" strokeWidth="3" strokeLinecap="round" strokeDasharray="6 7" />
      <rect x="86" y="176" width="28" height="62" rx="4" fill="#FFFFFF" fillOpacity="0.08" />
      <rect x="486" y="168" width="30" height="70" rx="4" fill="#FFFFFF" fillOpacity="0.08" />
    </svg>
  );
}
