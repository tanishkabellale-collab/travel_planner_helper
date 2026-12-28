import Link from 'next/link'
import { ArrowRight, Compass } from 'lucide-react'

export default function NotFound() {
  return (
    <div className="container-page flex flex-col items-center py-24 text-center">
      <span className="grid size-16 place-items-center rounded-full bg-leaf text-forest">
        <Compass className="size-7" aria-hidden="true" />
      </span>
      <p className="eyebrow mt-6 text-gold-deep">Page not found</p>
      <h1 className="mt-3 max-w-xl font-display text-4xl font-semibold text-forest-deep sm:text-5xl">
        This path doesn&apos;t lead anywhere yet
      </h1>
      <p className="mt-4 max-w-md text-[15px] leading-relaxed text-ink/80">
        The page may have moved, or it belongs to a Travelerly feature planned for a later phase.
        Accessible Travel is the only feature developed in this prototype.
      </p>
      <div className="mt-7 flex flex-wrap justify-center gap-3">
        <Link
          href="/accessible-travel"
          className="inline-flex h-11 items-center gap-2 rounded-full bg-forest px-6 text-sm font-semibold text-ivory transition hover:bg-forest-deep"
        >
          Explore accessible places
          <ArrowRight className="size-4" aria-hidden="true" />
        </Link>
        <Link
          href="/"
          className="inline-flex h-11 items-center gap-2 rounded-full border border-border bg-card px-6 text-sm font-semibold text-forest-deep transition hover:bg-leaf"
        >
          Back to home
        </Link>
      </div>
    </div>
  )
}
