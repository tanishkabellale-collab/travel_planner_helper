"use client";

import type { StateThemeId } from "@/themes";
import { useTravelerlyTheme } from "./theme-provider";

const SNOW_FLAKES = [
  { cx: 45, r: 2.2, delay: "0s", dur: "10s" },
  { cx: 110, r: 1.8, delay: "-2s", dur: "12s" },
  { cx: 180, r: 2.4, delay: "-5s", dur: "11s" },
  { cx: 255, r: 1.6, delay: "-1s", dur: "13s" },
  { cx: 330, r: 2.2, delay: "-6s", dur: "9.5s" },
  { cx: 410, r: 1.9, delay: "-3s", dur: "12.5s" },
  { cx: 490, r: 2.3, delay: "-7s", dur: "10.5s" },
  { cx: 560, r: 1.7, delay: "-4s", dur: "14s" },
  { cx: 640, r: 2.1, delay: "-2.5s", dur: "11.5s" },
  { cx: 715, r: 2.0, delay: "-6.5s", dur: "10s" },
  { cx: 790, r: 1.8, delay: "-1.5s", dur: "13.5s" },
  { cx: 870, r: 2.2, delay: "-4.5s", dur: "11s" },
];

/**
 * Original decorative SVG artwork per Indian state theme.
 * Kept strictly behind empty space (never behind readable text) and paused
 * when reduced motion is active, the off switch is toggled, or the tab is hidden.
 */
