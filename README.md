<div align="center">

# ⚖️ MUKTI-SETU

**Statutory Compliance & Legal-Aid Decision Support Platform**

*Helping legal-aid officers, lawyers, and courts navigate the **IPC/CrPC → BNS/BNSS** transition and identify undertrial cases eligible for bail review under **Section 479 BNSS** — with deterministic rules, cross-source reconciliation, and mandatory human approval.*

<p>
  <a href="https://mukti-setu.vercel.app"><img src="https://img.shields.io/badge/Live_Demo-mukti--setu.vercel.app-0d9488?style=for-the-badge&logo=vercel&logoColor=white" alt="Live Demo" /></a>
  <a href="https://github.com/vishallsharma-009/MUKTI-SETU"><img src="https://img.shields.io/badge/GitHub-MUKTI--SETU-181717?style=for-the-badge&logo=github&logoColor=white" alt="GitHub" /></a>
</p>

<p>
  <img src="https://img.shields.io/badge/Python-3.12-3776AB?style=flat-square&logo=python&logoColor=white" alt="Python 3.12" />
  <img src="https://img.shields.io/badge/FastAPI-0.115-009688?style=flat-square&logo=fastapi&logoColor=white" alt="FastAPI" />
  <img src="https://img.shields.io/badge/Next.js-14-000000?style=flat-square&logo=next.js&logoColor=white" alt="Next.js 14" />
  <img src="https://img.shields.io/badge/TypeScript-5.7-3178C6?style=flat-square&logo=typescript&logoColor=white" alt="TypeScript" />
  <img src="https://img.shields.io/badge/PostgreSQL-16-4169E1?style=flat-square&logo=postgresql&logoColor=white" alt="PostgreSQL" />
  <img src="https://img.shields.io/badge/Docker-Ready-2496ED?style=flat-square&logo=docker&logoColor=white" alt="Docker" />
  <img src="https://img.shields.io/badge/Tests-47_Pytest_%7C_5_Golden-22c55e?style=flat-square" alt="Tests" />
</p>

