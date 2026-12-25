import Link from "next/link";

export default function NotFoundPage() {
  return (
    <main className="mx-auto flex min-h-screen w-full max-w-3xl flex-col justify-center px-4 py-12 sm:px-6">
      <section className="rounded-2xl border border-border-subtle bg-surface-elevated p-6 sm:p-8">
        <span className="inline-flex rounded-full border border-border-subtle bg-accent-soft px-3 py-1 font-mono text-xs font-medium text-accent">
          404 · Page Not Found
        </span>
        <h1 className="mt-4 text-2xl font-semibold tracking-tight text-navy-brand sm:text-3xl">
          This route does not exist yet
        </h1>
        <p className="mt-3 max-w-xl text-sm leading-relaxed text-text-muted sm:text-base">
          The page you requested could not be found. It may have moved or belongs to a platform
          feature scheduled for a later phase.
        </p>
        <div className="mt-6">
          <Link
            href="/"
            className="inline-flex items-center rounded-lg bg-accent px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-accent-hover"
          >
            Return to overview
          </Link>
        </div>
      </section>
    </main>
  );
}
