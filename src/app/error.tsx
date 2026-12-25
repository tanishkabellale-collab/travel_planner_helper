"use client";

import { useEffect } from "react";
import { ErrorState } from "@/components/ui/StateViews";
import { getSafeClientErrorMessage } from "@/lib/errors";

interface RouteErrorProps {
  error: Error & { digest?: string };
  reset: () => void;
}

export default function RouteError({ error, reset }: RouteErrorProps) {
  useEffect(() => {
    console.error("[RouteError]", error);
  }, [error]);

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-3xl flex-col justify-center px-4 py-12 sm:px-6">
      <ErrorState
        title="Unable to display this page"
        message={getSafeClientErrorMessage(error)}
        referenceId={error.digest}
        onRetry={reset}
        homeHref="/"
      />
    </main>
  );
}
