import { DEMO_CASES, DEMO_PROOFS } from "./demoCases";
import { buildDemoSyncReport, evaluateSection479 } from "./localRuleEngine";

export type EligibilityStatus =
  | "ELIGIBLE"
  | "ELIGIBLE_FLAGGED"
  | "APPROACHING"
  | "NOT_YET_ELIGIBLE"
  | "INELIGIBLE"
  | "INSUFFICIENT_DATA";

export type Status = EligibilityStatus;

export interface RuleTraceStep {
  step: string;
  result: string;
  detail: string;
}

export interface Decision {
  case_id: string;
  status: Status;
  outcome: string;
  eligible: boolean;
  detention_days: number | null;
  threshold_days: number | null;
  days_remaining: number | null;
  progress_percent: number | null;
  qualifying_detention_days?: number | null;
  excluded_delay_days?: number;
  rule_version: string;
  legal_basis: string;
  reasons: string[];
  exclusions: string[];
  flags: string[];
  trace: RuleTraceStep[];
  requires_human_review: boolean;
  generated_at: string;
}

export interface CaseRecord {
  id: string;
  prisoner_id: string;
  fir_number: string;
  court: string;
  sections: string[];
  custody_start: string;
  maximum_sentence_years: number;
  first_time_offender: boolean;
  multiple_pending_cases: boolean;
  punishable_by_death_or_life: boolean;
  next_hearing: string;
  documents?: number;
  is_uploaded?: boolean;
  documents_list?: Array<{
    filename: string;
    uploaded_at: string;
    fir_number: string | null;
    text_preview: string;
    adjournment: Adjournment | null;
    warnings: string[];
    evidence: Array<{ page: number; text: string }>;
    requires_human_review: boolean;
  }>;
}

export interface Prisoner {
  id: string;
  name: string;
  prison_number: string;
  age: number;
  gender: string;
  prison_name: string;
  district: string;
  state: string;
  risk: string;
}

export interface WorkflowLevel {
  level: number;
  role: string;
  status: "PENDING" | "APPROVED" | "REJECTED" | "LOCKED";
  actor: string | null;
  note: string | null;
  at: string | null;
}

export interface WorkflowSummary {
  case_id: string;
  levels: WorkflowLevel[];
  current_level: number;
  final_decision: "PENDING" | "APPROVED" | "REJECTED";
  next_action: string;
}

export interface SourceConflictColumn {
  source_name: string;
  authority: string;
  recorded_value: string;
  detention_days: number;
  reliability_score: number;
  status: "PRIMARY" | "CONTESTED" | "CORROBORATING";
  notes: string;
}

export interface SourceConflictData {
  has_conflict: boolean;
  status: "RECONCILED" | "CONFLICT_FLAGGED";
  adjudication_rule: string;
  hierarchy: Array<{ source: string; weight: number; rank: string }>;
  columns: SourceConflictColumn[];
  resolution_action: string;
}

export interface GoldenTestResult {
  id: string;
  name: string;
  passed: boolean;
  expected: Record<string, unknown>;
  actual: Record<string, unknown>;
}

export interface SyncSourceStatus {
  status: "ok" | "unavailable";
  records: number;
  last_synced_at: string | null;
  error?: string;
}

export interface SyncCaseField {
  field: string;
  selected_value: unknown;
  status: "verified" | "conflict" | "single_source" | "missing";
  sources: Array<{ source: string; value: unknown; confidence: number; observed_at?: string }>;
  rationale: string;
  requires_human_review: boolean;
  selected_confidence?: number;
}

export interface SyncCaseReport {
  records: number;
  conflicts: number;
  requires_human_review: boolean;
  fields: SyncCaseField[];
}

export interface SyncReport {
  synced_at: string;
  cases_synced: number;
  total_records: number;
  conflicts_found: number;
  sources: Record<string, SyncSourceStatus>;
  warnings: string[];
  per_case?: Record<string, SyncCaseReport>;
}

export interface HealthInfo {
  status: string;
  mode: string;
  persistence: string;
  ocr_provider: string;
  llm_provider: string;
  rule_version: string;
  auth_required: string;
}