[**Live Prototype**](https://mukti-setu.vercel.app) · [**IPC ↔ BNS Mapper**](https://mukti-setu.vercel.app/sections) · [**Eligibility Checker**](https://mukti-setu.vercel.app/eligibility) · [**5-Min Demo Script**](DEMO.md)

</div>

---

> [!IMPORTANT]
> **Working Prototype Notice:** MUKTI-SETU is a **decision-support prototype built with synthetic demo data** — it is **not** an automated release system and **not** legal advice. Every recommendation carries an auditable trace and requires verification by authorized human reviewers against official Bare Acts and court records.

---

## 🎯 The Problem

On **1 July 2024**, India replaced the **IPC (1860)** and **CrPC (1973)** with the **BNS (2023)** and **BNSS (2023)**. Overnight, legal-aid officers, lawyers, and jail staff faced three manual, error-prone tasks:

1. **Mapping old vs. new sections** (`IPC 304A → BNS 106(1)`, `IPC 406 → BNS 316(2)`, `CrPC 436A → BNSS 479`) and spotting where maximum punishments changed.
2. **Applying the right law by offence date** under **Article 20(1)** (pre-1 July 2024 offences retain the old IPC penalty ceiling).
3. **Screening Section 479 BNSS bail eligibility** across inconsistent records from Police (**CCTNS**), Courts (**e-Courts**), and Prisons (**e-Prisons**).

**MUKTI-SETU** brings all three workflows into one transparent, auditable, **neuro-symbolic** platform where **AI never decides eligibility** — deterministic code computes the law, and three independent humans make the final call.

---

## ✨ Key Features

| Feature | What It Does |
|---|---|
| **🔄 IPC/CrPC ↔ BNS/BNSS Law Mapper** | Bidirectional lookup across **19 verified key provisions**, side-by-side old vs. new punishment comparison, **Penalty Changed** alerts, **Article 20(1)** date-cutoff checker, and inline comparison inside every case page. |
| **⚖️ Deterministic S.479 Rule Engine** | Pure Python + versioned YAML policy (`2023-demo-v1`) evaluating exclusions, accused-delay confirmation gates, maximum-period caps, and `⅓` / `½` custody thresholds with a full step-by-step trace. |
| **🔎 Cross-Source Truth Discovery** | Pluggable `SourceAdapter` sync service normalizing **CCTNS**, **e-Courts**, and **e-Prisons** feeds (`court_order > prison_register > fir > ocr`), flagging conflicting dates/sentences automatically. |
| **🛡️ 3-Level Four-Eye Review** | Enforces **Legal Officer → Lawyer → Judge** approvals with no level skipping, role binding, independent-actor checks, and a **SHA-256 hash-chained, HMAC-signed** tamper-evident audit trail. |
| **📄 Document Intake & Manual Case Entry** | Upload court-order PDFs/images/text (20 MB limit, magic-byte check, optional EasyOCR + Groq LLM with conservative offline fallback) **or** add cases manually with instant eligibility screening. |
| **📊 Operational Multi-Page Console** | **9-page Next.js 14 / TypeScript** workspace with searchable/sortable Active Cases directory, **CSV export**, interactive threshold simulator, printable **Form-A** bail memo, and **UTRC 3-member bench** view. |
| **🔌 Offline-First Resilience** | Works in `LOCAL`, `HYBRID`, or `CLOUD` mode. Includes a deterministic TypeScript mirror (`localRuleEngine.ts`) verified **5/5** against the golden suite so the live Vercel prototype works cleanly even without a connected backend. |

---

## 🏛️ Architecture

```mermaid
flowchart LR
    subgraph Sources["Data Sources (Sanctioned / Mock Feeds)"]
        A1["CCTNS (Police FIRs)"]
        A2["e-Courts (Remand Orders)"]
        A3["e-Prisons (Custody Register)"]
        A4["PDF / Image Uploads"]
    end

    subgraph Perception["Perception Layer (Fails Closed)"]
        P1["pypdf / EasyOCR"]
        P2["Groq LLM / Conservative Fallback"]
    end

    subgraph Core["Deterministic Core (Zero AI Decisions)"]
        C1["SourceAdapter & Sync Service"]
        C2["Truth Discovery (reconciliation.py)"]
        C3["IPC ↔ BNS Mapper (19 Provisions)"]
        C4["Section 479 Rule Engine (YAML)"]
    end

    subgraph Trust["Human Authority & Persistence"]
        T1["Four-Eye Review (Officer → Lawyer → Judge)"]
        T2["SHA-256 + HMAC Audit Chain"]
        T3["PostgreSQL / Durable JSON State"]
    end

    UI["Next.js 14 Console (9 Pages)"]

    A1 & A2 & A3 --> C1 --> C2 --> C4
    A4 --> P1 --> P2 --> C4
    C3 --> C4
    C4 --> T1 --> T2 --> T3
    T3 <--> UI
```

---

## 🔄 Highlighted IPC/CrPC ↔ BNS/BNSS Changes Covered

| Old Provision | New Provision | Offence / Rule | Key Change |
|---|---|---|---|
| `IPC 304A` | `BNS 106(1)` | Causing death by negligence | Max penalty **2 yrs → 5 yrs** |
| `IPC 406` | `BNS 316(2)` | Criminal breach of trust | Max penalty **3 yrs → 5 yrs** |
| `IPC 379` | `BNS 303(2)` | Theft | Adds **community service** for first petty theft (< ₹5,000) |
| `IPC 323` | `BNS 115(2)` | Simple hurt | Fine cap **₹1,000 → ₹10,000** |
| `IPC 302` | `BNS 103(1)` | Murder | Death / life — **excluded under S.479(1)** |
| `CrPC 436A` | `BNSS 479` | Undertrial bail | Adds **⅓ rule for first-time offenders**; bars multiple proceedings (`S.479(2)`) |

*(Full 19-provision table available on [`/sections`](https://mukti-setu.vercel.app/sections) and in [`backend/app/core/rules/ipc_bns_mapping.yaml`](backend/app/core/rules/ipc_bns_mapping.yaml).)*

---

## 🖥️ Application Pages (9 Routes)

| Route | Section | Description |
|---|---|---|
| `/` | **Dashboard** | KPI summary, Section 479 status breakdown, data-source health, priority cases |
| `/cases` | **Active Cases** | Search, filter (Status / State / Category), sort, **CSV export**, and **`+ Add Case`** intake |
| `/cases/[id]` | **Case Detail** | Proof Card, Rule Checklist, Custody Ruler, **IPC ↔ BNS panel**, Form-A PDF memo, UTRC Bench View |
| `/sections` | **IPC ↔ BNS Mapper** | Bidirectional law lookup, **Article 20(1)** cutoff checker, changed-penalty filters |
| `/eligibility` | **Eligibility Checker** | Screened cases grouped by outcome + live rule-engine checker with full trace |
| `/upload` | **Document Intake** | Upload court orders/prison registers (PDF, PNG, JPG, TXT) for fact & adjournment extraction |
| `/workflow` | **Review Queue** | 3-level Four-Eye Review (`Legal Officer → Lawyer → Judge`) |
| `/sources` | **Data Sources** | Live feed sync status, **Run Sync Now**, and detected cross-source conflicts table |
| `/simulator` | **Threshold Simulator** | Interactive what-if threshold & accused-delay calculator |

---

## 🧰 Tech Stack

| Layer | Technologies |
|---|---|
| **Frontend** | Next.js 14 (App Router), React 18, TypeScript 5.7, GSAP, Lucide Icons |
| **Backend** | Python 3.12, FastAPI 0.115, Pydantic v2, PyYAML, HTTPX, PyPDF |
| **AI / Perception *(Optional)*** | EasyOCR + PyMuPDF (OCR), Groq API `llama3-70b-8192` (with conservative offline fallback) |
| **Database** | PostgreSQL 16 (`psycopg` v3, thread-safe access) with durable JSON fallback (`mock_state.json`) |
| **Security** | Signed Bearer Tokens, RBAC (`LEGAL_OFFICER`, `LAWYER`, `JUDGE`), SHA-256 + HMAC audit chain, ClamAV hook |
| **Testing & DevOps** | Pytest (47 tests), Golden Rule Fixtures (5/5), ESLint, Hardened non-root Docker, Vercel CI/CD |

---

## 🔌 REST API Reference (20 Endpoints)

| Method | Endpoint | Purpose |
|---|---|---|
| `GET` | `/api/health` | Runtime mode, persistence backend, OCR/LLM status, rule version |
| `GET` | `/api/golden-tests` | Run isolated golden rule-engine suite (`GT-01..GT-05`) |
| `GET` | `/api/dashboard` | Aggregated metrics and recent case bundles |
| `GET` | `/api/prisoners` | List all prisoner records |
| `GET` | `/api/cases` | List all case bundles with eligibility decisions |
| `POST` | `/api/cases` | Create a new case manually and evaluate S.479 eligibility |
| `GET` | `/api/cases/{case_id}` | Fetch full case bundle, decision, and workflow summary |
| `GET` | `/api/cases/{case_id}/proof-card` | Auditable evidence card with source hierarchy |
| `POST` | `/api/analyze` | Evaluate arbitrary `CaseFacts` via deterministic rule engine |
| `POST` | `/api/upload` | Upload PDF/image/text (max 20 MB, signature check, OCR/LLM intake) |
| `POST` | `/api/reconcile` | Truth Discovery reconciliation across source records |
| `POST` | `/api/sync` | Sync mock CCTNS/e-Courts/e-Prisons adapters and log conflicts |
| `GET` | `/api/sync/status` | Latest sync timestamp, record counts, and source health |
| `GET` | `/api/sections?q=` | Search IPC/CrPC ↔ BNS/BNSS section mappings |
| `POST` | `/api/sections/compare` | Compare case sections with Article 20(1) FIR-date check |
| `GET` | `/api/cases/{case_id}/workflow` | Read Four-Eye workflow state and audit events |
| `POST` | `/api/cases/{case_id}/workflow` | Execute `submit` / `verify` / `approve` / `reject` / `request_changes` |
| `POST` | `/api/workflow/approve/{level}` | Level-checked approval endpoint (`level`: `1`, `2`, or `3`) |
| `POST` | `/api/workflow/reject/{level}` | Level-checked rejection endpoint (`level`: `1`, `2`, or `3`) |
| `POST` | `/api/simulator` | What-if Section 479 threshold and accused-delay projection |

Interactive Swagger documentation is available locally at `http://127.0.0.1:8000/docs`.

---

## 📁 Project Structure

```text
MUKTI-SETU/
├── backend/
│   ├── app/
│   │   ├── main.py                       # FastAPI app (20 REST endpoints)
│   │   ├── models.py                     # Pydantic schemas & enums
│   │   ├── store.py                      # Case bundle assembler
│   │   ├── golden.py                     # Golden suite runner
│   │   ├── config/                       # settings.py (CLOUD secret guard) + settings.yaml
│   │   ├── core/
│   │   │   ├── auth.py                   # Signed bearer token & RBAC helpers
│   │   │   ├── rule_engine.py            # Deterministic S.479 evaluator
│   │   │   └── rules/
│   │   │       ├── section_479.yaml      # Versioned BNSS S.479 policy (2023-demo-v1)
│   │   │       └── ipc_bns_mapping.yaml  # 19 verified IPC/CrPC <-> BNS/BNSS mappings
│   │   ├── db/repository.py              # Thread-safe Postgres + atomic JSONB + Mock repo
│   │   └── services/
│   │       ├── perception.py             # pypdf + optional EasyOCR intake
│   │       ├── extractor.py              # Structured FIR/date/section regex extractor
│   │       ├── reconciliation.py         # Multi-source Truth Discovery
│   │       ├── section_mapper.py         # IPC <-> BNS lookup & Article 20(1) comparator
│   │       ├── sync.py                   # SourceAdapter Protocol & feed sync pipeline
│   │       ├── llm/                      # Groq provider + conservative offline fallback
│   │       └── workflow/four_eye.py      # 3-level workflow + SHA-256/HMAC audit chain
│   ├── tests/                            # 47 Pytest tests (9 files) + golden fixtures
│   ├── schema.sql                        # PostgreSQL schema (append-only audit trigger)
│   ├── run_golden.py                     # Standalone golden test runner
│   ├── Dockerfile                        # Hardened non-root container + HEALTHCHECK
│   └── .dockerignore
├── frontend/
│   ├── app/
│   │   ├── page.tsx                      # Dashboard
│   │   ├── cases/                        # Active Cases directory + [id] detail view
│   │   ├── sections/page.tsx             # IPC <-> BNS Law Mapper
│   │   ├── eligibility/page.tsx          # Eligibility Screening & Live Checker
│   │   ├── upload/page.tsx               # Document Intake Desk
│   │   ├── workflow/page.tsx             # 3-Level Review Queue
│   │   ├── sources/page.tsx              # Data Sources & Conflicts Monitor
│   │   ├── simulator/page.tsx            # Threshold Simulator
│   │   └── components/                   # AppShell, SectionComparisonPanel, ProofCard, etc.
│   └── lib/
│       ├── api.ts                        # Typed API client + prototype fallbacks
│       ├── localRuleEngine.ts            # Deterministic TS port (5/5 golden parity)
│       ├── ipcBnsMap.ts                  # Client-side IPC <-> BNS quick lookup
│       └── demoCases.ts                  # Synthetic demo cases & proofs
├── mock_data/                            # Sample CCTNS / e-Courts / e-Prisons JSON + PDFs
├── scripts/generate_sample_pdfs.py       # Generator for sample court-order PDFs
├── docker-compose.yml                    # api + web + optional postgres profile
├── .env.example                          # Safe environment template
└── DEMO.md                               # 5-minute walkthrough script
```

---

## 🚀 Quick Start (Local Development)

### 1. Clone the repository
```powershell
git clone https://github.com/vishallsharma-009/MUKTI-SETU.git
cd MUKTI-SETU
```

### 2. Start the Backend (Terminal 1)
```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
```
- API Docs: `http://127.0.0.1:8000/docs`
- Health check: `http://127.0.0.1:8000/api/health`
- *(On machines restricting `.venv` execution, run `python -m uvicorn app.main:app --reload --host 127.0.0.1 --port 8000` with system Python.)*

### 3. Start the Frontend (Terminal 2)
```powershell
cd frontend
npm install
npm run dev
```
- Web App: `http://localhost:3000`

### 4. Run with Docker *(Optional)*
```bash
cp .env.example .env
docker compose up --build                 # api + web (mock persistence)
docker compose --profile postgres up      # includes PostgreSQL 16
```

---

## ⚙️ Environment Variables

Copy [`.env.example`](.env.example) to `.env` before configuring optional integrations:

| Variable | Default | Purpose |
|---|---|---|
| `MODE` | `HYBRID` | `LOCAL` (fully offline), `HYBRID` (graceful fallback), `CLOUD` (strict DB + auth + secrets) |
| `NEXT_PUBLIC_API_URL` | `http://localhost:8000` | Backend base URL baked into the Next.js frontend build |
| `DATABASE_URL` | *(empty)* | Optional PostgreSQL DSN; auto-applies `schema.sql` on startup |
| `GROQ_API_KEY` | *(empty)* | Optional Groq API key; uses conservative offline fallback if unset |
| `GROQ_MODEL` | `llama3-70b-8192` | Groq model identifier |
| `OCR_PROVIDER` | `mock` | `mock` or `easyocr` (requires `pip install -r backend/requirements-ocr.txt`) |
| `AUTH_REQUIRED` | `false` | Forced `true` in `CLOUD` mode; requires signed bearer tokens |
| `AUTH_TOKEN_SECRET` | dev placeholder | Required non-default secret in `CLOUD` mode |
| `AUDIT_SIGNING_SECRET` | dev placeholder | Required non-default HMAC secret in `CLOUD` mode |
| `CORS_ORIGINS` | `http://localhost:3000,http://127.0.0.1:3000` | Comma-separated allowed browser origins |
| `CLAMAV_SOCKET` | *(empty)* | Optional ClamAV socket path; `CLOUD` uploads fail closed if unavailable |

---

## 🧪 Testing & Verification

```powershell
# Backend
cd backend
python run_golden.py       # GT-01..GT-05 deterministic rule checks (5/5 PASS)
python -m pytest -v        # 47 automated test functions across 9 test files
python -m compileall app   # Syntax validation

# Frontend
cd frontend
npx tsc --noEmit           # TypeScript strict check
npm run lint               # ESLint (0 errors, 0 warnings)
npm run build              # Production Next.js build (11 routes)
```

> **Note:** `backend/tests/` contains **47** Pytest functions (`34` pure-Python tests covering golden rules, engine edge cases, services, workflow, sync, and IPC↔BNS mapping + `13` FastAPI `TestClient` tests).

### Golden Test Suite (`GT-01`–`GT-05`)

| ID | Scenario | Expected Status | Legal Basis |
|---|---|---|---|
| `GT-01` | Life-imprisonment offence, 6 yrs custody | `INELIGIBLE` | S.479(1) opening exclusion |
| `GT-02` | 3 yr max sentence, 3 yrs + 1 day custody | `ELIGIBLE_FLAGGED` | S.479(1) third proviso |
| `GT-03` | Multiple pending proceedings | `INELIGIBLE` | S.479(2) |
| `GT-04` | First-time offender, `⅓` threshold met | `ELIGIBLE` | S.479(1) first proviso |
| `GT-05` | Other undertrial, `½` threshold met | `ELIGIBLE` | S.479(1) |

---

## 🔐 Security, Privacy & Design Safeguards

- **Zero AI in eligibility math:** LLMs only classify adjournment causes and always fail closed with `HUMAN_REVIEW_REQUIRED`.
- **Fail-fast production config:** `CLOUD` mode refuses to boot with default signing secrets and requires PostgreSQL + signed bearer tokens.
- **Tamper-evident audit log:** Every Four-Eye event is SHA-256 hash-chained and HMAC-signed, backed by an append-only PostgreSQL trigger.
- **Safe file intake:** Uploads enforce a 20 MB limit, extension allowlist, file-signature (magic bytes) checks, and optional ClamAV malware scanning.
- **Privacy note:** Never upload real personally identifiable prisoner records to a public demo or unapproved cloud API. Real-case pilots require institutional authorization, private/on-prem hosting, encrypted storage, and DPDP Act, 2023 compliance.

---

## 🗺️ Roadmap

- [ ] Deploy FastAPI backend + managed PostgreSQL (e.g., Render + Neon/Supabase) and link `NEXT_PUBLIC_API_URL`
- [ ] Add bulk CSV/Excel register import (`POST /api/import/csv`) for legal-aid clinics
- [ ] Add `/login` UI wired to real JWT/SSO bearer authentication
- [ ] Expand `ipc_bns_mapping.yaml` and `golden_tests.yaml` with legal expert review
- [ ] Add GitHub Actions CI running Pytest + `next build` on every Pull Request
- [ ] Upgrade `PostgresRepository` to `psycopg_pool` reading directly from PostgreSQL

---

## 🤝 Contributing

Contributions are welcome for educational and legal-aid research purposes:
1. Fork the repository and create a feature branch (`git checkout -b feature/your-feature`).
2. Keep `python run_golden.py`, `pytest`, and `npm run build` green before opening a Pull Request.
3. Never commit secrets, `.env` files, or real prisoner PII.

## 📄 License

No open-source license file has been added to this repository yet. Please contact the author before redistributing or using this code in commercial deployments.

---

<div align="center">

Built by **Vishal Sharma** · [@vishallsharma-009](https://github.com/vishallsharma-009)

*If MUKTI-SETU helped you learn or explore legal-tech engineering, consider giving the repo a ⭐!*

</div>
