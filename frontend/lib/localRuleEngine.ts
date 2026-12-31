import type { Decision, EligibilityStatus, RuleTraceStep, SyncReport } from "./api";

const RULE_VERSION = "2023-demo-v1";
const DAY_BASIS = 365;
const APPROACHING_PERCENT = 80;

export interface LocalCaseFacts {
  case_id?: string;
  maximum_sentence_years: number | null;
  detention_days: number | null;
  first_time_offender: boolean | null;
  multiple_pending_cases?: boolean | null;
  punishable_by_death_or_life?: boolean | null;
  accused_delay_days?: number;
  accused_delay_confirmed?: boolean;
  accused_delay_source?: string;
}

/**
 * Deterministic client-side port of backend/app/core/rule_engine.py
 * (Section 479 BNSS, ruleset 2023-demo-v1).
 * Used ONLY when no live FastAPI backend is connected so the prototype
 * remains genuinely interactive on frontend-only deployments.
 */
export function evaluateSection479(facts: LocalCaseFacts): Decision {
  const caseId = facts.case_id ?? "SIMULATION";
  const now = new Date().toISOString();
  const trace: RuleTraceStep[] = [];

  const makeDecision = (
    status: EligibilityStatus,
    outcome: string,
    eligible: boolean,
    thresholdDays: number | null,
    daysRemaining: number | null,
    reasons: string[],
    exclusions: string[],
    flags: string[],
    legalBasis: string,
    progress: number | null = null,
    qualifyingDays: number | null = null,
    excludedDelay = 0
  ): Decision => ({
    case_id: caseId,
    status,
    outcome,
    eligible,
    detention_days: facts.detention_days,
    threshold_days: thresholdDays,
    days_remaining: daysRemaining,
    progress_percent: progress,
    qualifying_detention_days: qualifyingDays,
    excluded_delay_days: excludedDelay,
    rule_version: RULE_VERSION,
    legal_basis: legalBasis,
    reasons,
    exclusions,
    flags,
    trace,
    requires_human_review: true,
    generated_at: now,
  });

  const missing: string[] = [];
  if (facts.first_time_offender === null || facts.first_time_offender === undefined) missing.push("first_time_offender");
  if (facts.multiple_pending_cases === null || facts.multiple_pending_cases === undefined) {
    // Default false only when omitted via simulator interface
    if (facts.multiple_pending_cases === null) missing.push("multiple_pending_cases");
  }
  if (facts.punishable_by_death_or_life === null) missing.push("punishable_by_death_or_life");
  if (facts.maximum_sentence_years === null || facts.maximum_sentence_years === undefined || facts.maximum_sentence_years <= 0) {
    missing.push("maximum_sentence_years");
  }
  if (facts.detention_days === null || facts.detention_days === undefined || facts.detention_days < 0) {
    missing.push("detention_days");
  }

  if (missing.length > 0) {
    trace.push({ step: "completeness", result: "FAIL", detail: `Missing: ${missing.join(", ")}` });
    return makeDecision(
      "INSUFFICIENT_DATA",
      "HUMAN_REVIEW_REQUIRED",
      false,
      null,
      null,
      ["Required facts are incomplete."],
      [],
      [],
      "BNSS Section 479"
    );
  }

  trace.push({ step: "completeness", result: "PASS", detail: "All mandatory facts are present." });

  // 1. Opening exclusion: death or life imprisonment
  if (Boolean(facts.punishable_by_death_or_life)) {
    const msg = "Section 479 relief is unavailable where death or life imprisonment is specified as a punishment.";
    trace.push({ step: "CAPITAL_OR_LIFE_OFFENCE", result: "BLOCK", detail: msg });
    return makeDecision(
      "INELIGIBLE",
      "STATUTORY_EXCLUSION",
      false,
      null,
      null,
      [msg],
      ["CAPITAL_OR_LIFE_OFFENCE"],
      [],
      "S.479(1) opening exclusion"
    );
  }
  trace.push({
    step: "CAPITAL_OR_LIFE_OFFENCE",
    result: "PASS",
    detail: "Section 479 relief is unavailable where death or life imprisonment is specified as a punishment.",
  });

  const maximumDays = Math.ceil(Number(facts.maximum_sentence_years) * DAY_BASIS);
  const actualDays = Math.floor(Number(facts.detention_days));
  const requestedDelay = Math.min(Math.max(Math.floor(facts.accused_delay_days ?? 0), 0), actualDays);

  if (requestedDelay > 0 && !facts.accused_delay_confirmed) {
    trace.push({
      step: "accused_delay",
      result: "REVIEW_REQUIRED",
      detail: "Accused-caused delay was supplied but not confirmed by an authorised reviewer.",
    });
    return makeDecision(
      "INSUFFICIENT_DATA",
      "HUMAN_REVIEW_REQUIRED",
      false,
      null,
      null,
      ["Accused-caused delay requires human confirmation before it can be excluded."],
      [],
      ["ACCUSED_DELAY_REQUIRES_CONFIRMATION"],
      "BNSS Section 479",
      null,
      actualDays,
      0
    );
  }

  const excludedDelay = facts.accused_delay_confirmed ? requestedDelay : 0;
  const qualifyingDays = Math.max(actualDays - excludedDelay, 0);
  trace.push({
    step: "accused_delay",
    result: excludedDelay > 0 ? "APPLIED" : "NONE",
    detail:
      excludedDelay > 0
        ? `Excluded ${excludedDelay} days supported by ${facts.accused_delay_source || "confirmed source"}.`
        : "No confirmed accused-caused delay excluded.",
  });

  // 2. Maximum-period proviso (precedes s.479(2))
  if (qualifyingDays >= maximumDays) {
    const msg = "Qualifying detention equals or exceeds the maximum sentence period. Immediate court review is required.";
    trace.push({ step: "absolute_cap", result: "TRIGGER", detail: msg });
    return makeDecision(
      "ELIGIBLE_FLAGGED",
      "MAXIMUM_PERIOD_REVIEW",
      true,
      maximumDays,
      0,
      [msg],
      [],
      ["ABSOLUTE_CAP_EXCEEDED"],
      "S.479(1) third proviso",
      100,
      qualifyingDays,
      excludedDelay
    );
  }
  trace.push({
    step: "absolute_cap",
    result: "PASS",
    detail: `Detention below the ${maximumDays}-day maximum sentence.`,
  });

  // 3. Multiple pending proceedings (s.479(2))
  if (Boolean(facts.multiple_pending_cases)) {
    const msg = "Release cannot be recommended while proceedings in more than one offence or case are pending.";
    trace.push({ step: "MULTIPLE_PENDING_PROCEEDINGS", result: "BLOCK", detail: msg });
    return makeDecision(
      "INELIGIBLE",
      "STATUTORY_EXCLUSION",
      false,
      null,
      null,
      [msg],
      ["MULTIPLE_PENDING_PROCEEDINGS"],
      [],
      "S.479(2)",
      null,
      qualifyingDays,
      excludedDelay
    );
  }
  trace.push({
    step: "MULTIPLE_PENDING_PROCEEDINGS",
    result: "PASS",
    detail: "Release cannot be recommended while proceedings in more than one offence or case are pending.",
  });

  // 4. Threshold rules: 1/3 first-time offender, 1/2 other undertrial
  const isFirst = Boolean(facts.first_time_offender);
  const numerator = 1;
  const denominator = isFirst ? 3 : 2;
  const thresholdDays = Math.ceil((maximumDays * numerator) / denominator);
  const daysRemaining = Math.max(thresholdDays - qualifyingDays, 0);
  const progress = Math.min(Math.round((qualifyingDays / thresholdDays) * 1000) / 10, 100);
  const legalBasis = isFirst ? "S.479(1) first proviso" : "S.479(1)";
  const outcomeEligible = isFirst ? "RELEASE_ON_BOND_RECOMMENDED" : "BAIL_APPLICATION_DUE";
  const categoryMsg = isFirst
    ? "First-time offender has served one-third of the maximum sentence."
    : "Undertrial has served one-half of the maximum sentence.";

  trace.push({
    step: "threshold",
    result: isFirst ? "FIRST_TIME_OFFENDER" : "OTHER_UNDERTRIAL",
    detail: `ceil(${maximumDays} x ${numerator}/${denominator}) = ${thresholdDays} days`,
  });

  let status: EligibilityStatus;
  let outcome: string;
  let eligible: boolean;
  let reason: string;

  if (qualifyingDays >= thresholdDays) {
    status = "ELIGIBLE";
    eligible = true;
    outcome = outcomeEligible;
    reason = `Qualifying detention of ${qualifyingDays} days meets the ${thresholdDays}-day threshold (${categoryMsg}).`;
  } else if (progress >= APPROACHING_PERCENT) {
    status = "APPROACHING";
    eligible = false;
    outcome = "PRIORITY_MONITORING";
    reason = `Threshold is approaching; ${daysRemaining} detention days remain.`;
  } else {
    status = "NOT_YET_ELIGIBLE";
    eligible = false;
    outcome = "CONTINUE_MONITORING";
    reason = `Threshold is not met; ${daysRemaining} detention days remain.`;
  }

  trace.push({ step: "decision", result: status, detail: reason });
  return makeDecision(
    status,
    outcome,
    eligible,
    thresholdDays,
    daysRemaining,
    [reason],
    [],
    [],
    legalBasis,
    progress,
    qualifyingDays,
    excludedDelay
  );
}