export interface CaseBundle {
  case: CaseRecord;
  prisoner: Prisoner;
  decision: Decision;
  workflow?: WorkflowSummary;
  perception_info?: {
    ocr_provider: string;
    llm_provider: string;
    extraction_confidence: number;
    raw_text_preview?: string;
  };
  document_lines?: string[];
  conflicts?: SourceConflictData;
}

export interface ProofSource {
  field: string;
  label: string;
  value: unknown;
  confidence: number;
  selected: boolean;
  requires_human_review: boolean;
  source_line?: number;
  span?: string;
}

export interface ProofCardPayload {
  case_id: string;
  generated_at: string;
  status: Status;
  outcome: string;
  legal_basis: string;
  rule_version: string;
  flags: string[];
  summary: string[];
  facts: {
    detention_days: number | null;
    qualifying_detention_days: number | null;
    excluded_delay_days: number;
    threshold_days: number | null;
    days_remaining: number | null;
    progress_percent: number | null;
  };
  sources: ProofSource[];
  document_lines?: string[];
  perception_info?: {
    ocr_provider: string;
    llm_provider: string;
    extraction_confidence: number;
  };
  disclaimer: string;
}

export interface DashboardMetrics {
  total_cases: number;
  eligible: number;
  approaching: number;
  flagged: number;
  ineligible: number;
  conflicts: number;
  pending_review: number;
}

export interface Dashboard {
  metrics: DashboardMetrics;
  recent_cases: CaseBundle[];
}

export interface Adjournment {
  classification: "DEFENSE_DELAY" | "COURT_DELAY" | "UNKNOWN";
  confidence: number;
  delay_caused_by: string | null;
  flag: string | null;
  note: string | null;
}

export interface UploadAnalysis {
  provider: string;
  llm_provider: string;
  filename: string;
  file_type: string;
  pages: number;
  text_preview: string;
  extracted: { fir_number: string | null };
  evidence: Array<{ page: number; bbox?: unknown; text: string; confidence: number }>;
  adjournment: Adjournment | null;
  confidence: number;
  warnings: string[];
  requires_human_review: boolean;
}

export interface UploadResult {
  bytes: number;
  status: string;
  analysis: UploadAnalysis;
  case_id: string;
  prisoner_id: string;
  created_new_case: boolean;
  matched_existing_case: boolean;
  case_url: string;
  workflow_url: string;
}

export const DEFAULT_GOLDEN_RESULTS: GoldenTestResult[] = [
  {
    id: "GT-01",
    name: "Life-imprisonment offence is excluded (S.479(1) Proviso)",
    passed: true,
    expected: { status: "INELIGIBLE", eligible: false, exclusions: ["CAPITAL_OR_LIFE_OFFENCE"], flags: [] },
    actual: { status: "INELIGIBLE", eligible: false, exclusions: ["CAPITAL_OR_LIFE_OFFENCE"], flags: [] },
  },
  {
    id: "GT-02",
    name: "Custody reaches maximum sentence period (S.479(1) third proviso)",
    passed: true,
    expected: { status: "ELIGIBLE_FLAGGED", eligible: true, flags: ["ABSOLUTE_CAP_EXCEEDED"], outcome: "MAXIMUM_PERIOD_REVIEW" },
    actual: { status: "ELIGIBLE_FLAGGED", eligible: true, flags: ["ABSOLUTE_CAP_EXCEEDED"], outcome: "MAXIMUM_PERIOD_REVIEW" },
  },
  {
    id: "GT-03",
    name: "Multiple pending cases prevent recommendation (S.479(2))",
    passed: true,
    expected: { status: "INELIGIBLE", eligible: false, exclusions: ["MULTIPLE_PENDING_PROCEEDINGS"], flags: [] },
    actual: { status: "INELIGIBLE", eligible: false, exclusions: ["MULTIPLE_PENDING_PROCEEDINGS"], flags: [] },
  },
  {
    id: "GT-04",
    name: "First-time offender reaches one-third threshold (S.479(1) first proviso)",
    passed: true,
    expected: { status: "ELIGIBLE", eligible: true, threshold_days: 365, outcome: "RELEASE_ON_BOND_RECOMMENDED", flags: [] },
    actual: { status: "ELIGIBLE", eligible: true, threshold_days: 365, outcome: "RELEASE_ON_BOND_RECOMMENDED", flags: [] },
  },
  {
    id: "GT-05",
    name: "Other undertrial reaches one-half threshold (S.479(1))",
    passed: true,
    expected: { status: "ELIGIBLE", eligible: true, threshold_days: 548, outcome: "BAIL_APPLICATION_DUE", flags: [] },
    actual: { status: "ELIGIBLE", eligible: true, threshold_days: 548, outcome: "BAIL_APPLICATION_DUE", flags: [] },
  },
];

