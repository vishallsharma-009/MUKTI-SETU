"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowRight,
  BadgeCheck,
  Database,
  FolderSearch,
  RefreshCw,
  ShieldAlert,
  UploadCloud,
  Users,
} from "lucide-react";
import { api, buildDemoDashboard, isLiveBackendConfigured, type CaseBundle, type Dashboard, type SyncReport } from "../lib/api";
import { DEMO_CASES } from "../lib/demoCases";
import { buildDemoSyncReport } from "../lib/localRuleEngine";
import { AppShell, SkeletonCard, StatusBadge } from "./components";

const BAR_COLOR: Record<string, string> = {
  ELIGIBLE: "#4ade80",
  ELIGIBLE_FLAGGED: "#a78bfa",
  APPROACHING: "#fbbf24",
  INELIGIBLE: "#f87171",
  INSUFFICIENT_DATA: "#f87171",
  NOT_YET_ELIGIBLE: "#64748b",
};

export default function DashboardPage() {
  const [data, setData] = useState<Dashboard>(() => buildDemoDashboard(Object.values(DEMO_CASES)));
  const [error, setError] = useState<string | null>(null);
  const [demoMode, setDemoMode] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [syncInfo, setSyncInfo] = useState<{
    synced: boolean;
    synced_at?: string;
    cases_synced?: number;
    conflicts_found?: number;
    sources?: SyncReport["sources"];
  }>(() => {
    const d = buildDemoSyncReport("2026-12-31T09:00:00.000Z");
    return {
      synced: true,
      synced_at: d.synced_at,
      cases_synced: d.cases_synced,
      conflicts_found: d.conflicts_found,
      sources: d.sources,
    };
  });
  const [syncMessage, setSyncMessage] = useState<{ tone: "ok" | "err"; text: string } | null>(null);

  useEffect(() => {
    setDemoMode(!isLiveBackendConfigured());
    api.dashboard().then(setData).catch((err) => setError(err.message));
    api.syncStatus().then(setSyncInfo).catch(() => {});
  }, []);

  async function handleSync() {
    setSyncing(true);
    setSyncMessage(null);
    try {
      const report = await api.sync();
      setSyncInfo({
        synced: true,
        synced_at: report.synced_at,
        cases_synced: report.cases_synced,
        conflicts_found: report.conflicts_found,
        sources: report.sources,
      });
      setSyncMessage({
        tone: "ok",
        text: `Synced ${report.cases_synced} cases (${report.total_records} records). Found ${report.conflicts_found} conflicts.`,
      });
      const fresh = await api.dashboard();
      setData(fresh);
    } catch (err) {
      setSyncMessage({
        tone: "err",
        text: err instanceof Error ? err.message : "Could not sync data feeds.",
      });
    } finally {
      setSyncing(false);
    }
  }

  const cases: CaseBundle[] = data?.recent_cases ?? [];
  const metrics = data?.metrics;
  const total = Math.max(metrics?.total_cases ?? cases.length, 1);

  const breakdown = [
    { label: "Eligible for review", count: cases.filter((c) => c.decision.status === "ELIGIBLE").length, tone: "green" },
    { label: "Flagged (max period)", count: cases.filter((c) => c.decision.status === "ELIGIBLE_FLAGGED").length, tone: "violet" },
    { label: "Approaching threshold", count: cases.filter((c) => c.decision.status === "APPROACHING").length, tone: "amber" },
    { label: "Needs human review", count: cases.filter((c) => c.decision.status === "INSUFFICIENT_DATA").length, tone: "amber" },
    { label: "Ineligible (excluded)", count: cases.filter((c) => c.decision.status === "INELIGIBLE").length, tone: "red" },
    { label: "Below threshold", count: cases.filter((c) => c.decision.status === "NOT_YET_ELIGIBLE").length, tone: "slate" },
  ];

  const priorityCases = cases
    .slice()
    .sort((a, b) => {
      const rank = (s: string) =>
        s === "ELIGIBLE_FLAGGED" ? 0 : s === "ELIGIBLE" ? 1 : s === "INSUFFICIENT_DATA" ? 2 : s === "APPROACHING" ? 3 : 4;
      return rank(a.decision.status) - rank(b.decision.status);
    })
    .slice(0, 6);

  return (
    <AppShell
      title="Dashboard"
      subtitle="Overview of undertrial cases screened under Section 479 BNSS."
      actions={
        <>
          <button type="button" className="ui-btn" disabled={syncing} onClick={handleSync}>
            <RefreshCw size={15} className={syncing ? "spin" : ""} />
            {syncing ? "Syncing…" : "Sync Feeds"}
          </button>
          <Link href="/upload" className="ui-btn ui-btn-primary">
            <UploadCloud size={15} />
            Upload Court Order
          </Link>
        </>
      }
    >
      {demoMode && (
        <div className="ui-alert info" role="status">
          <Database size={16} />
          <span>
            <b>Working Prototype · Synthetic Demo Data.</b> All Section 479 BNSS eligibility calculations, manual case intake, and feed conflict checks run locally. Connect a FastAPI backend via <code>NEXT_PUBLIC_API_URL</code> for server persistence.
          </span>
        </div>
      )}
      {error && (
        <div className="ui-alert err" role="alert">
          <AlertTriangle size={16} />
          <span>Backend unreachable ({error}). Showing offline demo data.</span>
        </div>
      )}
      {syncMessage && (
        <div className={`ui-alert ${syncMessage.tone}`} role="status">
          {syncMessage.tone === "ok" ? <BadgeCheck size={16} /> : <AlertTriangle size={16} />}
          <span>{syncMessage.text}</span>
        </div>
      )}

      {/* KPI Metrics */}
      <section className="kpi-grid" aria-label="Key metrics">
        <Link href="/cases" className="kpi-card">
          <div className="kpi-top">
            <span>Active Cases</span>
            <span className="kpi-icon teal"><Users size={16} /></span>
          </div>
          <div className="kpi-value">{metrics?.total_cases ?? "—"}</div>
          <span className="kpi-meta">Open searchable directory →</span>
        </Link>

        <Link href="/eligibility" className="kpi-card">
          <div className="kpi-top">
            <span>Eligible Now</span>
            <span className="kpi-icon green"><BadgeCheck size={16} /></span>
          </div>
          <div className="kpi-value">{(metrics?.eligible ?? 0) + (metrics?.flagged ?? 0)}</div>
          <span className="kpi-meta">{metrics?.approaching ?? 0} approaching threshold</span>
        </Link>

        <Link href="/workflow" className="kpi-card">
          <div className="kpi-top">
            <span>Pending Human Review</span>
            <span className="kpi-icon amber"><FolderSearch size={16} /></span>
          </div>
          <div className="kpi-value">{metrics?.pending_review ?? "—"}</div>
          <span className="kpi-meta">3-level Four-Eye workflow</span>
        </Link>

        <Link href="/sources" className="kpi-card">
          <div className="kpi-top">
            <span>Source Conflicts</span>
            <span className="kpi-icon red"><ShieldAlert size={16} /></span>
          </div>
          <div className="kpi-value">{metrics?.conflicts ?? "—"}</div>
          <span className="kpi-meta">CCTNS · e-Courts · e-Prisons</span>
        </Link>
      </section>

      {/* Main Analytics Row */}
      <div className="dash-grid">
        <section className="ui-card">
          <div className="ui-card-head">
            <div>
              <h2>Status Breakdown</h2>
              <p>Distribution across Section 479 BNSS categories</p>
            </div>
            <Link href="/eligibility" className="ui-link">
              Eligibility report <ArrowRight size={14} />
            </Link>
          </div>

          <div className="breakdown-list">
            {breakdown.map((item) => {
              const pct = Math.round((item.count / total) * 100);
              return (
                <div className="breakdown-row" key={item.label}>
                  <div className="breakdown-meta">
                    <span>{item.label}</span>
                    <span><b>{item.count}</b> <span style={{ color: "var(--app-text-muted)" }}>({pct}%)</span></span>
                  </div>
                  <div className="breakdown-track">
                    <div className={`breakdown-fill ${item.tone}`} style={{ width: `${pct}%` }} />
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        <section className="ui-card">
          <div className="ui-card-head">
            <div>
              <h2>Data Source Health</h2>
              <p>Latest record synchronization status</p>
            </div>
            <Link href="/sources" className="ui-link">
              Manage <ArrowRight size={14} />
            </Link>
          </div>

          <div className="breakdown-list">
            {[
              { key: "fir", label: "CCTNS (Police FIRs)" },
              { key: "court_order", label: "e-Courts (Remand Orders)" },
              { key: "prison_register", label: "e-Prisons (Custody Register)" },
            ].map((src) => {
              const info = syncInfo?.sources?.[src.key];
              const ok = info?.status === "ok";
              return (
                <div key={src.key} className="trace-item">
                  <div>
                    <b style={{ fontFamily: "inherit", textTransform: "none", fontSize: 13 }}>{src.label}</b>
                    <small>
                      {info
                        ? `${info.records} records · ${ok ? "Synced" : "Unavailable"}`
                        : "Not synced yet in this session"}
                    </small>
                  </div>
                  <span className={`badge-sm ${ok ? "ok" : info ? "err" : "neutral"}`}>
                    <Database size={11} />
                    {ok ? "OK" : info ? "DOWN" : "IDLE"}
                  </span>
                </div>
              );
            })}
          </div>

          <p className="app-sidebar-note" style={{ marginTop: 14 }}>
            {syncInfo?.synced_at
              ? `Last synced: ${new Date(syncInfo.synced_at).toLocaleString("en-IN")}`
              : "Click Sync Feeds to fetch records and detect cross-source conflicts."}
          </p>
        </section>
      </div>

      {/* Priority Attention Table */}
      <section className="ui-card" style={{ padding: 0, overflow: "hidden" }}>
        <div className="ui-card-head" style={{ padding: "18px 20px", marginBottom: 0 }}>
          <div>
            <h2>Priority Cases</h2>
            <p>Top cases requiring legal-aid review or court verification</p>
          </div>
          <Link href="/cases" className="ui-link">
            View all cases <ArrowRight size={14} />
          </Link>
        </div>

        {!data ? (
          <div style={{ padding: 20 }}>
            <SkeletonCard />
          </div>
        ) : (
          <div className="ui-table-wrap" style={{ border: 0, borderRadius: 0, borderTop: "1px solid var(--app-border)" }}>
            <table className="ui-table">
              <thead>
                <tr>
                  <th>Prisoner / Case</th>
                  <th>Facility</th>
                  <th>Custody vs Threshold</th>
                  <th>Status</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {priorityCases.map((bundle) => {
                  const { case: record, prisoner, decision } = bundle;
                  const pct = decision.threshold_days
                    ? Math.min(Math.round(((decision.detention_days ?? 0) / decision.threshold_days) * 100), 100)
                    : 0;
                  return (
                    <tr key={record.id}>
                      <td>
                        <span className="cell-primary">{prisoner.name}</span>
                        <span className="cell-sub">
                          {record.id} · {record.sections.length > 0 ? record.sections.join(", ") : "Sections pending"}
                        </span>
                      </td>
                      <td>
                        <span className="cell-primary" style={{ fontWeight: 500 }}>{prisoner.prison_name}</span>
                        <span className="cell-sub">{prisoner.state}</span>
                      </td>
                      <td>
                        <span className="num">
                          {decision.detention_days ?? "—"} / {decision.threshold_days ?? "—"} days
                        </span>
                        <div className="mini-progress">
                          <span
                            style={{
                              width: `${pct}%`,
                              background: BAR_COLOR[decision.status] ?? "#64748b",
                            }}
                          />
                        </div>
                      </td>
                      <td>
                        <StatusBadge status={decision.status} />
                      </td>
                      <td>
                        <Link href={`/cases/${record.id}`} className="ui-btn ui-btn-sm">
                          Open <ArrowRight size={13} />
                        </Link>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </AppShell>
  );
}
