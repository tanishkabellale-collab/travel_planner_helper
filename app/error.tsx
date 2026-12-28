'use client'

export default function ErrorPage({ reset }: { error: Error; reset: () => void }) {
  return (
    <div className="container-page flex flex-col items-center gap-4 py-20 text-center">
      <h1 className="font-display text-3xl font-semibold text-forest-deep">Something went wrong</h1>
      <p className="max-w-md text-sm leading-relaxed text-muted-foreground">
        This page could not be shown. Your saved data has not been deleted.
      </p>
      <button
        type="button"
        onClick={reset}
        className="inline-flex h-11 items-center rounded-full bg-forest px-6 text-sm font-semibold text-ivory"
      >
        Try again
      </button>
    </div>
  )
}
