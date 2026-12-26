import type { PlaceType } from "@/lib/types";

/**
 * Original lightweight SVG heritage artwork.
 * Kept decorative (aria-hidden) behind empty areas, never behind readable text.
 */
export function CompassLogo({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 48 48"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <circle cx="24" cy="24" r="20" stroke="#E2B04A" strokeWidth="2" />
      <circle cx="24" cy="24" r="15" stroke="#E2B04A" strokeOpacity="0.45" strokeWidth="1" />
      <path
        d="M24 8L28 20L40 24L28 28L24 40L20 28L8 24L20 20L24 8Z"
        fill="#E2B04A"
      />
      <circle cx="24" cy="24" r="3" fill="#6B1420" />
    </svg>
  );
}

export function SidebarArchTop({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 240 28"
      fill="none"
      preserveAspectRatio="none"
      aria-hidden="true"
      className={className}
    >
      <path
        d="M0 28V16C34 16 48 10 74 10C96 10 108 2 120 2C132 2 144 10 166 10C192 10 206 16 240 16V28H0Z"
        fill="#6B1420"
      />
      <path
        d="M0 16C34 16 48 10 74 10C96 10 108 2 120 2C132 2 144 10 166 10C192 10 206 16 240 16"
        stroke="#E2B04A"
        strokeWidth="1.5"
      />
    </svg>
  );
}

export function PalaceLineArt({
  className,
  stroke = "#E2B04A",
}: {
  className?: string;
  stroke?: string;
}) {
  return (
    <svg
      viewBox="0 0 320 96"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <path
        d="M8 92H312M28 92V62H56V92M64 92V48H104V92M112 92V34C112 24 140 14 160 8C180 14 208 24 208 34V92M216 92V48H256V92M264 92V62H292V92"
        stroke={stroke}
        strokeWidth="1.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M42 62C42 54 42 50 42 46M84 48V38C84 34 80 31 84 28M160 8V2M236 48V38M278 62V46"
        stroke={stroke}
        strokeWidth="1.2"
        strokeLinecap="round"
      />
      <path
        d="M140 92V68C140 58 150 52 160 48C170 52 180 58 180 68V92M76 92V70C76 64 80 61 84 59C88 61 92 64 92 70V92M228 92V70C228 64 232 61 236 59C240 61 244 64 244 70V92"
        stroke={stroke}
        strokeWidth="1.3"
        strokeLinecap="round"
      />
      <circle cx="84" cy="40" r="6" stroke={stroke} strokeWidth="1.2" />
      <circle cx="236" cy="40" r="6" stroke={stroke} strokeWidth="1.2" />
      <path
        d="M126 36C136 22 148 16 160 12C172 16 184 22 194 36"
        stroke={stroke}
        strokeOpacity="0.55"
        strokeWidth="1.1"
      />
    </svg>
  );
}

/**
 * Illustrated heritage card artwork for demo places (avoids fake stock photos
 * or uncredited third-party photography).
 */
export function PlaceCardIllustration({
  type,
  className,
}: {
  type: PlaceType;
  className?: string;
}) {
  const palette: Record<PlaceType, { bg: string; arch: string; accent: string }> = {
    wifi: { bg: "#F4E4C3", arch: "#6B1420", accent: "#E2B04A" },
    doctor: { bg: "#E4EFE9", arch: "#1F4D3A", accent: "#E2B04A" },
    charging: { bg: "#F6E7C8", arch: "#6B1420", accent: "#1F4D3A" },
    access: { bg: "#EAE8DF", arch: "#1F4D3A", accent: "#6B1420" },
    hospital: { bg: "#E4EFE9", arch: "#1F4D3A", accent: "#6B1420" },
    cafe: { bg: "#F4E4C3", arch: "#6B1420", accent: "#E2B04A" },
    stay: { bg: "#F2E2CC", arch: "#6B1420", accent: "#1F4D3A" },
    transit: { bg: "#EDE4D4", arch: "#2B1A14", accent: "#E2B04A" },
  };
  const colors = palette[type];

  return (
    <svg
      viewBox="0 0 280 156"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <rect width="280" height="156" fill={colors.bg} />
      <path
        d="M0 124H280"
        stroke={colors.accent}
        strokeOpacity="0.5"
        strokeWidth="1.5"
      />
      <path
        d="M84 156V78C84 54 114 40 140 30C166 40 196 54 196 78V156"
        fill="#FFF8EA"
        stroke={colors.arch}
        strokeWidth="1.5"
      />
      <path
        d="M96 156V84C96 66 120 54 140 46C160 54 184 66 184 84V156"
        stroke={colors.accent}
        strokeWidth="1.2"
        strokeDasharray="3 3"
      />
      <circle cx="140" cy="86" r="18" fill={colors.bg} stroke={colors.arch} strokeWidth="1.4" />
      <path
        d="M28 156V102C28 92 40 84 52 80C64 84 76 92 76 102V156M204 156V102C204 92 216 84 228 80C240 84 252 92 252 102V156"
        stroke={colors.arch}
        strokeOpacity="0.35"
        strokeWidth="1.2"
      />
      <path
        d="M128 86H152M140 74V98"
        stroke={type === "doctor" || type === "hospital" ? colors.arch : "none"}
        strokeWidth="3"
        strokeLinecap="round"
      />
      {type === "wifi" || type === "cafe" ? (
        <path
          d="M130 92C134 86 146 86 150 92M134 97C137 94 143 94 146 97M140 101H140.01"
          stroke={colors.arch}
          strokeWidth="2.2"
          strokeLinecap="round"
        />
      ) : null}
      {type === "charging" ? (
        <path
          d="M142 74L132 88H141L138 99L148 84H139L142 74Z"
          fill={colors.accent}
          stroke={colors.arch}
          strokeWidth="1.5"
          strokeLinejoin="round"
        />
      ) : null}
      {type === "access" ? (
        <path
          d="M133 93L140 80L147 93M130 96H150"
          stroke={colors.arch}
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      ) : null}
    </svg>
  );
}
