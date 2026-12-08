export function ScenicBanner({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 1200 280"
      preserveAspectRatio="xMidYMax slice"
      className={className}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="scenic-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#CDEFD7" />
          <stop offset="55%" stopColor="#E4F5EA" />
          <stop offset="100%" stopColor="#E5F2FC" />
        </linearGradient>
        <linearGradient id="scenic-road" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#0B3D45" />
          <stop offset="100%" stopColor="#10605A" />
        </linearGradient>
      </defs>
      <rect width="1200" height="280" fill="url(#scenic-sky)" />
      <circle cx="980" cy="66" r="40" fill="#FFF6E4" opacity="0.9" />
      <circle cx="980" cy="66" r="58" fill="#FFF6E4" opacity="0.25" />
      <path d="M0 176 C 140 128, 250 154, 350 170 C 470 190, 540 138, 690 150 C 840 162, 930 120, 1080 146 C 1140 156, 1180 148, 1200 154 L1200 280 L0 280 Z" fill="#8DC8F0" opacity="0.38" />
      <path d="M0 206 C 130 172, 250 196, 380 202 C 520 208, 610 168, 760 182 C 890 194, 1010 170, 1200 194 L1200 280 L0 280 Z" fill="#0B3D45" opacity="0.16" />
      <path d="M0 236 C 180 210, 340 226, 520 230 C 700 234, 820 210, 1000 220 C 1090 225, 1150 218, 1200 224 L1200 280 L0 280 Z" fill="#0B3D45" opacity="0.26" />

      {/* trees */}
      <g fill="#064E4A" opacity="0.55">
        <path d="M120 226 L134 186 L148 226 Z" />
        <path d="M104 232 L134 198 L164 232 Z" />
        <path d="M300 214 L314 174 L328 214 Z" />
        <path d="M284 220 L314 186 L344 220 Z" />
        <path d="M1040 226 L1054 186 L1068 226 Z" />
        <path d="M1024 232 L1054 198 L1084 232 Z" />
      </g>

      {/* road */}
      <path d="M760 280 C 820 246, 900 230, 1040 224 L1200 224 L1200 280 Z" fill="url(#scenic-road)" />
      <path d="M856 280 C 900 256, 960 240, 1070 234" stroke="#CDEFD7" strokeWidth="4" strokeDasharray="16 14" opacity="0.55" fill="none" />

      {/* small car on the road */}
      <g transform="translate(905 208) scale(0.72)">
        <ellipse cx="80" cy="64" rx="62" ry="6" fill="#064E4A" opacity="0.25" />
        <path
          d="M20 52 L24 36 C26 30 32 27 38 26 L58 23 C68 16 78 14 90 14 L108 14 C118 14 125 17 132 23 L146 29 C154 32 158 38 158 44 L158 49 C158 52 156 54 153 54 L145 54 C143 46 137 41 129 41 C121 41 114 46 112 54 L76 54 C74 46 68 41 60 41 C52 41 46 46 44 54 L25 54 C22 54 20 52 20 52 Z"
          fill="#0B3D45"
        />
        <path d="M64 24 L76 18 L96 18 L102 24 Z" fill="#8DC8F0" />
        <path d="M108 24 L122 28 L133 36 L107 36 Z" fill="#8DC8F0" opacity="0.8" />
        <circle cx="60" cy="54" r="8" fill="#142D3D" />
        <circle cx="60" cy="54" r="3" fill="#E5F2FC" />
        <circle cx="129" cy="54" r="8" fill="#142D3D" />
        <circle cx="129" cy="54" r="3" fill="#E5F2FC" />
      </g>
    </svg>
  );
}