/**
 * Simulated feed sync report matching mock_data/{cctns,ecourts,eprisons}_entries.json.
 * Clearly labelled as demo data when no backend server is connected.
 */
export function buildDemoSyncReport(syncedAt = new Date().toISOString()): SyncReport {
  return {
    synced_at: syncedAt,
    cases_synced: 5,
    total_records: 18,
    conflicts_found: 5,
    warnings: [],
    sources: {
      fir: { status: "ok", records: 6, last_synced_at: syncedAt },
      court_order: { status: "ok", records: 7, last_synced_at: syncedAt },
      prison_register: { status: "ok", records: 5, last_synced_at: syncedAt },
    },
    per_case: {
      "CASE-1042": {
        records: 5,
        conflicts: 1,
        requires_human_review: true,
        fields: [
          {
            field: "custody_start",
            selected_value: "2024-01-15",
            status: "conflict",
            requires_human_review: true,
            rationale: "Selected court_order using source-authority priority; verify before approval.",
            sources: [
              { source: "fir", value: "2024-01-15", confidence: 0.95 },
              { source: "court_order", value: "2024-01-15", confidence: 0.98 },
              { source: "prison_register", value: "2024-01-17", confidence: 0.94 },
            ],
          },
        ],
      },
      "CASE-2088": {
        records: 4,
        conflicts: 2,
        requires_human_review: true,
        fields: [
          {
            field: "maximum_sentence_years",
            selected_value: 5,
            status: "conflict",
            requires_human_review: true,
            rationale: "Selected court_order over OCR read; verify before approval.",
            sources: [
              { source: "court_order", value: 5, confidence: 0.96 },
              { source: "ocr", value: 7, confidence: 0.61 },
            ],
          },
          {
            field: "custody_start",
            selected_value: "2023-08-02",
            status: "conflict",
            requires_human_review: true,
            rationale: "Selected fir over prison_register admission entry; verify before approval.",
            sources: [
              { source: "fir", value: "2023-08-02", confidence: 0.97 },
              { source: "prison_register", value: "2023-08-03", confidence: 0.95 },
            ],
          },
        ],
      },
      "CASE-3156": {
        records: 3,
        conflicts: 1,
        requires_human_review: true,
        fields: [
          {
            field: "custody_start",
            selected_value: "2025-02-12",
            status: "conflict",
            requires_human_review: true,
            rationale: "Selected court_order over prison_register; verify before approval.",
            sources: [
              { source: "court_order", value: "2025-02-12", confidence: 0.97 },
              { source: "prison_register", value: "2025-02-10", confidence: 0.92 },
            ],
          },
        ],
      },
      "CASE-5099": {
        records: 3,
        conflicts: 1,
        requires_human_review: true,
        fields: [
          {
            field: "custody_start",
            selected_value: "2022-11-22",
            status: "conflict",
            requires_human_review: true,
            rationale: "Selected court_order over prison_register entry predating FIR.",
            sources: [
              { source: "court_order", value: "2022-11-22", confidence: 0.89 },
              { source: "fir", value: "2022-11-22", confidence: 0.9 },
              { source: "prison_register", value: "2022-11-20", confidence: 0.88 },
            ],
          },
        ],
      },
    },
  };
}