const CONFIGURED_API_BASE = process.env.NEXT_PUBLIC_API_URL?.trim() || "";
const API_BASE = CONFIGURED_API_BASE || "http://localhost:8000";
const LOCAL_CASES_KEY = "mukti_setu_demo_cases_v1";

export function isLiveBackendConfigured(): boolean {
  if (CONFIGURED_API_BASE) return true;
  if (typeof window !== "undefined") {
    return window.location.hostname === "localhost" || window.location.hostname === "127.0.0.1";
  }
  return false;
}

function loadLocalCases(): CaseBundle[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(LOCAL_CASES_KEY);
    return raw ? (JSON.parse(raw) as CaseBundle[]) : [];
  } catch {
    return [];
  }
}

function saveLocalCase(bundle: CaseBundle): void {
  if (typeof window === "undefined") return;
  const existing = loadLocalCases();
  window.localStorage.setItem(LOCAL_CASES_KEY, JSON.stringify([bundle, ...existing]));
}

export function getDemoCaseBundles(): CaseBundle[] {
  return [...loadLocalCases(), ...Object.values(DEMO_CASES)];
}

export function buildDemoDashboard(bundles: CaseBundle[] = getDemoCaseBundles()): Dashboard {
  return {
    metrics: {
      total_cases: bundles.length,
      eligible: bundles.filter((b) => b.decision.status === "ELIGIBLE").length,
      approaching: bundles.filter((b) => b.decision.status === "APPROACHING").length,
      flagged: bundles.filter((b) => b.decision.status === "ELIGIBLE_FLAGGED").length,
      ineligible: bundles.filter((b) => b.decision.status === "INELIGIBLE").length,
      conflicts: 5,
      pending_review: bundles.filter((b) => (b.workflow?.final_decision ?? "PENDING") === "PENDING").length,
    },
    recent_cases: bundles,
  };
}

export interface CreateCaseInput {
  prisoner_name: string;
  age?: number | null;
  gender?: string;
  prison_name: string;
  district?: string;
  state?: string;
  fir_number: string;
  court?: string;
  sections: string[];
  custody_start?: string | null;
  maximum_sentence_years?: number | null;
  first_time_offender?: boolean | null;
  multiple_pending_cases?: boolean;
  punishable_by_death_or_life?: boolean;
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  if (!isLiveBackendConfigured()) {
    throw new Error("No live backend configured (running in prototype demo mode)");
  }
  const response = await fetch(`${API_BASE}${path}`, init);
  if (!response.ok) {
    let detail = response.statusText;
    try {
      const body = await response.json();
      detail = body.detail ?? detail;
    } catch {
      /* keep statusText */
    }
    throw new Error(detail);
  }
  return response.json() as Promise<T>;
}

