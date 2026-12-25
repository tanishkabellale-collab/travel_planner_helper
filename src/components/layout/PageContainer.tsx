import type { ReactNode } from "react";

interface PageContainerProps {
  children: ReactNode;
  className?: string;
}

export function PageContainer({ children, className }: PageContainerProps) {
  return (
    <div
      className={["mx-auto w-full max-w-6xl px-4 py-6 sm:px-6 sm:py-8", className]
        .filter(Boolean)
        .join(" ")}
    >
      {children}
    </div>
  );
}
