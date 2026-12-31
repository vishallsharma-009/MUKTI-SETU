"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ArrowRight, Download, Search, UploadCloud, X } from "lucide-react";
import { api, type CaseBundle } from "../../lib/api";
import { AppShell, SkeletonCard, StatusBadge } from "../components";

const BAR_COLOR: Record<string, string> = {
  ELIGIBLE: "#4ade80",
  ELIGIBLE_FLAGGED: "#a78bfa",
  APPROACHING: "#fbbf24",
  INELIGIBLE: "#f87171",
  INSUFFICIENT_DATA: "#f87171",
  NOT_YET_ELIGIBLE: "#64748b",
};

type SortKey = "custody_desc" | "progress_desc" | "name_asc" | "id_asc";

function exportCsv(rows: CaseBundle[]) {
  const header = [
    "Case ID",
    "Prisoner",
    "Prison",
    "State",
    "FIR",
    "Sections",
    "Custody Days",
    "Threshold Days",
    "Status",
    "Eligible",
  ];
  const lines = rows.map(({ case: r, prisoner: p, decision: d }) =>
    [
      r.id,
      p.name,
      p.prison_name,
      p.state,
      r.fir_number,
      r.sections.join("; "),
      d.detention_days ?? "",
      d.threshold_days ?? "",
      d.status,
      d.eligible ? "Yes" : "No",
    ]
      .map((val) => `"${String(val).replace(/"/g, '""')}"`)
      .join(",")
  );
  const blob = new Blob([[header.join(","), ...lines].join("\n")], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "mukti-setu-active-cases.csv";
  a.click();
  URL.revokeObjectURL(url);
}

export default function ActiveCasesPage() {
  const [cases, setCases] = useState<CaseBundle[] | null>(null);
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [stateFilter, setStateFilter] = useState("ALL");
  const [offenderFilter, setOffenderFilter] = useState("ALL");
  const [sortBy, setSortBy] = useState<SortKey>("progress_desc");

  useEffect(() => {
    api.cases().then(setCases).catch(() => setCases([]));
  }, []);

  const states = useMemo(() => {
    const unique = new Set((cases ?? []).map((b) => b.prisoner.state).filter(Boolean));
    return Array.from(unique).sort();
  }, [cases]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = (cases ?? []).filter(({ case: r, prisoner: p, decision: d }) => {
      const matchQuery =
        !q ||
        r.id.toLowerCase().includes(q) ||
        p.name.toLowerCase().includes(q) ||
        p.prison_name.toLowerCase().includes(q) ||
        p.district.toLowerCase().includes(q) ||
        (r.fir_number ?? "").toLowerCase().includes(q) ||
        r.sections.some((s) => s.toLowerCase().includes(q));
      const matchStatus = statusFilter === "ALL" || d.status === statusFilter;
      const matchState = stateFilter === "ALL" || p.state === stateFilter;
      const matchOffender =
        offenderFilter === "ALL" ||
        (offenderFilter === "FIRST" && r.first_time_offender === true) ||
        (offenderFilter === "REPEAT" && r.first_time_offender === false) ||
        (offenderFilter === "UNKNOWN" && r.first_time_offender == null);
      return matchQuery && matchStatus && matchState && matchOffender;
    });

    return list.slice().sort((a, b) => {
      if (sortBy === "custody_desc") return (b.decision.detention_days ?? -1) - (a.decision.detention_days ?? -1);
      if (sortBy === "progress_desc") {
        const pa = a.decision.threshold_days ? (a.decision.detention_days ?? 0) / a.decision.threshold_days : -1;
        const pb = b.decision.threshold_days ? (b.decision.detention_days ?? 0) / b.decision.threshold_days : -1;
        return pb - pa;
      }
      if (sortBy === "name_asc") return a.prisoner.name.localeCompare(b.prisoner.name);
      return a.case.id.localeCompare(b.case.id);
    });
  }, [cases, query, statusFilter, stateFilter, offenderFilter, sortBy]);

  const hasFilters = query || statusFilter !== "ALL" || stateFilter !== "ALL" || offenderFilter !== "ALL";

  function clearFilters() {
    setQuery("");
    setStatusFilter("ALL");
    setStateFilter("ALL");
    setOffenderFilter("ALL");
  }

  return (
    <AppShell
      title="Active Cases"
      subtitle="Search, filter, sort, and export all undertrial records."
      breadcrumbs={[{ label: "Active Cases" }]}
      actions={
        <>
          <button
            type="button"
            className="ui-btn"
            disabled={filtered.length === 0}
            onClick={() => exportCsv(filtered)}
          >
            <Download size={15} /> Export CSV
          </button>
          <Link href="/upload" className="ui-btn ui-btn-primary">
            <UploadCloud size={15} /> Add via Intake
          </Link>
        </>
      }
    >
      {/* Search & Filters */}
      <div className="ui-toolbar">
        <div className="ui-search-box">
          <Search size={15} />
          <input
            type="text"
            className="ui-input"
            placeholder="Search by prisoner name, Case ID, FIR, prison, district, or section…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            aria-label="Search active cases"
          />
        </div>

        <select
          className="ui-select"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          aria-label="Filter by eligibility status"
        >
          <option value="ALL">All statuses</option>
          <option value="ELIGIBLE">Eligible</option>
          <option value="ELIGIBLE_FLAGGED">Flagged (Max Period)</option>
          <option value="APPROACHING">Approaching</option>
          <option value="NOT_YET_ELIGIBLE">Below threshold</option>
          <option value="INSUFFICIENT_DATA">Review needed</option>
          <option value="INELIGIBLE">Ineligible</option>
        </select>

        <select
          className="ui-select"
          value={stateFilter}
          onChange={(e) => setStateFilter(e.target.value)}
          aria-label="Filter by state"
        >
          <option value="ALL">All states</option>
          {states.map((st) => (
            <option key={st} value={st}>{st}</option>
          ))}
        </select>

        <select
          className="ui-select"
          value={offenderFilter}
          onChange={(e) => setOffenderFilter(e.target.value)}
          aria-label="Filter by offender category"
        >
          <option value="ALL">All categories</option>
          <option value="FIRST">First-time (⅓)</option>
          <option value="REPEAT">Repeat (½)</option>
          <option value="UNKNOWN">Unverified</option>
        </select>

        <select
          className="ui-select"
          value={sortBy}
          onChange={(e) => setSortBy(e.target.value as SortKey)}
          aria-label="Sort cases"
        >
          <option value="progress_desc">Sort: Threshold %</option>
          <option value="custody_desc">Sort: Custody days</option>
          <option value="name_asc">Sort: Prisoner A–Z</option>
          <option value="id_asc">Sort: Case ID</option>
        </select>

        {hasFilters && (
          <button type="button" className="ui-btn ui-btn-sm" onClick={clearFilters}>
            <X size={13} /> Clear
          </button>
        )}
      </div>

      <p style={{ margin: "0 0 12px", fontSize: 12.5, color: "var(--app-text-muted)" }}>
        Showing <b style={{ color: "var(--app-text)" }}>{filtered.length}</b> of {cases?.length ?? 0} cases
      </p>

      {!cases ? (
        <SkeletonCard />
      ) : filtered.length === 0 ? (
        <div className="ui-card ui-empty">
          <b>No matching cases</b>
          <p style={{ margin: 0 }}>Try adjusting your search query or clearing the filters above.</p>
        </div>
      ) : (
        <div className="ui-table-wrap">
          <table className="ui-table">
            <thead>
              <tr>
                <th>Prisoner / Case ID</th>
                <th>FIR &amp; Sections</th>
                <th>Facility</th>
                <th>Rule Category</th>
                <th>Custody Progress</th>
                <th>Status</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map(({ case: r, prisoner: p, decision: d }) => {
                const pct = d.threshold_days
                  ? Math.min(Math.round(((d.detention_days ?? 0) / d.threshold_days) * 100), 100)
                  : 0;
                return (
                  <tr key={r.id}>
                    <td>
                      <span className="cell-primary">
                        {p.name}
                        {r.is_uploaded && (
                          <span className="badge-sm neutral" style={{ marginLeft: 6 }}>Uploaded</span>
                        )}
                      </span>
                      <span className="cell-sub">{r.id}</span>
                    </td>
                    <td>
                      <span className="cell-primary" style={{ fontWeight: 500 }}>{r.fir_number}</span>
                      <span className="cell-sub">{r.sections.length > 0 ? r.sections.join(", ") : "Sections pending"}</span>
                    </td>
                    <td>
                      <span className="cell-primary" style={{ fontWeight: 500 }}>{p.prison_name}</span>
                      <span className="cell-sub">{p.district}, {p.state}</span>
                    </td>
                    <td>
                      <span className={`badge-sm ${r.first_time_offender === true ? "ok" : r.first_time_offender === false ? "warn" : "neutral"}`}>
                        {r.first_time_offender === true ? "1/3 First-time" : r.first_time_offender === false ? "1/2 Standard" : "Unknown"}
                      </span>
                    </td>
                    <td>
                      <span className="num">
                        {d.detention_days ?? "—"} / {d.threshold_days ?? "—"}d
                      </span>
                      <div className="mini-progress">
                        <span style={{ width: `${pct}%`, background: BAR_COLOR[d.status] ?? "#64748b" }} />
                      </div>
                    </td>
                    <td>
                      <StatusBadge status={d.status} />
                    </td>
                    <td>
                      <Link href={`/cases/${r.id}`} className="ui-btn ui-btn-sm">
                        View <ArrowRight size={13} />
                      </Link>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </AppShell>
  );
}