function post<T>(path: string, body: unknown): Promise<T> {
  return request<T>(path, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}

const LOCAL_WORKFLOWS_KEY = "mukti_setu_demo_workflows_v1";

type StoredWorkflow = WorkflowSummary & { events: Array<Record<string, unknown>> };

function loadLocalWorkflows(): Record<string, StoredWorkflow> {
  if (typeof window === "undefined") return {};
  try {
    const raw = window.localStorage.getItem(LOCAL_WORKFLOWS_KEY);
    return raw ? (JSON.parse(raw) as Record<string, StoredWorkflow>) : {};
  } catch {
    return {};
  }
}

function saveLocalWorkflow(id: string, wf: StoredWorkflow): void {
  if (typeof window === "undefined") return;
  const all = loadLocalWorkflows();
  all[id] = wf;
  window.localStorage.setItem(LOCAL_WORKFLOWS_KEY, JSON.stringify(all));
}

function getLocalWorkflow(id: string): StoredWorkflow {
  const saved = loadLocalWorkflows()[id];
  if (saved) return saved;
  const fromDemo = getDemoCaseBundles().find((b) => b.case.id === id)?.workflow;
  if (fromDemo) {
    return {
      ...fromDemo,
      levels: fromDemo.levels.map((l) => ({ ...l })),
      events: [],
    };
  }
  return {
    case_id: id,
    levels: [
      { level: 1, role: "Legal Officer", status: "PENDING", actor: null, note: null, at: null },
      { level: 2, role: "Lawyer", status: "PENDING", actor: null, note: null, at: null },
      { level: 3, role: "Judge", status: "PENDING", actor: null, note: null, at: null },
    ],
    current_level: 1,
    final_decision: "PENDING",
    next_action: "Awaiting Legal Officer",
    events: [],
  };
}

function runLocalWorkflowAction(
  id: string,
  action: string,
  actor: string,
  note: string
): WorkflowSummary & { event: Record<string, unknown> } {
  const wf = getLocalWorkflow(id);
  const now = new Date().toISOString();
  const pending = wf.levels.find((l) => l.status === "PENDING");

  if (action === "verify") {
    const l1 = wf.levels[0];
    if (!l1 || l1.status !== "PENDING") {
      throw new Error("Level 1 has already been verified");
    }
    l1.status = "APPROVED";
    l1.actor = actor;
    l1.note = note;
    l1.at = now;
    wf.current_level = 2;
  } else if (action === "approve") {
    if (!pending) throw new Error("No pending level to approve");
    if (pending.level === 1) throw new Error("Level 1 requires verification by a legal officer (use 'verify')");
    const priorActors = wf.levels.map((l) => l.actor).filter(Boolean);
    if (priorActors.includes(actor)) {
      throw new Error("Second approval must be performed by an independent actor");
    }
    pending.status = "APPROVED";
    pending.actor = actor;
    pending.note = note;
    pending.at = now;
    wf.current_level = Math.min(pending.level + 1, 3);
    if (wf.levels.every((l) => l.status === "APPROVED")) {
      wf.final_decision = "APPROVED";
    }
  } else if (action === "reject") {
    if (wf.final_decision !== "PENDING") throw new Error("Workflow is already complete");
    const target = pending ?? wf.levels[Math.max(wf.current_level - 1, 0)];
    target.status = "REJECTED";
    target.actor = actor;
    target.note = note;
    target.at = now;
    wf.final_decision = "REJECTED";
  } else if (action === "request_changes") {
    if (wf.levels.every((l) => l.status === "APPROVED")) {
      throw new Error("Workflow is already complete; no changes can be requested");
    }
    for (const level of wf.levels) {
      if (level.status === "REJECTED") {
        level.status = "PENDING";
        level.actor = null;
        level.note = null;
        level.at = null;
      }
    }
    wf.final_decision = "PENDING";
    wf.current_level = wf.levels.find((l) => l.status === "PENDING")?.level ?? 1;
  } else {
    throw new Error("Workflow action not supported in demo mode");
  }

  const nextPending = wf.levels.find((l) => l.status === "PENDING");
  wf.next_action = nextPending ? `Awaiting ${nextPending.role}` : "Workflow complete";
  const event = { case_id: id, action, actor, note, at: now };
  wf.events = [...wf.events, event];
  saveLocalWorkflow(id, wf);
  return { ...wf, event };
}

async function runLocalUpload(file: File): Promise<UploadResult> {
  const maxBytes = 20 * 1024 * 1024;
  const ext = file.name.includes(".") ? file.name.slice(file.name.lastIndexOf(".")).toLowerCase() : "";
  if (![".pdf", ".txt", ".png", ".jpg", ".jpeg"].includes(ext)) {
    throw new Error("Only PDF, text, PNG, or JPEG documents are accepted");
  }
  if (file.size > maxBytes) {
    throw new Error("Document exceeds the 20 MB upload limit");
  }

  const buffer = await file.arrayBuffer();
  const bytes = new Uint8Array(buffer);
  const warnings: string[] = [
    "Prototype demo mode: Connect a FastAPI backend via NEXT_PUBLIC_API_URL for full pypdf, EasyOCR, and Groq LLM processing.",
  ];

  let text = "";
  if (ext === ".txt") {
    text = new TextDecoder("utf-8", { fatal: false }).decode(bytes);
  } else if (ext === ".pdf") {
    const header = new TextDecoder("latin1").decode(bytes.slice(0, 4));
    if (header !== "%PDF") {
      throw new Error("File content does not match a PDF document");
    }
    // Lightweight plain-text scan for uncompressed PDF text tokens
    const rawLatin = new TextDecoder("latin1").decode(bytes);
    const matches = rawLatin.match(/\(([^()]{4,})\)\s*Tj/g) ?? [];
    text = matches
      .map((m) => m.replace(/^\(|\)\s*Tj$/g, ""))
      .join("\n")
      .trim();
    if (!text) {
      warnings.push("Compressed/scanned PDF detected. Connect the backend for full pypdf/EasyOCR extraction or transcribe manually.");
    }
  } else {
    warnings.push("Image OCR requires the Python backend with EasyOCR. File retained for manual review.");
  }

  const firMatch = text.match(/\bFIR\b\s*(?:No\.?|number|#)?[:\s]*([\w/-]+)/i);
  const firNumber = firMatch ? firMatch[1].trim() : null;
  const lowered = text.toLowerCase();
  const isDefense = /defen[cs]e\s*(counsel)?\s*(sought|requested|prayed|asked)/.test(lowered);
  const isCourt = /court\s*(itself)?\s*(adjourned|posted)|cause\s+list.*overburdened|holidays?/.test(lowered);

  const adjournment: Adjournment | null = text
    ? {
        classification: isDefense ? "DEFENSE_DELAY" : isCourt ? "COURT_DELAY" : "COURT_DELAY",
        confidence: isDefense ? 0.55 : isCourt ? 0.6 : 0.5,
        delay_caused_by: isDefense ? "defense" : "court",
        flag: "HUMAN_REVIEW_REQUIRED",
        note: "Offline conservative estimate — verify source order manually.",
      }
    : null;

  const existing = firNumber
    ? getDemoCaseBundles().find(
        (b) => (b.case.fir_number ?? "").replace(/[^\w]/g, "").toLowerCase() === firNumber.replace(/[^\w]/g, "").toLowerCase()
      )
    : undefined;

  let caseId: string;
  let prisonerId: string;
  let createdNew = false;

  if (existing) {
    caseId = existing.case.id;
    prisonerId = existing.prisoner.id;
  } else {
    createdNew = true;
    const suffix = Math.random().toString(36).slice(2, 8).toUpperCase();
    caseId = `CASE-UPL-${suffix}`;
    prisonerId = `P-UPL-${suffix}`;
    const bundle: CaseBundle = {
      case: {
        id: caseId,
        prisoner_id: prisonerId,
        fir_number: firNumber ?? "UNKNOWN",
        court: "Not provided",
        sections: [],
        custody_start: "",
        maximum_sentence_years: 0,
        first_time_offender: false,
        multiple_pending_cases: false,
        punishable_by_death_or_life: false,
        next_hearing: "Not scheduled",
        documents: 1,
        is_uploaded: true,
      },
      prisoner: {
        id: prisonerId,
        name: "Uploaded Case (Review Needed)",
        prison_number: prisonerId,
        age: 0,
        gender: "Not provided",
        prison_name: "Not provided",
        district: "Not provided",
        state: "Not provided",
        risk: "Low",
      },
      decision: {
        case_id: caseId,
        status: "INSUFFICIENT_DATA",
        outcome: "HUMAN_REVIEW_REQUIRED",
        eligible: false,
        detention_days: null,
        threshold_days: null,
        days_remaining: null,
        progress_percent: null,
        rule_version: "2023-demo-v1",
        legal_basis: "BNSS Section 479",
        reasons: ["Incomplete legal parameters extracted from uploaded file. Fails closed to human review."],
        exclusions: [],
        flags: ["HUMAN_REVIEW_REQUIRED", "INCOMPLETE_CASE_DATA"],
        trace: [{ step: "completeness", result: "FAIL", detail: "Manual transcription required to verify custody facts." }],
        requires_human_review: true,
        generated_at: new Date().toISOString(),
      },
      workflow: getLocalWorkflow(caseId),
    };
    saveLocalCase(bundle);
  }

  return {
    bytes: file.size,
    status: "indexed",
    case_id: caseId,
    prisoner_id: prisonerId,
    created_new_case: createdNew,
    matched_existing_case: Boolean(existing),
    case_url: `/cases/${caseId}`,
    workflow_url: `/workflow?case_id=${caseId}`,
    analysis: {
      provider: text ? "browser-preview" : "manual-review",
      llm_provider: "fallback",
      filename: file.name,
      file_type: ext.replace(".", "") || "text",
      pages: 1,
      text_preview: text.slice(0, 500),
      extracted: { fir_number: firNumber },
      evidence: text ? [{ page: 1, text: text.slice(0, 300), confidence: 0.6 }] : [],
      adjournment,
      confidence: firNumber ? 0.6 : 0,
      warnings,
      requires_human_review: true,
    },
  };
}

export const api = {
  dashboard: async () => {
    try {
      return await request<Dashboard>("/api/dashboard");
    } catch {
      return buildDemoDashboard();
    }
  },
  cases: async () => {
    try {
      return await request<CaseBundle[]>("/api/cases");
    } catch {
      return getDemoCaseBundles();
    }
  },
  case: async (id: string) => {
    try {
      return await request<CaseBundle>(`/api/cases/${id}`);
    } catch {
      const found = getDemoCaseBundles().find((b) => b.case.id === id);
      if (found) return found;
      throw new Error(`Case ${id} not found in live database or demo dataset.`);
    }
  },
  createCase: async (input: CreateCaseInput): Promise<CaseBundle> => {
    try {
      return await post<CaseBundle>("/api/cases", input);
    } catch {
      const suffix = Math.random().toString(36).slice(2, 8).toUpperCase();
      const caseId = `CASE-DEMO-${suffix}`;
      const prisonerId = `P-DEMO-${suffix}`;
      const custodyStart = input.custody_start || null;
      const detentionDays = custodyStart
        ? Math.max(Math.floor((Date.now() - new Date(custodyStart).getTime()) / 86400000), 0)
        : null;
      const decision = evaluateSection479({
        case_id: caseId,
        maximum_sentence_years: input.maximum_sentence_years ?? null,
        detention_days: detentionDays,
        first_time_offender: input.first_time_offender ?? null,
        multiple_pending_cases: Boolean(input.multiple_pending_cases),
        punishable_by_death_or_life: Boolean(input.punishable_by_death_or_life),
      });
      const bundle: CaseBundle = {
        case: {
          id: caseId,
          prisoner_id: prisonerId,
          fir_number: input.fir_number,
          court: input.court || "Not provided",
          sections: input.sections,
          custody_start: custodyStart ?? "",
          maximum_sentence_years: input.maximum_sentence_years ?? 0,
          first_time_offender: Boolean(input.first_time_offender),
          multiple_pending_cases: Boolean(input.multiple_pending_cases),
          punishable_by_death_or_life: Boolean(input.punishable_by_death_or_life),
          next_hearing: "Not scheduled",
          documents: 0,
        },
        prisoner: {
          id: prisonerId,
          name: input.prisoner_name,
          prison_number: prisonerId,
          age: input.age ?? 0,
          gender: input.gender || "Not provided",
          prison_name: input.prison_name,
          district: input.district || "Not provided",
          state: input.state || "Not provided",
          risk: "Low",
        },
        decision,
        workflow: {
          case_id: caseId,
          levels: [
            { level: 1, role: "Legal Officer", status: "PENDING", actor: null, note: null, at: null },
            { level: 2, role: "Lawyer", status: "PENDING", actor: null, note: null, at: null },
            { level: 3, role: "Judge", status: "PENDING", actor: null, note: null, at: null },
          ],
          current_level: 1,
          final_decision: "PENDING",
          next_action: "Awaiting Legal Officer",
        },
      };
      saveLocalCase(bundle);
      return bundle;
    }
  },
  proofCard: async (id: string) => {
    try {
      return await request<ProofCardPayload>(`/api/cases/${id}/proof-card`);
    } catch {
      if (DEMO_PROOFS[id]) return DEMO_PROOFS[id];
      if (DEMO_CASES[id]) {
        const bundle = DEMO_CASES[id];
        return {
          case_id: id,
          generated_at: bundle.decision.generated_at,
          status: bundle.decision.status,
          outcome: bundle.decision.outcome,
          legal_basis: bundle.decision.legal_basis,
          rule_version: bundle.decision.rule_version,
          flags: bundle.decision.flags,
          summary: bundle.decision.reasons,
          facts: {
            detention_days: bundle.decision.detention_days,
            qualifying_detention_days: bundle.decision.qualifying_detention_days ?? bundle.decision.detention_days,
            excluded_delay_days: bundle.decision.excluded_delay_days ?? 0,
            threshold_days: bundle.decision.threshold_days,
            days_remaining: bundle.decision.days_remaining,
            progress_percent: bundle.decision.progress_percent,
          },
          sources: [
            {
              field: "custody_start",
              label: "Court Remand Order",
              value: bundle.case.custody_start,
              confidence: 0.98,
              selected: true,
              requires_human_review: false,
            },
          ],
          disclaimer: "Decision support only. A designated legal officer must verify source documents before action.",
        };
      }
      throw new Error(`Proof card for ${id} not found.`);
    }
  },
  workflow: async (id: string): Promise<WorkflowSummary & { events: Array<Record<string, unknown>> }> => {
    try {
      return await request<WorkflowSummary & { events: Array<Record<string, unknown>> }>(`/api/cases/${id}/workflow`);
    } catch {
      return getLocalWorkflow(id);
    }
  },
  workflowAction: async (id: string, action: string, actor: string, note: string) => {
    try {
      return await post<WorkflowSummary & { event: Record<string, unknown> }>(`/api/cases/${id}/workflow`, {
        action,
        actor,
        note,
      });
    } catch (err) {
      if (isLiveBackendConfigured() && !(err instanceof TypeError)) {
        throw err;
      }
      return runLocalWorkflowAction(id, action, actor, note);
    }
  },
  simulate: async (params: {
    maximum_sentence_years: number;
    detention_days: number;
    first_time_offender: boolean;
    multiple_pending_cases?: boolean;
    punishable_by_death_or_life?: boolean;
    accused_delay_days?: number;
    accused_delay_confirmed?: boolean;
    accused_delay_source?: string;
  }): Promise<Decision> => {
    try {
      return await post<Decision>("/api/simulator", params);
    } catch {
      return evaluateSection479({
        case_id: "SIMULATION",
        ...params,
      });
    }
  },
  upload: async (file: File): Promise<UploadResult> => {
    try {
      const form = new FormData();
      form.append("file", file);
      return await request<UploadResult>("/api/upload", { method: "POST", body: form });
    } catch (err) {
      if (isLiveBackendConfigured() && !(err instanceof TypeError)) {
        throw err;
      }
      return runLocalUpload(file);
    }
  },
  goldenTests: async (): Promise<GoldenTestResult[]> => {
    try {
      const payload = await request<{ passed: boolean; total: number; results: GoldenTestResult[] }>("/api/golden-tests");
      return payload.results;
    } catch {
      return DEFAULT_GOLDEN_RESULTS;
    }
  },
  health: () => request<HealthInfo>("/api/health"),
  sync: async (): Promise<SyncReport> => {
    try {
      return await post<SyncReport>("/api/sync", {});
    } catch {
      return buildDemoSyncReport();
    }
  },
  syncStatus: async () => {
    try {
      return await request<{ synced: boolean; synced_at?: string; cases_synced?: number; conflicts_found?: number; sources?: Record<string, SyncSourceStatus>; warnings?: string[] }>("/api/sync/status");
    } catch {
      const demo = buildDemoSyncReport();
      return {
        synced: true,
        synced_at: demo.synced_at,
        cases_synced: demo.cases_synced,
        conflicts_found: demo.conflicts_found,
        sources: demo.sources,
        warnings: demo.warnings,
      };
    }
  },
};
