"use client";

import { useEffect, useState } from "react";
import { Badge } from "@/components/ui/Badge";

export function OfflineSwRegister() {
  const [status, setStatus] = useState<"idle" | "ready" | "unsupported">("idle");

  useEffect(() => {
    if (typeof window === "undefined" || !("serviceWorker" in navigator)) {
      setStatus("unsupported");
      return;
    }
    let active = true;
    navigator.serviceWorker
      .register("/sw.js", { scope: "/" })
      .then(() => {
        if (active) setStatus("ready");
      })
      .catch(() => {
        if (active) setStatus("unsupported");
      });
    return () => {
      active = false;
    };
  }, []);

  if (status !== "ready") return null;

  return <Badge variant="success">Offline ready</Badge>;
}
