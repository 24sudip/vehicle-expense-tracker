type VehicleKind = "CAR" | "SUV" | "MOTORCYCLE" | "SCOOTER" | "PICKUP" | "VAN" | "OTHER";

const GRADIENTS: Record<string, { from: string; to: string; body: string; accent: string }> = {
  SEDAN: { from: "#E5F2FC", to: "#CFE7F8", body: "#0B3D45", accent: "#8DC8F0" },
  SUV: { from: "#E4F5EA", to: "#D2EFDC", body: "#0B3D45", accent: "#7FD9A4" },
  MOTORCYCLE: { from: "#FFF0E1", to: "#FBE3CA", body: "#142D3D", accent: "#F6B77A" },
  SCOOTER: { from: "#F0E8FC", to: "#E5D9FA", body: "#142D3D", accent: "#C4A9EF" },
};

export function VehicleIllustration({
  kind = "CAR",
  className,
}: {
  kind?: VehicleKind | string;
  className?: string;
}) {
  const resolved =
    kind === "SUV" || kind === "PICKUP" || kind === "VAN"
      ? "SUV"
      : kind === "MOTORCYCLE" || kind === "SCOOTER"
        ? kind
        : "SEDAN";
  const palette = GRADIENTS[resolved] ?? GRADIENTS.SEDAN;
  const id = `veh-${resolved.toLowerCase()}`;

  return (
    <svg
      viewBox="0 0 320 150"
      className={className}
      role="img"
      aria-label={`${resolved.toLowerCase()} illustration`}
      preserveAspectRatio="xMidYMid slice"
    >
      <defs>
        <linearGradient id={`${id}-bg`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={palette.from} />
          <stop offset="100%" stopColor={palette.to} />
        </linearGradient>
        <linearGradient id={`${id}-body`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={palette.body} />
          <stop offset="100%" stopColor="#0B3D45" />
        </linearGradient>
      </defs>

      <rect width="320" height="150" fill={`url(#${id}-bg)`} />

      {/* distant hills */}
      <path d="M0 104 C 42 82, 78 92, 118 100 C 160 108, 190 84, 232 92 C 268 99, 292 90, 320 100 L320 150 L0 150 Z" fill="#ffffff" opacity="0.35" />
      <path d="M0 120 C 60 104, 110 118, 170 116 C 228 114, 262 102, 320 114 L320 150 L0 150 Z" fill="#ffffff" opacity="0.45" />

      {/* sun */}
      <circle cx="262" cy="42" r="18" fill={palette.accent} opacity="0.55" />
      <circle cx="262" cy="42" r="11" fill="#ffffff" opacity="0.75" />

      {resolved === "SEDAN" && (
        <g transform="translate(0 6)">
          <ellipse cx="160" cy="126" rx="104" ry="8" fill="#142D3D" opacity="0.13" />
          <path
            d="M66 106 L72 88 C74 82 80 78 87 77 L119 72 C132 62 146 58 162 58 L196 58 C210 58 221 62 231 71 L253 79 C264 83 270 91 271 100 L272 108 C272 112 269 115 265 115 L248 115 C245 103 235 95 222 95 C209 95 199 103 196 115 L124 115 C121 103 111 95 98 95 C85 95 75 103 72 115 L66 115 C62 115 59 112 59 108 Z"
            fill={`url(#${id}-body)`}
          />
          <path d="M126 74 L150 63 L183 63 L193 74 Z" fill={palette.accent} opacity="0.9" />
          <path d="M199 74 L215 78 L230 88 L193 88 L193 74 Z" fill={palette.accent} opacity="0.7" />
          <circle cx="98" cy="113" r="13" fill="#142D3D" />
          <circle cx="98" cy="113" r="6" fill="#D7E4EC" />
          <circle cx="222" cy="113" r="13" fill="#142D3D" />
          <circle cx="222" cy="113" r="6" fill="#D7E4EC" />
          <rect x="266" y="96" width="6" height="7" rx="2" fill="#FFF0E1" />
        </g>
      )}

      {resolved === "SUV" && (
        <g transform="translate(0 2)">
          <ellipse cx="160" cy="127" rx="102" ry="8" fill="#142D3D" opacity="0.13" />
          <path
            d="M68 108 L72 78 C73 69 80 63 89 62 L118 60 C124 46 137 40 155 40 L191 40 C208 40 219 45 228 56 L246 66 C260 72 267 82 269 95 L270 108 C270 112 267 115 263 115 L248 115 C245 102 235 94 222 94 C209 94 199 102 196 115 L124 115 C121 102 111 94 98 94 C85 94 75 102 72 115 L68 115 C64 115 61 112 61 108 Z"
            fill={`url(#${id}-body)`}
          />
          <path d="M124 57 L132 47 L154 45 L154 57 Z" fill={palette.accent} opacity="0.9" />
          <path d="M161 45 L190 45 L211 57 L161 57 Z" fill={palette.accent} opacity="0.75" />
          <rect x="64" y="80" width="6" height="10" rx="2" fill="#FFF0E1" />
          <circle cx="98" cy="113" r="14" fill="#142D3D" />
          <circle cx="98" cy="113" r="6" fill="#D7E4EC" />
          <circle cx="222" cy="113" r="14" fill="#142D3D" />
          <circle cx="222" cy="113" r="6" fill="#D7E4EC" />
        </g>
      )}

      {resolved === "MOTORCYCLE" && (
        <g transform="translate(0 4)">
          <ellipse cx="160" cy="126" rx="86" ry="7" fill="#142D3D" opacity="0.13" />
          <circle cx="108" cy="108" r="18" fill="none" stroke="#142D3D" strokeWidth="6" />
          <circle cx="214" cy="108" r="18" fill="none" stroke="#142D3D" strokeWidth="6" />
          <path d="M108 108 L132 80 L172 80 L192 98" fill="none" stroke={palette.body} strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M132 80 L150 108 L192 108" fill="none" stroke={palette.body} strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M168 80 L188 64 L206 66" fill="none" stroke={palette.body} strokeWidth="6" strokeLinecap="round" />
          <path d="M139 72 C150 64 165 62 178 68 L176 80 L146 80 Z" fill={palette.accent} />
          <rect x="118" y="100" width="24" height="8" rx="4" fill={palette.accent} opacity="0.9" />
          <circle cx="206" cy="66" r="4" fill="#FFF0E1" />
        </g>
      )}

      {resolved === "SCOOTER" && (
        <g transform="translate(0 4)">
          <ellipse cx="160" cy="126" rx="82" ry="7" fill="#142D3D" opacity="0.13" />
          <circle cx="112" cy="110" r="16" fill="none" stroke="#142D3D" strokeWidth="6" />
          <circle cx="210" cy="110" r="16" fill="none" stroke="#142D3D" strokeWidth="6" />
          <path d="M112 110 L128 86 L168 86 L188 104 L210 110" fill="none" stroke={palette.body} strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M150 86 L150 108 L190 104" fill="none" stroke={palette.body} strokeWidth="6" strokeLinecap="round" />
          <path d="M168 86 L176 66 L194 64" fill="none" stroke={palette.body} strokeWidth="6" strokeLinecap="round" />
          <path d="M138 78 C154 70 172 72 182 80 L180 88 L140 88 Z" fill={palette.accent} />
          <rect x="118" y="102" width="34" height="8" rx="4" fill={palette.accent} opacity="0.9" />
          <circle cx="196" cy="64" r="4" fill="#FFF0E1" />
        </g>
      )}

      {/* foreground road */}
      <rect y="132" width="320" height="18" fill="#142D3D" opacity="0.08" />
      <path d="M20 141 L300 141" stroke="#ffffff" strokeWidth="2" strokeDasharray="12 10" opacity="0.7" />
    </svg>
  );
}
