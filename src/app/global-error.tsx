"use client";

import { useEffect } from "react";

interface GlobalErrorProps {
  error: Error & { digest?: string };
  reset: () => void;
}

export default function GlobalError({ error, reset }: GlobalErrorProps) {
  useEffect(() => {
    console.error("[GlobalError]", error);
  }, [error]);

  return (
    <html lang="en">
      <body
        style={{
          margin: 0,
          minHeight: "100vh",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          backgroundColor: "#f7f6f2",
          color: "#0f1e36",
          fontFamily: "ui-sans-serif, system-ui, sans-serif",
          padding: "24px",
        }}
      >
        <main
          role="alert"
          style={{
            width: "100%",
            maxWidth: "36rem",
            backgroundColor: "#ffffff",
            border: "1px solid #e4e1d8",
            borderRadius: "16px",
            padding: "32px",
          }}
        >
          <p
            style={{
              margin: 0,
              fontSize: "12px",
              fontWeight: 600,
              letterSpacing: "0.08em",
              textTransform: "uppercase",
              color: "#0f766e",
            }}
          >
            Application Error
          </p>
          <h1 style={{ margin: "12px 0 8px", fontSize: "24px", color: "#13294b" }}>
            Something went wrong
          </h1>
          <p style={{ margin: 0, fontSize: "15px", lineHeight: 1.6, color: "#4b5c73" }}>
            An unexpected error interrupted the application. You can retry loading or return to the
            overview page.
          </p>
          {error.digest ? (
            <p
              style={{
                margin: "12px 0 0",
                fontSize: "12px",
                fontFamily: "ui-monospace, monospace",
                color: "#4b5c73",
              }}
            >
              Reference: {error.digest}
            </p>
          ) : null}
          <div style={{ marginTop: "24px", display: "flex", gap: "12px", flexWrap: "wrap" }}>
            <button
              type="button"
              onClick={reset}
              style={{
                border: "none",
                borderRadius: "8px",
                backgroundColor: "#0f766e",
                color: "#ffffff",
                padding: "10px 16px",
                fontSize: "14px",
                fontWeight: 500,
                cursor: "pointer",
              }}
            >
              Try again
            </button>
            <a
              href="/"
              style={{
                border: "1px solid #e4e1d8",
                borderRadius: "8px",
                backgroundColor: "#f7f6f2",
                color: "#0f1e36",
                padding: "10px 16px",
                fontSize: "14px",
                fontWeight: 500,
                textDecoration: "none",
              }}
            >
              Return to overview
            </a>
          </div>
        </main>
      </body>
    </html>
  );
}
