import Link from "next/link";
import { ArrowLeft, ExternalLink } from "lucide-react";

export const metadata = {
  title: "Credits & Licences",
  description: "Image, map, open data, and open-source software credits for Travelerly.",
};

export default function CreditsPage() {
  return (
    <div className="mx-auto max-w-[900px] px-4 py-8 lg:px-8 space-y-6">
      <Link
        href="/"
        className="inline-flex min-h-[44px] items-center gap-2 text-[15px] font-semibold text-[var(--maroon)] underline underline-offset-2"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        Back to Home
      </Link>

      <header className="space-y-2">
        <h1 className="font-heading text-[38px] font-bold leading-tight text-[var(--maroon)]">
          Credits &amp; Licences
        </h1>
        <p className="text-[16px] text-[var(--ink-muted)]">
          Every external photo, map tile provider, dataset, and design skill used
          by Travelerly is credited here with its licence and source page.
        </p>
      </header>

      <section className="rounded-[16px] border border-[var(--border)] bg-[var(--card)] p-6 space-y-3">
        <h2 className="font-heading text-[26px] font-bold text-[var(--maroon)]">
          Landmark photographs
        </h2>
        <ul className="space-y-3 text-[15px]">
          <li>
            <strong>Aga Khan Palace, Pune</strong> (`public/images/aga-khan-palace.webp`) —
            Khushroo Cooper · <strong>CC BY-SA 2.0</strong> ·{" "}
            <a
              href="https://commons.wikimedia.org/wiki/File:Pune_Palace.jpg"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 underline text-[var(--maroon)]"
            >
              Wikimedia Commons <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
            </a>
          </li>
          <li>
            <strong>Shaniwar Wada, Pune</strong> (`public/images/shaniwar-wada.webp`) —
            Pragya Sharan · <strong>CC BY-SA 4.0</strong> ·{" "}
            <a
              href="https://commons.wikimedia.org/wiki/File:Shaniwar_Wada,_Poone_01.jpg"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 underline text-[var(--maroon)]"
            >
              Wikimedia Commons <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
            </a>
          </li>
        </ul>
      </section>

      <section className="rounded-[16px] border border-[var(--border)] bg-[var(--card)] p-6 space-y-3">
        <h2 className="font-heading text-[26px] font-bold text-[var(--maroon)]">
          Maps &amp; Open Data
        </h2>
        <ul className="space-y-2 text-[15px]">
          <li>
            <strong>OpenFreeMap</strong> (Liberty style) — OpenFreeMap © OpenMapTiles ·
            Data © OpenStreetMap contributors.
          </li>
          <li>
            <strong>OpenStreetMap Pune Places</strong> — © OpenStreetMap contributors
            under the <strong>ODbL</strong> licence. Imported records carry direct
            OpenStreetMap links and stay <em>Needs verification</em> until checked.
          </li>
        </ul>
      </section>

      <section className="rounded-[16px] border border-[var(--border)] bg-[var(--card)] p-6 space-y-3">
        <h2 className="font-heading text-[26px] font-bold text-[var(--maroon)]">
          Skills &amp; Open-Source Libraries
        </h2>
        <ul className="space-y-2 text-[15px]">
          <li>
            <strong>unslop</strong> by Damir Sokolovsky (
            <a
              href="https://github.com/heydamir/unslop"
              target="_blank"
              rel="noopener noreferrer"
              className="underline text-[var(--maroon)]"
            >
              heydamir/unslop
            </a>
            ) — <strong>CC BY 4.0</strong>.
          </li>
          <li>
            Next.js, React, Anime.js, Motion, Three.js / React Three Fiber / Drei,
            Radix UI, Supabase JS/SSR, Zod (MIT); Lucide (ISC); MapLibre GL
            (BSD-3-Clause); sharp (Apache-2.0).
          </li>
        </ul>
      </section>
    </div>
  );
}
