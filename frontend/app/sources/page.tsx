"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { AlertTriangle, ArrowRight, BadgeCheck, Database, RefreshCw } from "lucide-react";
import { api, type SyncCaseField, type SyncReport } from "../../lib/api";
import { buildDemoSyncReport } from "../../lib/localRuleEngine";
import { AppShell } from "../components";

const SOURCE_META = [
  { key: "fir", title: "CCTNS", subtitle: "Police FIR & Arrest Records", priority: "Priority 3" },
  { key: "court_order", title: "e-Courts", subtitle: "Court Remand & Order Sheets", priority: "Priority 1 (Highest)" },
  { key: "prison_register", title: "e-Prisons", subtitle: "Custody & Admission Register", priority: "Priority 2" },
];

export default function DataSourcesPage() {
  const [report, setReport] = useState<SyncReport>(() => buildDemoSyncReport("2026-12-31T09:00:00.000Z"));
  const [statusOnly, setStatusOnly] = useState<{
    synced: boolean;
    synced_at?: string;
    cases_synced?: number;
    conflicts_found?: number;
    sources?: SyncReport["sources"];
    warnings?: string[];
  }>(() => {
    const initial = buildDemoSyncReport("2026-12-31T09:00:00.000Z");
    return {
      synced: true,
      synced_at: initial.synced_at,
      cases_synced: initial.cases_synced,
      conflicts_found: initial.conflicts_found,
      sources: initial.sources,
      warnings: initial.warnings,
    };
  });
  const [syncing, setSyncing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api.syncStatus().then(setStatusOnly).catch(() => {});
  }, []);

  async function runSyncNow() {
    setSyncing(true);
    setError(null);
    try {
      const next = await api.sync();
      setReport(next);
      setStatusOnly({
        synced: true,
        synced_at: next.synced_at,
        cases_synced: next.cases_synced,
        conflicts_found: next.conflicts_found,
        sources: next.sources,
        warnings: next.warnings,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to sync data sources.");
    } finally {
      setSyncing(false);
    }
  }

  const sources = report?.sources ?? statusOnly?.sources ?? {};
  const conflicts: Array<{ caseId: string; field: SyncCaseField }> = [];
  if (report?.per_case) {
    for (const [caseId, info] of Object.entries(report.per_case)) {
      for (const field of info.fields) {
        if (field.status === "conflict" || field.requires_human_review) {
          conflicts.push({ caseId, field });
        }
      }
    }
  }

  return (
    <AppShell
      title="Data Sources & Sync"
      subtitle="Monitor CCTNS, e-Courts, and e-Prisons feeds and inspect cross-source conflicts."
      breadcrumbs={[{ label: "Data Sources" }]}
      actions={
        <button type="button" className="ui-btn ui-btn-primary" disabled={syncing} onClick={runSyncNow}>
          <RefreshCw size={15} className={syncing ? "spin" : ""} />
          {syncing ? "Syncing Feeds…" : "Run Sync Now"}
        </button>
      }
    >
      {error && (
        <div className="ui-alert err" role="alert">
          <AlertTriangle size={16} /> <span>{error}</span>
        </div>
      )}

      {statusOnly?.synced && (
        <div className="ui-alert ok" role="status">
          <BadgeCheck size={16} />
          <span>
            Last sync: {statusOnly.synced_at ? new Date(statusOnly.synced_at).toLocaleString("en-IN") : "—"} ·{" "}
            {statusOnly.cases_synced ?? 0} cases checked · {statusOnly.conflicts_found ?? 0} conflicts detected.
          </span>
        </div>
      )}

      <div className="ui-alert info">
        <Database size={16} />
        <span>
          Source-of-truth priority: <b>Court Order &gt; Prison Register &gt; FIR &gt; OCR</b>. Any disagreement is automatically flagged for human review.
        </span>
      </div>

      {/* Feed Cards */}
      <section className="source-grid" aria-label="Configured data sources">
        {SOURCE_META.map((meta) => {
          const info = sources[meta.key];
          const ok = info?.status === "ok";
          return (
            <div className="source-card" key={meta.key}>
              <div className="source-card-top">
                <div>
                  <b>{meta.title}</b>
                  <small>{meta.subtitle}</small>
                </div>
                <span className={`badge-sm ${ok ? "ok" : info ? "err" : "neutral"}`}>
                  {ok ? "CONNECTED" : info ? "UNAVAILABLE" : "IDLE"}
                </span>
              </div>
              <div className="form-grid" style={{ gap: 10 }}>
                <div>
                  <small style={{ color: "var(--app-text-muted)", fontSize: 11 }}>Records fetched</small>
                  <div className="num" style={{ fontSize: 20, fontWeight: 700 }}>{info?.records ?? "—"}</div>
                </div>
                <div>
                  <small style={{ color: "var(--app-text-muted)", fontSize: 11 }}>Authority rank</small>
                  <div style={{ fontSize: 12.5, fontWeight: 600, marginTop: 4 }}>{meta.priority}</div>
                </div>
              </div>
              {info?.error && (
                <small style={{ color: "var(--app-red)" }}>{info.error}</small>
              )}
            </div>
          );
        })}
      </section>

      {/* Conflicts Table */}
      <section className="ui-card" style={{ padding: 0, overflow: "hidden" }}>
        <div className="ui-card-head" style={{ padding: "18px 20px", marginBottom: 0 }}>
          <div>
            <h2>Detected Cross-Source Conflicts</h2>
            <p>Fields where official records disagree or confidence is below policy threshold</p>
          </div>
          <span className={`badge-sm ${conflicts.length > 0 ? "warn" : "neutral"}`}>
            {report ? `${conflicts.length} flagged` : "Run sync to inspect"}
          </span>
        </div>

        {!report ? (
          <div className="ui-empty">
            <b>No detailed sync report yet</b>
            <p style={{ margin: 0 }}>Click &ldquo;Run Sync Now&rdquo; to reconcile records from all 3 feeds and list conflicts.</p>
          </div>
        ) : conflicts.length === 0 ? (
          <div className="ui-empty">
            <b>No conflicts detected</b>
            <p style={{ margin: 0 }}>All synced sources agree across every checked field.</p>
          </div>
        ) : (
          <div className="ui-table-wrap" style={{ border: 0, borderRadius: 0, borderTop: "1px solid var(--app-border)" }}>
            <table className="ui-table">
              <thead>
                <tr>
                  <th>Case</th>
                  <th>Field</th>
                  <th>Selected Value</th>
                  <th>Competing Sources</th>
                  <th>Status</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {conflicts.map(({ caseId, field }, idx) => (
                  <tr key={`${caseId}-${field.field}-${idx}`}>
                    <td className="num"><b>{caseId}</b></td>
                    <td className="num">{field.field}</td>
                    <td className="num"><b>{String(field.selected_value)}</b></td>
                    <td>
                      {field.sources.map((s, si) => (
                        <span key={`${s.source}-${si}`} className="cell-sub">
                          {s.source}: {String(s.value)} ({Math.round(s.confidence * 100)}%)
                        </span>
                      ))}
                    </td>
                    <td>
                      <span className={`badge-sm ${field.status === "conflict" ? "err" : "warn"}`}>
                        {field.status}
                      </span>
                    </td>
                    <td>
                      <Link href={`/cases/${caseId}`} className="ui-btn ui-btn-sm">
                        Inspect <ArrowRight size={12} />
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </AppShell>
  );
}

