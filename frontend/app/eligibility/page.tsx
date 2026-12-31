"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { AlertTriangle, ArrowRight, BadgeCheck, ShieldCheck } from "lucide-react";
import { api, type CaseBundle, type Decision } from "../../lib/api";
import { DEMO_CASES } from "../../lib/demoCases";
import { evaluateSection479 } from "../../lib/localRuleEngine";
import { AppShell, SkeletonCard, StatusBadge } from "../components";

export default function EligibilityPage() {
  const [tab, setTab] = useState<"screened" | "check">("screened");
  const [cases, setCases] = useState<CaseBundle[]>(() => Object.values(DEMO_CASES));

  // Live eligibility checker form state
  const [maxYears, setMaxYears] = useState(3);
  const [detentionDays, setDetentionDays] = useState(400);
  const [firstTime, setFirstTime] = useState(true);
  const [multiplePending, setMultiplePending] = useState(false);
  const [deathOrLife, setDeathOrLife] = useState(false);
  const [delayDays, setDelayDays] = useState(0);
  const [delayConfirmed, setDelayConfirmed] = useState(false);
  const [result, setResult] = useState<Decision>(() =>
    evaluateSection479({
      case_id: "SIMULATION",
      maximum_sentence_years: 3,
      detention_days: 400,
      first_time_offender: true,
      multiple_pending_cases: false,
      punishable_by_death_or_life: false,
    })
  );
  const [checking, setChecking] = useState(false);
  const [checkError, setCheckError] = useState<string | null>(null);

  useEffect(() => {
    api.cases().then(setCases).catch(() => {});
  }, []);

  async function runCheck(e: React.FormEvent) {
    e.preventDefault();
    setChecking(true);
    setCheckError(null);
    try {
      const decision = await api.simulate({
        maximum_sentence_years: maxYears,
        detention_days: detentionDays,
        first_time_offender: firstTime,
        multiple_pending_cases: multiplePending,
        punishable_by_death_or_life: deathOrLife,
        accused_delay_days: delayDays,
        accused_delay_confirmed: delayConfirmed,
        accused_delay_source: delayDays > 0 ? "reviewer-entry" : undefined,
      });
      setResult(decision);
    } catch (err) {
      setCheckError(err instanceof Error ? err.message : "Could not evaluate eligibility.");
    } finally {
      setChecking(false);
    }
  }

  const groups = [
    {
      title: "Eligible & Flagged for Bail Review",
      tone: "ok",
      items: (cases ?? []).filter((c) => c.decision.status === "ELIGIBLE" || c.decision.status === "ELIGIBLE_FLAGGED"),
    },
    {
      title: "Approaching Threshold (≥ 80%)",
      tone: "warn",
      items: (cases ?? []).filter((c) => c.decision.status === "APPROACHING"),
    },
    {
      title: "Needs Human Verification",
      tone: "warn",
      items: (cases ?? []).filter((c) => c.decision.status === "INSUFFICIENT_DATA"),
    },
    {
      title: "Ineligible (Statutory Exclusion) or Below Threshold",
      tone: "neutral",
      items: (cases ?? []).filter((c) => c.decision.status === "INELIGIBLE" || c.decision.status === "NOT_YET_ELIGIBLE"),
    },
  ];

  return (
    <AppShell
      title="Eligibility Checker"
      subtitle="Deterministic Section 479 BNSS screening — AI never calculates eligibility."
      breadcrumbs={[{ label: "Eligibility Checker" }]}
    >
      <div className="ui-tabs" role="tablist">
        <button
          type="button"
          role="tab"
          aria-selected={tab === "screened"}
          className={`ui-tab ${tab === "screened" ? "active" : ""}`}
          onClick={() => setTab("screened")}
        >
          Screened Cases ({cases?.length ?? 0})
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === "check"}
          className={`ui-tab ${tab === "check" ? "active" : ""}`}
          onClick={() => setTab("check")}
        >
          Check New Case
        </button>
      </div>

      {tab === "screened" ? (
        !cases ? (
          <SkeletonCard />
        ) : (
          groups.map((group) => (
            <section className="elig-section" key={group.title}>
              <div className="elig-section-head">
                <h3>{group.title}</h3>
                <span className={`badge-sm ${group.tone}`}>{group.items.length} cases</span>
              </div>

              {group.items.length === 0 ? (
                <div className="ui-card" style={{ color: "var(--app-text-muted)", fontSize: 13 }}>
                  No cases in this category.
                </div>
              ) : (
                <div className="ui-table-wrap">
                  <table className="ui-table">
                    <thead>
                      <tr>
                        <th>Prisoner / Case</th>
                        <th>Legal Basis</th>
                        <th>Qualifying / Threshold</th>
                        <th>Status</th>
                        <th>Next Step</th>
                      </tr>
                    </thead>
                    <tbody>
                      {group.items.map(({ case: r, prisoner: p, decision: d }) => (
                        <tr key={r.id}>
                          <td>
                            <span className="cell-primary">{p.name}</span>
                            <span className="cell-sub">{r.id} · {r.fir_number}</span>
                          </td>
                          <td>
                            <span className="cell-primary" style={{ fontWeight: 500 }}>{d.legal_basis}</span>
                            <span className="cell-sub">{d.outcome.replace(/_/g, " ")}</span>
                          </td>
                          <td className="num">
                            {d.qualifying_detention_days ?? d.detention_days ?? "—"} / {d.threshold_days ?? "—"} days
                          </td>
                          <td><StatusBadge status={d.status} /></td>
                          <td>
                            <div style={{ display: "flex", gap: 8 }}>
                              <Link href={`/cases/${r.id}`} className="ui-btn ui-btn-sm">
                                Details
                              </Link>
                              <Link href={`/workflow?case_id=${r.id}`} className="ui-btn ui-btn-sm">
                                Review <ArrowRight size={12} />
                              </Link>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          ))
        )
      ) : (
        <div className="elig-grid">
          <form className="ui-card" onSubmit={runCheck}>
            <div className="ui-card-head">
              <div>
                <h2>Enter Case Facts</h2>
                <p>Evaluated directly by the Python Section 479 rule engine</p>
              </div>
            </div>

            <div className="form-grid">
              <label className="form-field">
                Maximum sentence (years)
                <input
                  type="number"
                  min="0.5"
                  max="100"
                  step="0.5"
                  className="ui-input"
                  value={maxYears}
                  onChange={(e) => setMaxYears(Number(e.target.value))}
                />
              </label>

              <label className="form-field">
                Days in pre-trial custody
                <input
                  type="number"
                  min="0"
                  max="20000"
                  className="ui-input"
                  value={detentionDays}
                  onChange={(e) => setDetentionDays(Number(e.target.value))}
                />
              </label>

              <label className="form-field">
                Accused-caused delay (days)
                <input
                  type="number"
                  min="0"
                  max={detentionDays}
                  className="ui-input"
                  value={delayDays}
                  onChange={(e) => setDelayDays(Number(e.target.value))}
                />
              </label>

              <div className="form-field full" style={{ gap: 10, paddingTop: 4 }}>
                <label className="form-check">
                  <input type="checkbox" checked={firstTime} onChange={(e) => setFirstTime(e.target.checked)} />
                  First-time offender (applies 1/3 threshold under S.479(1) first proviso)
                </label>
                <label className="form-check">
                  <input type="checkbox" checked={multiplePending} onChange={(e) => setMultiplePending(e.target.checked)} />
                  Multiple pending cases / proceedings (S.479(2))
                </label>
                <label className="form-check">
                  <input type="checkbox" checked={deathOrLife} onChange={(e) => setDeathOrLife(e.target.checked)} />
                  Punishable by death or life imprisonment (opening exclusion)
                </label>
                <label className="form-check" style={{ opacity: delayDays > 0 ? 1 : 0.55 }}>
                  <input
                    type="checkbox"
                    disabled={delayDays === 0}
                    checked={delayConfirmed}
                    onChange={(e) => setDelayConfirmed(e.target.checked)}
                  />
                  Authorised reviewer confirmed accused-caused delay evidence
                </label>
              </div>
            </div>

            <div style={{ marginTop: 18 }}>
              <button type="submit" className="ui-btn ui-btn-primary" disabled={checking}>
                <ShieldCheck size={15} /> {checking ? "Evaluating…" : "Run Eligibility Check"}
              </button>
            </div>
          </form>

          <section className="ui-card">
            <div className="ui-card-head">
              <div>
                <h2>Rule Engine Decision</h2>
                <p>Full auditable trace for human review</p>
              </div>
              {result && <StatusBadge status={result.status} />}
            </div>

            {checkError && (
              <div className="ui-alert err">
                <AlertTriangle size={16} /> <span>{checkError}</span>
              </div>
            )}

            {!result && !checkError && (
              <div className="ui-empty">
                <b>Ready to evaluate</b>
                <p style={{ margin: 0 }}>Enter case facts on the left and click &ldquo;Run Eligibility Check&rdquo;.</p>
              </div>
            )}

            {result && (
              <>
                <div className={`ui-alert ${result.eligible ? "ok" : result.status === "INSUFFICIENT_DATA" ? "info" : "err"}`}>
                  {result.eligible ? <BadgeCheck size={16} /> : <AlertTriangle size={16} />}
                  <div>
                    <b style={{ display: "block" }}>{result.outcome.replace(/_/g, " ")}</b>
                    <small>{result.legal_basis} · {result.reasons[0]}</small>
                  </div>
                </div>

                <div className="form-grid" style={{ marginBottom: 14 }}>
                  <div className="trace-item" style={{ flexDirection: "column", gap: 2 }}>
                    <small>Qualifying Custody</small>
                    <b className="num" style={{ fontSize: 18 }}>{result.qualifying_detention_days ?? result.detention_days ?? "—"} days</b>
                  </div>
                  <div className="trace-item" style={{ flexDirection: "column", gap: 2 }}>
                    <small>Statutory Threshold</small>
                    <b className="num" style={{ fontSize: 18 }}>{result.threshold_days ?? "—"} days</b>
                  </div>
                </div>

                <div className="trace-list">
                  {result.trace.map((step, i) => (
                    <div className="trace-item" key={`${step.step}-${i}`}>
                      <div>
                        <b>{step.step}</b>
                        <small>{step.detail}</small>
                      </div>
                      <span className={`badge-sm ${step.result === "BLOCK" || step.result === "FAIL" ? "err" : step.result === "REVIEW_REQUIRED" || step.result === "TRIGGER" ? "warn" : "ok"}`}>
                        {step.result}
                      </span>
                    </div>
                  ))}
                </div>
              </>
            )}
          </section>
        </div>
      )}
    </AppShell>
  );
}

