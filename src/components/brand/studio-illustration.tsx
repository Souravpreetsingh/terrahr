export function StudioIllustration({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 640 360"
      role="img"
      aria-label="A warm studio lounge with plants, a reading chair and morning light"
      className={className}
      xmlns="http://www.w3.org/2000/svg"
    >
      <rect width="640" height="360" fill="#f1eadf" />
      {/* window light */}
      <rect x="72" y="28" width="250" height="210" rx="120" fill="#f8e6bd" opacity="0.85" />
      <rect x="92" y="46" width="210" height="176" rx="100" fill="#fbf3e2" />
      <path d="M112 220 L112 70 Q112 52 130 52 L282 52 Q300 52 300 70 L300 220 Z" fill="#e8dcc8" opacity="0.45" />
      <g stroke="#cbbfa9" strokeWidth="3" opacity="0.7">
        <line x1="197" y1="52" x2="197" y2="220" />
        <line x1="112" y1="136" x2="300" y2="136" />
      </g>
      {/* warm sun */}
      <circle cx="248" cy="98" r="26" fill="#dcc48e" opacity="0.8" />

      {/* wall art */}
      <rect x="404" y="54" width="94" height="118" rx="10" fill="#fbf7ef" stroke="#d4ccbf" />
      <path d="M424 148 C424 118 442 104 452 92 C462 104 480 118 480 148 Z" fill="#78a886" opacity="0.75" />
      <circle cx="452" cy="84" r="12" fill="#c4a66a" />
      <rect x="508" y="76" width="58" height="74" rx="8" fill="#fbf7ef" stroke="#d4ccbf" />
      <path d="M520 132 C524 112 532 108 537 100 C542 108 550 112 554 132 Z" fill="#8a6f47" opacity="0.6" />

      {/* rug */}
      <ellipse cx="350" cy="314" rx="218" ry="28" fill="#e6d8bf" />
      <ellipse cx="350" cy="314" rx="170" ry="18" fill="#efe4cf" />

      {/* plant left */}
      <path d="M54 260 L96 260 L90 340 L60 340 Z" fill="#8a6f47" />
      <path d="M75 260 C50 232 48 204 66 186 C84 204 84 234 75 260 Z" fill="#5d6b3f" />
      <path d="M75 260 C100 232 102 204 84 186 C66 204 66 234 75 260 Z" fill="#6b7f4e" />
      <path d="M75 260 C68 220 70 196 75 178 C80 196 82 220 75 260 Z" fill="#4a7c59" />

      {/* armchair */}
      <path d="M468 236 C500 236 522 258 522 290 L522 330 L470 330 L470 300 C452 292 444 278 444 262 C444 248 454 236 468 236 Z" fill="#b98d63" />
      <path d="M470 250 C488 250 502 264 502 284 L502 330 L474 330 L474 296 C464 288 458 276 458 266 C458 256 462 250 470 250 Z" fill="#c9a175" />
      <rect x="522" y="294" width="34" height="36" rx="14" fill="#a97a52" />
      <rect x="444" y="322" width="24" height="8" rx="4" fill="#6b5a45" />
      <rect x="540" y="322" width="24" height="8" rx="4" fill="#6b5a45" />

      {/* coffee table + laptop */}
      <rect x="236" y="272" width="168" height="10" rx="5" fill="#8a6f47" />
      <rect x="248" y="282" width="8" height="34" fill="#8a6f47" />
      <rect x="382" y="282" width="8" height="34" fill="#8a6f47" />
      <path d="M282 272 L310 222 L360 222 L370 272 Z" fill="#3f4a3f" opacity="0.92" />
      <rect x="314" y="228" width="44" height="34" rx="3" fill="#f0ece4" />
      <rect x="324" y="236" width="24" height="3" rx="1.5" fill="#b7c6b8" />
      <rect x="324" y="244" width="18" height="3" rx="1.5" fill="#b7c6b8" />
      <rect x="324" y="252" width="22" height="3" rx="1.5" fill="#d8cdb9" />
      <circle cx="402" cy="266" r="9" fill="#fbf7ef" stroke="#d4ccbf" />
      <circle cx="352" cy="264" r="7" fill="#b98d63" />

      {/* hanging lamp */}
      <line x1="566" y1="0" x2="566" y2="66" stroke="#a99a84" strokeWidth="2" />
      <path d="M540 96 Q566 58 592 96 Z" fill="#c4a66a" />
      <ellipse cx="566" cy="96" rx="26" ry="5" fill="#705c30" opacity="0.35" />

      {/* books on floor */}
      <rect x="140" y="318" width="52" height="8" rx="3" fill="#8a5e4b" />
      <rect x="146" y="310" width="44" height="8" rx="3" fill="#5d6b3f" />
      <rect x="152" y="302" width="34" height="8" rx="3" fill="#c4a66a" />

      {/* light wash */}
      <path d="M0 0 H640 V360 H0 Z" fill="url(#warm)" opacity="0.25" />
      <defs>
        <linearGradient id="warm" x1="0" y1="0" x2="640" y2="360" gradientUnits="userSpaceOnUse">
          <stop stopColor="#faf6f0" stopOpacity="0" />
          <stop offset="1" stopColor="#f8e0a8" />
        </linearGradient>
      </defs>
    </svg>
  );
}
