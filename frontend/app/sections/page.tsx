"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { AlertTriangle, ArrowRight, BadgeCheck, BookOpenCheck, Scale, Search } from "lucide-react";
import { getGoverningRegime, IPC_BNS_MAPPINGS } from "../../lib/ipcBnsMap";
import { AppShell } from "../components";

type FilterMode = "ALL" | "CHANGED" | "EXCLUDED" | "BAILABLE" | "PROCEDURE";

export default function SectionsMapperPage() {
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<FilterMode>("ALL");
  const [firDate, setFirDate] = useState("2024-06-15");

  const regime = getGoverningRegime(firDate);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return IPC_BNS_MAPPINGS.filter((m) => {
      const hay = `${m.old_code} ${m.old_section} ${m.new_code} ${m.new_section} ${m.offence} ${m.change_note}`.toLowerCase();
      const qNorm = q.replace(/[^a-z0-9]/g, "");
      const matchQuery =
        !q ||
        hay.includes(q) ||
        (qNorm &&
          (`${m.old_code}${m.old_section}`.toLowerCase().replace(/[^a-z0-9]/g, "").includes(qNorm) ||
            `${m.new_code}${m.new_section}`.toLowerCase().replace(/[^a-z0-9]/g, "").includes(qNorm)));
      const matchFilter =
        filter === "ALL" ||
        (filter === "CHANGED" && m.punishment_changed) ||
        (filter === "EXCLUDED" && m.death_or_life) ||
        (filter === "BAILABLE" && m.bailable) ||
        (filter === "PROCEDURE" && m.category === "procedure");
      return matchQuery && matchFilter;
    });
  }, [query, filter]);

  return (
    <AppShell
      title="IPC ↔ BNS Law Mapper"
      subtitle="Compare old IPC/CrPC sections with new BNS/BNSS equivalents, changed penalties, and Section 479 BNSS impact."
      breadcrumbs={[{ label: "IPC ↔ BNS Mapper" }]}
      actions={
        <Link href="/eligibility" className="ui-btn ui-btn-primary">
          Check S.479 Eligibility <ArrowRight size={14} />
        </Link>
      }
    >
      {/* Article 20(1) Cutoff Checker */}
      <section className="ui-card" style={{ marginBottom: 18 }}>
        <div className="ui-card-head" style={{ marginBottom: 12 }}>
          <div>
            <h2>Which Law Applies? (Article 20(1) Cutoff Check)</h2>
            <p>Offence date decides whether old IPC or new BNS maximum punishment governs.</p>
          </div>
          <span className={`badge-sm ${regime.regime === "IPC" ? "warn" : regime.regime === "BNS" ? "ok" : "neutral"}`}>
            <Scale size={12} /> {regime.regime === "UNKNOWN" ? "Select date" : `${regime.regime} Governs`}
          </span>
        </div>

        <div className="ui-toolbar" style={{ marginBottom: 0 }}>
          <label className="form-field" style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
            <span>FIR / Offence Date:</span>
            <input
              type="date"
              className="ui-input"
              style={{ width: "auto" }}
              value={firDate}
              onChange={(e) => setFirDate(e.target.value)}
            />
          </label>
          <div className={`ui-alert ${regime.regime === "IPC" ? "info" : "ok"}`} style={{ margin: 0, flex: 1 }}>
            <BadgeCheck size={16} />
            <span>{regime.note}</span>
          </div>
        </div>
      </section>

      {/* Search & Filters */}
      <div className="ui-toolbar">
        <div className="ui-search-box">
          <Search size={15} />
          <input
            type="text"
            className="ui-input"
            placeholder="Search old or new section (e.g. IPC 420, BNS 103, 304A, 406, 436A, theft, hurt)…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            aria-label="Search IPC BNS sections"
          />
        </div>
        <div className="ui-tabs" style={{ margin: 0 }}>
          {([
            ["ALL", "All"],
            ["CHANGED", "Penalty Changed"],
            ["EXCLUDED", "S.479 Excluded"],
            ["BAILABLE", "Bailable"],
            ["PROCEDURE", "CrPC ↔ BNSS"],
          ] as const).map(([key, label]) => (
            <button
              key={key}
              type="button"
              className={`ui-tab ${filter === key ? "active" : ""}`}
              onClick={() => setFilter(key)}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      <p style={{ margin: "0 0 14px", fontSize: 12.5, color: "var(--app-text-muted)" }}>
        Showing <b style={{ color: "var(--app-text)" }}>{filtered.length}</b> of {IPC_BNS_MAPPINGS.length} verified section mappings
      </p>

      {/* Comparison Cards */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(460px, 1fr))", gap: 14 }}>
        {filtered.map((m) => (
          <article className="ui-card" key={`${m.old_code}-${m.old_section}`}>
            <div className="ui-card-head" style={{ marginBottom: 12 }}>
              <div>
                <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                  <span className="badge-sm neutral">{m.old_code} {m.old_section}</span>
                  <ArrowRight size={13} style={{ color: "var(--app-accent)" }} />
                  <span className="badge-sm ok">{m.new_code} {m.new_section}</span>
                </div>
                <h3 style={{ marginTop: 8 }}>{m.offence}</h3>
              </div>
              <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end", gap: 6 }}>
                {m.punishment_changed && <span className="badge-sm warn">Penalty Changed</span>}
                {m.death_or_life && <span className="badge-sm err">S.479 Excluded</span>}
                {!m.death_or_life && (
                  <span className={`badge-sm ${m.bailable ? "ok" : "neutral"}`}>
                    {m.bailable ? "Bailable" : "Non-bailable"}
                  </span>
                )}
              </div>
            </div>

            <div className="form-grid" style={{ gap: 10, marginBottom: 12 }}>
              <div className="trace-item" style={{ flexDirection: "column", gap: 3 }}>
                <small style={{ color: "var(--app-amber)" }}>OLD ({m.old_code} {m.old_section})</small>
                <span style={{ fontSize: 12.5, color: "var(--app-text)" }}>{m.old_punishment}</span>
              </div>
              <div className="trace-item" style={{ flexDirection: "column", gap: 3 }}>
                <small style={{ color: "var(--app-green)" }}>NEW ({m.new_code} {m.new_section})</small>
                <span style={{ fontSize: 12.5, color: "var(--app-text)" }}>{m.new_punishment}</span>
              </div>
            </div>

            <p style={{ margin: 0, fontSize: 12.5, lineHeight: 1.5, color: "var(--app-text-muted)" }}>
              <BookOpenCheck size={13} style={{ verticalAlign: "-2px", marginRight: 6, color: "var(--app-accent)" }} />
              {m.change_note}
            </p>
          </article>
        ))}
      </div>

      <div className="ui-alert info" style={{ marginTop: 20 }}>
        <AlertTriangle size={16} />
        <span>
          <b>Trust &amp; Verification Notice:</b> Mapping table covers key undertrial sections effective 1 July 2024 (BNS/BNSS vs IPC/CrPC). Always confirm the exact sub-section and sentence ceiling against the official Gazette / Bare Act before filing in court.
        </span>
      </div>
    </AppShell>
  );
}