export function StateThemeArt({
  themeId,
  className = "h-[160px] w-full",
}: {
  themeId?: StateThemeId;
  className?: string;
}) {
  const ctx = useTravelerlyTheme();
  const activeId = themeId ?? ctx.themeId;
  const animateClass = ctx.shouldAnimate ? "theme-art-animate" : "theme-art-still";

  if (activeId === "rajasthan") {
    return (
      <svg
        viewBox="0 0 920 180"
        fill="none"
        aria-hidden="true"
        className={`${className} ${animateClass}`}
      >
        {/* Soft sun */}
        <circle cx="760" cy="48" r="28" fill="#F5D08A" fillOpacity="0.6" />
        {/* Hawa Mahal minimalist silhouette */}
        <path
          d="M520 140V84H550V70H582V58H620V70H652V84H682V140"
          stroke="#7A231D"
          strokeOpacity="0.35"
          strokeWidth="1.6"
          fill="#FFF7E6"
          fillOpacity="0.55"
        />
        <path
          d="M560 96V106M580 96V106M600 96V106M620 96V106M640 96V106M540 116V128M560 116V128M580 116V128M600 116V128M620 116V128M640 116V128M660 116V128"
          stroke="#7A231D"
          strokeOpacity="0.35"
          strokeWidth="1.5"
        />
        {/* Dunes */}
        <path
          d="M0 144C140 112 280 158 460 132C640 106 780 148 920 122V180H0V144Z"
          fill="#EBC886"
          fillOpacity="0.45"
        />
        <path
          d="M0 158C200 134 380 168 620 142C760 128 850 152 920 146V180H0V158Z"
          fill="#D9A654"
          fillOpacity="0.32"
        />
        {/* Walking camel (slow 26s loop via CSS transform) */}
        <g className="travelerly-camel">
          <path
            d="M120 136C122 128 128 124 134 128C138 122 146 122 150 130L158 120C160 116 164 116 166 120L170 124H162L156 138L154 152H150L151 140L138 140L139 152H135L134 140L124 140L122 152H118L120 136Z"
            fill="#7A231D"
            fillOpacity="0.72"
          />
        </g>
      </svg>
    );
  }

  if (activeId === "maharashtra") {
    return (
      <svg
        viewBox="0 0 920 180"
        fill="none"
        aria-hidden="true"
        className={`${className} ${animateClass}`}
      >
        {/* Western Ghats & hill forts */}
        <path
          d="M0 155L130 96L190 108L255 68L310 68L332 92L420 130L560 88L650 56L720 56L744 82L850 126L920 104V180H0V155Z"
          fill="#6B1420"
          fillOpacity="0.14"
        />
        <path
          d="M255 68H310V58H264V68ZM650 56H720V44H660V56Z"
          fill="#6B1420"
          fillOpacity="0.28"
        />
        <path
          d="M0 162C180 128 360 164 560 138C740 114 840 144 920 136V180H0V162Z"
          fill="#1D4C37"
          fillOpacity="0.18"
        />
        {/* Drifting monsoon clouds (5 elements <= 20) */}
        <g className="travelerly-clouds" fill="#FFF9EE" fillOpacity="0.88" stroke="#D8BA87" strokeWidth="1">
          <path d="M90 54C90 44 102 38 114 42C120 30 142 30 148 44C160 44 166 52 162 60H94C90 60 90 58 90 54Z" />
          <path d="M360 42C360 34 370 28 380 32C386 22 404 22 410 34C420 34 424 40 420 48H364Z" />
          <path d="M700 46C700 36 712 30 726 34C732 22 752 24 758 36C770 36 774 44 770 52H704Z" />
        </g>
      </svg>
    );
  }

  if (activeId === "kerala") {
    return (
      <svg
        viewBox="0 0 920 180"
        fill="none"
        aria-hidden="true"
        className={`${className} ${animateClass}`}
      >
        {/* Palms left and right */}
        <path d="M84 160C88 118 96 90 108 64" stroke="#1F4D3A" strokeOpacity="0.45" strokeWidth="4" strokeLinecap="round" />
        <path d="M108 64C86 52 68 58 58 72M108 64C98 44 118 34 134 44M108 64C128 54 148 64 152 80" stroke="#1F4D3A" strokeOpacity="0.55" strokeWidth="3" strokeLinecap="round" />
        <path d="M826 162C822 122 814 96 802 72" stroke="#1F4D3A" strokeOpacity="0.45" strokeWidth="4" strokeLinecap="round" />
        <path d="M802 72C782 62 764 70 756 84M802 72C808 50 830 44 844 58M802 72C824 68 842 78 848 94" stroke="#1F4D3A" strokeOpacity="0.55" strokeWidth="3" strokeLinecap="round" />
        {/* Backwaters */}
        <path d="M0 132H920V180H0V132Z" fill="#1F4D3A" fillOpacity="0.16" />
        <path d="M60 150H220M340 162H560M680 146H820" stroke="#1F4D3A" strokeOpacity="0.25" strokeWidth="1.5" strokeLinecap="round" />
        {/* Gliding houseboat (slow 28s loop) */}
        <g className="travelerly-boat">
          <path d="M260 136C274 146 334 146 348 136L342 128H266L260 136Z" fill="#593A28" fillOpacity="0.8" />
          <path d="M276 128C280 108 328 108 332 128H276Z" fill="#DEC15B" fillOpacity="0.85" stroke="#1F4D3A" strokeWidth="1.4" />
        </g>
      </svg>
    );
  }

  if (activeId === "himachal") {
    return (
      <svg
        viewBox="0 0 920 180"
        fill="none"
        aria-hidden="true"
        className={`${className} ${animateClass}`}
      >
        {/* Snow peaks */}
        <path d="M0 165L160 64L290 145L450 42L600 132L745 58L920 158V180H0V165Z" fill="#274156" fillOpacity="0.18" />
        <path d="M160 64L124 94L154 90L174 100L192 84L160 64ZM450 42L402 82L436 74L464 88L494 72L450 42ZM745 58L706 88L736 82L758 94L782 80L745 58Z" fill="#FFFFFF" fillOpacity="0.88" />
        {/* Light snowfall (12 elements <= 20) */}
        <g className="travelerly-snow">
          {SNOW_FLAKES.map((flake, i) => (
            <circle
              key={flake.cx}
              cx={flake.cx}
              cy={18 + (i % 3) * 20}
              r={flake.r}
              fill="#FFFFFF"
              fillOpacity="0.92"
              style={{
                animationDelay: flake.delay,
                animationDuration: flake.dur,
              }}
            />
          ))}
        </g>
      </svg>
    );
  }

  // Default heritage theme
  return (
    <svg
      viewBox="0 0 920 160"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <path
        d="M40 150H880M120 150V108C120 82 162 66 196 56C230 66 272 82 272 108V150M360 150V90C360 56 418 32 460 18C502 32 560 56 560 90V150M648 150V108C648 82 690 66 724 56C758 66 800 82 800 108V150"
        stroke="#DDC08A"
        strokeWidth="1.5"
      />
      <path
        d="M398 150V106C398 86 432 70 460 58C488 70 522 86 522 106V150"
        stroke="#E2B04A"
        strokeOpacity="0.7"
        strokeWidth="1.4"
        strokeDasharray="4 4"
      />
    </svg>
  );
}
