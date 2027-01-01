"use client";

import Link from "next/link";
import { ArrowRight, BookOpenCheck, Scale } from "lucide-react";
import { getGoverningRegime, lookupLocalSection } from "../../lib/ipcBnsMap";

export function SectionComparisonPanel({
  sections,
  referenceDate,
}: {
  sections: string[];
  referenceDate?: string | null;
}) {
  const regime = getGoverningRegime(referenceDate);
  const rows = sections.map((label) => ({
    label,
    mapping: lookupLocalSection(label),
  }));

  return (
    <section className="ui-card" style={{ marginBottom: 20 }} aria-label="Old vs New Law Section Comparison">
      <div className="ui-card-head">
        <div>
          <h2 style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <BookOpenCheck size={17} style={{ color: "var(--app-accent)" }} />
            Old vs New Law Comparison (IPC ↔ BNS)
          </h2>
          <p>{regime.note}</p>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
          <span className={`badge-sm ${regime.regime === "IPC" ? "warn" : regime.regime === "BNS" ? "ok" : "neutral"}`}>
            <Scale size={11} /> {regime.regime === "UNKNOWN" ? "Date check needed" : `${regime.regime} Penalty Applies`}
          </span>
          <Link href="/sections" className="ui-link">
            Full mapper <ArrowRight size={13} />
          </Link>
        </div>
      </div>

      {rows.length === 0 ? (
        <p style={{ margin: 0, fontSize: 13, color: "var(--app-text-muted)" }}>
          No sections recorded yet. Verify FIR / charge-sheet before computing statutory eligibility.
        </p>
      ) : (
        <div className="ui-table-wrap">
          <table className="ui-table">
            <thead>
              <tr>
                <th>Charged Section</th>
                <th>Old → New Mapping</th>
                <th>Old Penalty (IPC/CrPC)</th>
                <th>New Penalty (BNS/BNSS)</th>
                <th>Flag</th>
              </tr>
            </thead>
            <tbody>
              {rows.map(({ label, mapping }) =>
                mapping ? (
                  <tr key={label}>
                    <td>
                      <span className="cell-primary">{label}</span>
                      <span className="cell-sub">{mapping.offence}</span>
                    </td>
                    <td>
                      <span className="badge-sm neutral">{mapping.old_code} {mapping.old_section}</span>{" "}
                      <ArrowRight size={12} style={{ verticalAlign: "-2px", color: "var(--app-accent)" }} />{" "}
                      <span className="badge-sm ok">{mapping.new_code} {mapping.new_section}</span>
                    </td>
                    <td style={{ fontSize: 12.5 }}>{mapping.old_punishment}</td>
                    <td style={{ fontSize: 12.5 }}>{mapping.new_punishment}</td>
                    <td>
                      {mapping.death_or_life ? (
                        <span className="badge-sm err">S.479 Excluded</span>
                      ) : mapping.punishment_changed ? (
                        <span className="badge-sm warn">Changed</span>
                      ) : (
                        <span className="badge-sm ok">Same cap</span>
                      )}
                    </td>
                  </tr>
                ) : (
                  <tr key={label}>
                    <td className="num"><b>{label}</b></td>
                    <td colSpan={3} style={{ color: "var(--app-text-muted)", fontSize: 12.5 }}>
                      Not in built-in quick table — verify exact BNS equivalent against the official Gazette / Bare Act.
                    </td>
                    <td><span className="badge-sm warn">Manual check</span></td>
                  </tr>
                )
              )}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
