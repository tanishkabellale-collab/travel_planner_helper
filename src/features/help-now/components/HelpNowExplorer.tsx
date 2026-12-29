"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/Card";
import { ExternalLinkIcon } from "@/components/ui/Icons";
import {
  getEscalationGuidance,
  HELP_INCIDENT_CATEGORIES,
  INDIA_EMERGENCY_NUMBERS,
  OFFICIAL_CONSULAR_PORTALS,
} from "../lib/help-desk";
import type { HelpIncidentCategory, HelpIncidentSeverity } from "../types";

const LOG_STORAGE_KEY = "safargo_help_incidents_v1";

interface LocalIncidentLog {
  id: string;
  category: HelpIncidentCategory;
  severity: HelpIncidentSeverity;
  summary: string;
  createdAt: string;
}

export function HelpNowExplorer() {
  const [category, setCategory] = useState<HelpIncidentCategory>("lost_passport");
  const [severity, setSeverity] = useState<HelpIncidentSeverity>("medium");
  const [summary, setSummary] = useState("");
  const [logs, setLogs] = useState<LocalIncidentLog[]>([]);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(LOG_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) setLogs(parsed);
      }
    } catch {
      // Ignore corrupt storage
    }
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      window.localStorage.setItem(LOG_STORAGE_KEY, JSON.stringify(logs));
    } catch {
      // Ignore quota errors
    }
  }, [hydrated, logs]);

  const guidance = useMemo(() => getEscalationGuidance(category, severity), [category, severity]);

  function handleSaveLog(e: React.FormEvent) {
    e.preventDefault();
    const text = summary.trim();
    if (!text) return;
    setLogs((prev) => [
      {
        id: `inc-${Date.now()}`,
        category,
        severity,
        summary: text,
        createdAt: new Date().toISOString().slice(0, 16).replace("T", " "),
      },
      ...prev,
    ]);
    setSummary("");
  }

  return (
    <div className="space-y-6">
      {/* Urgent official disclaimer + direct dial */}
      <div
        role="alert"
        className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-red-300 bg-red-50 px-4 py-3 text-xs text-red-950"
      >
        <p className="max-w-2xl leading-relaxed">{guidance.disclaimer}</p>
        <div className="flex flex-wrap gap-2">
          <a
            href="tel:112"
            className="inline-flex min-h-[44px] items-center rounded-xl bg-red-700 px-4 text-sm font-bold text-white hover:bg-red-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-700"
          >
            Call 112
          </a>
          <a
            href="tel:181"
            className="inline-flex min-h-[44px] items-center rounded-xl border border-red-300 bg-white px-4 text-sm font-bold text-red-900 hover:bg-red-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-700"
          >
            Call 181
          </a>
        </div>
      </div>

      {/* Problem-first router */}
      <Card>
        <CardHeader>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <CardTitle>What do you need help with?</CardTitle>
              <CardDescription>
                Choose your situation for deterministic step-by-step escalation guidance.
              </CardDescription>
            </div>
            <Badge variant={guidance.isUrgent ? "amber" : "neutral"}>
              {guidance.isUrgent ? "Urgent escalation" : "Standard guidance"}
            </Badge>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <label className="space-y-1 text-xs font-medium text-text-label">
              <span>Issue category</span>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as HelpIncidentCategory)}
                className="min-h-[44px] w-full rounded-xl border border-border-subtle bg-surface px-3 text-sm text-text-primary focus-visible:outline-2 focus-visible:outline-accent"
              >
                {HELP_INCIDENT_CATEGORIES.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.label}
                  </option>
                ))}
              </select>
            </label>
            <label className="space-y-1 text-xs font-medium text-text-label">
              <span>Severity</span>
              <select
                value={severity}
                onChange={(e) => setSeverity(e.target.value as HelpIncidentSeverity)}
                className="min-h-[44px] w-full rounded-xl border border-border-subtle bg-surface px-3 text-sm text-text-primary focus-visible:outline-2 focus-visible:outline-accent"
              >
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
                <option value="critical">Critical</option>
              </select>
            </label>
          </div>

          <div className="space-y-3 rounded-xl border border-border-subtle bg-surface p-4">
            <h3 className="text-sm font-bold text-navy-brand">Recommended next steps</h3>
            <ol className="list-decimal space-y-2 pl-5 text-sm leading-relaxed text-text-primary">
              {guidance.steps.map((step) => (
                <li key={step}>{step}</li>
              ))}
            </ol>
            <div className="flex flex-wrap gap-2 pt-2">
              {guidance.links.map((link) => (
                <Link
                  key={link.href}
                  href={link.href}
                  className="inline-flex min-h-[36px] items-center rounded-lg border border-border-subtle bg-surface-elevated px-3 text-xs font-semibold text-accent hover:border-accent"
                >
                  {link.label} →
                </Link>
              ))}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Official India helplines */}
      <Card>
        <CardHeader>
          <CardTitle>Official India emergency numbers</CardTitle>
          <CardDescription>Tap any number on a phone to call directly.</CardDescription>
        </CardHeader>
        <CardContent className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {INDIA_EMERGENCY_NUMBERS.map((item) => (
            <div
              key={item.number}
              className="flex flex-col justify-between gap-2 rounded-xl border border-border-subtle bg-surface p-3"
            >
              <div>
                <a
                  href={`tel:${item.number}`}
                  className="font-mono text-xl font-bold text-navy-brand underline underline-offset-2 hover:text-accent"
                >
                  {item.number}
                </a>
                <p className="mt-1 text-xs font-semibold text-text-primary">{item.label}</p>
                <p className="text-[11px] text-text-muted">{item.scope}</p>
              </div>
              <a
                href={item.sourceUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-[11px] font-medium text-accent underline"
              >
                Source
                <ExternalLinkIcon className="h-3 w-3" />
              </a>
            </div>
          ))}
        </CardContent>
      </Card>

      {/* Official consular portals */}
      <Card>
        <CardHeader>
          <CardTitle>Official consular &amp; embassy portals</CardTitle>
          <CardDescription>
            Safar Go never invents embassy telephone numbers — always verify on official government
            portals below.
          </CardDescription>
        </CardHeader>
        <CardContent className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {OFFICIAL_CONSULAR_PORTALS.map((portal) => (
            <a
              key={portal.url}
              href={portal.url}
              target="_blank"
              rel="noopener noreferrer"
              className="block rounded-xl border border-border-subtle bg-surface p-4 transition-colors hover:border-accent"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-accent uppercase">{portal.region}</span>
                <ExternalLinkIcon className="h-3.5 w-3.5 text-text-muted" />
              </div>
              <h3 className="mt-1 text-sm font-bold text-navy-brand">{portal.label}</h3>
              <p className="mt-1 text-xs text-text-muted">{portal.note}</p>
            </a>
          ))}
        </CardContent>
      </Card>

      {/* Device-local incident note log */}
      <Card>
        <CardHeader>
          <CardTitle>Personal incident notes (this device only)</CardTitle>
          <CardDescription>
            Record FIR numbers, airline PIRs, dates, or insurance claim references privately in{" "}
            <code className="font-mono">localStorage</code>. Nothing is uploaded or dispatched.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <form onSubmit={handleSaveLog} className="flex flex-col gap-3 sm:flex-row">
            <input
              placeholder="e.g. PIR #AI12345 filed at Pune Airport arrivals desk"
              value={summary}
              onChange={(e) => setSummary(e.target.value)}
              className="min-h-[44px] flex-1 rounded-xl border border-border-subtle bg-surface px-3 text-sm"
            />
            <Button type="submit" variant="primary" size="md">
              Save note
            </Button>
          </form>
          {logs.length > 0 ? (
            <ul className="space-y-2">
              {logs.map((log) => (
                <li
                  key={log.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border-subtle bg-surface p-3 text-xs"
                >
                  <div>
                    <Badge variant="neutral">{log.category.replace(/_/g, " ")}</Badge>{" "}
                    <strong className="text-text-primary">{log.summary}</strong>
                    <span className="ml-2 font-mono text-text-muted">{log.createdAt}</span>
                  </div>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setLogs((prev) => prev.filter((x) => x.id !== log.id))}
                  >
                    Delete
                  </Button>
                </li>
              ))}
            </ul>
          ) : null}
        </CardContent>
      </Card>
    </div>
  );
}
