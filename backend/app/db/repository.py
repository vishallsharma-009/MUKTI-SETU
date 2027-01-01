from __future__ import annotations

import logging
import json
import os
import re
import tempfile
import threading
from copy import deepcopy
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

from app.config.settings import settings

logger = logging.getLogger(__name__)


def _normalize_fir(fir: str | None) -> str:
    if not fir:
        return ""
    cleaned = re.sub(r"^fir\s*(?:no\.?|number|#)?\s*", "", fir.strip(), flags=re.IGNORECASE)
    return re.sub(r"[^\w]", "", cleaned).lower()


class MockRepository:
    """Small durable JSON repository for offline mode.

    It is intentionally shaped like the PostgreSQL repository so the offline
    demo also survives API restarts and preserves its audit trail.
    """

    name = "mock-file"

    def __init__(self, path: str | Path | None = None) -> None:
        self._path = Path(path or (Path(__file__).parents[2] / "data" / "mock_state.json"))
        self._state: dict[str, Any] = self._load()

    def _seed_data(self) -> dict[str, Any]:
        mock_db_path = Path(__file__).parents[2] / "data" / "mock_db.json"
        try:
            return json.loads(mock_db_path.read_text(encoding="utf-8"))
        except (FileNotFoundError, json.JSONDecodeError, OSError):
            return {"prisoners": [], "cases": []}

    def _load(self) -> dict[str, Any]:
        seed = self._seed_data()
        prisoners_map: dict[str, dict[str, Any]] = {p["id"]: deepcopy(p) for p in seed.get("prisoners", [])}
        cases_map: dict[str, dict[str, Any]] = {c["id"]: deepcopy(c) for c in seed.get("cases", [])}

        try:
            payload = json.loads(self._path.read_text(encoding="utf-8"))
            for p in payload.get("prisoners", []):
                prisoners_map[p["id"]] = deepcopy(p)
            for c in payload.get("cases", []):
                cases_map[c["id"]] = deepcopy(c)
            return {
                "prisoners": prisoners_map,
                "cases": cases_map,
                "decisions": payload.get("decisions", {}),
                "workflow_events": payload.get("workflow_events", {}),
                "truth_discovery": payload.get("truth_discovery", {}),
            }
        except (FileNotFoundError, json.JSONDecodeError, OSError):
            return {
                "prisoners": prisoners_map,
                "cases": cases_map,
                "decisions": {},
                "workflow_events": {},
                "truth_discovery": {},
            }

    def _save(self) -> None:
        self._path.parent.mkdir(parents=True, exist_ok=True)
        state_to_save = {
            "prisoners": list(self._state["prisoners"].values()),
            "cases": list(self._state["cases"].values()),
            "decisions": self._state["decisions"],
            "workflow_events": self._state["workflow_events"],
            "truth_discovery": self._state["truth_discovery"],
        }
        fd, temporary = tempfile.mkstemp(prefix="mock-state-", suffix=".json", dir=self._path.parent)
        try:
            with os.fdopen(fd, "w", encoding="utf-8") as stream:
                json.dump(state_to_save, stream, ensure_ascii=False, indent=2)
                stream.flush()
                os.fsync(stream.fileno())
            Path(temporary).replace(self._path)
        finally:
            if os.path.exists(temporary):
                os.unlink(temporary)

    @property
    def available(self) -> bool:
        return True

    def get_prisoners(self) -> list[dict[str, Any]]:
        return deepcopy(list(self._state["prisoners"].values()))

    def get_prisoner(self, prisoner_id: str) -> dict[str, Any] | None:
        prisoner = self._state["prisoners"].get(prisoner_id)
        return deepcopy(prisoner) if prisoner else None

    def save_prisoner(self, prisoner: dict[str, Any]) -> None:
        self._state["prisoners"][prisoner["id"]] = deepcopy(prisoner)
        self._save()

    def get_cases(self) -> list[dict[str, Any]]:
        return deepcopy(list(self._state["cases"].values()))

    def get_case(self, case_id: str) -> dict[str, Any] | None:
        case = self._state["cases"].get(case_id)
        return deepcopy(case) if case else None

    def get_case_by_fir(self, fir_number: str) -> dict[str, Any] | None:
        norm = _normalize_fir(fir_number)
        if not norm:
            return None
        for case in self._state["cases"].values():
            if _normalize_fir(case.get("fir_number")) == norm:
                return deepcopy(case)
        return None

    def save_case(self, case: dict[str, Any]) -> None:
        self._state["cases"][case["id"]] = deepcopy(case)
        self._save()

    def add_case_document(self, case_id: str, doc: dict[str, Any]) -> None:
        case = self._state["cases"].get(case_id)
        if case:
            docs = case.setdefault("documents_list", [])
            docs.append(deepcopy(doc))
            case["documents"] = len(docs)
            self._save()

    def get_decision(self, case_id: str) -> dict[str, Any] | None:
        decision = self._state["decisions"].get(case_id)
        return deepcopy(decision) if decision else None

    def save_decision(self, case_id: str, decision: dict[str, Any]) -> None:
        self._state["decisions"][case_id] = deepcopy(decision)
        self._save()

    def add_workflow_event(
        self, case_id: str, action: str, actor: str, note: str, event: dict[str, Any] | None = None,
    ) -> None:
        record = deepcopy(event) if event else {
            "action": action,
            "actor": actor,
            "actor_id": actor,
            "actor_role": None,
            "note": note,
            "at": datetime.now(timezone.utc).isoformat(),
        }
        self._state["workflow_events"].setdefault(case_id, []).append(record)
        self._save()

    append_workflow_event = add_workflow_event

    def load_workflow_events(self, case_id: str) -> list[dict[str, Any]]:
        return deepcopy(self._state["workflow_events"].get(case_id, []))

    def log_truth_discovery(self, case_id: str, fields: list[dict[str, Any]]) -> None:
        self._state["truth_discovery"][case_id] = deepcopy(fields)
        self._save()


def _normalize_db_url(url: str) -> str:
    if url.startswith("postgres://"):
        return "postgresql://" + url[len("postgres://"):]
    return url


def _row_to_prisoner(row: tuple[Any, ...]) -> dict[str, Any]:
    return {
        "id": row[0],
        "prison_number": row[1],
        "name": row[2],
        "gender": row[3] or "Not provided",
        "age": row[4],
        "prison_name": row[5],
        "district": row[6],
        "state": row[7],
        "risk": "Low",
    }


def _row_to_case(row: tuple[Any, ...]) -> dict[str, Any]:
    sections = row[4] if isinstance(row[4], list) else (json.loads(row[4]) if row[4] else [])
    documents_list = row[10] if isinstance(row[10], list) else (json.loads(row[10]) if row[10] else [])
    max_years_raw = row[6]
    max_years: int | float | None = None
    if max_years_raw is not None:
        val = float(max_years_raw)
        max_years = int(val) if val.is_integer() else val
    custody = row[5].isoformat() if hasattr(row[5], "isoformat") else (str(row[5]) if row[5] else None)
    return {
        "id": row[0],
        "prisoner_id": row[1],
        "fir_number": row[2],
        "court": row[3],
        "sections": sections,
        "custody_start": custody,
        "maximum_sentence_years": max_years,
        "first_time_offender": row[7],
        "multiple_pending_cases": row[8],
        "punishable_by_death_or_life": row[9],
        "documents_list": documents_list,
        "documents": len(documents_list),
        "case_status": row[11] or "Undertrial",
        "next_hearing": row[12] or "Not scheduled",
    }


class PostgresRepository:
    """PostgreSQL-first persistence backed by backend/schema.sql.

    Reads and writes go directly to PostgreSQL so multiple devices and server
    instances share the exact same data. Automatic reconnect handles idle
    serverless Postgres drops (e.g., Neon / Supabase).
    """

    name = "postgres"

    _CASE_SELECT = (
        "SELECT id, prisoner_id, fir_number, court, sections, custody_start, "
        "maximum_sentence_years, first_time_offender, multiple_pending_cases, "
        "punishable_by_death_or_life, documents, case_status, next_hearing FROM cases"
    )
    _PRISONER_SELECT = (
        "SELECT id, prison_number, name, gender, age, prison_name, district, state FROM prisoners"
    )

    def __init__(self, url: str) -> None:
        import psycopg  # local import: optional dependency

        self._psycopg = psycopg
        self._url = _normalize_db_url(url)
        self._lock = threading.Lock()
        self._conn = self._psycopg.connect(self._url, connect_timeout=10)
        self._conn.autocommit = True
        self._fallback_mock = MockRepository()
        schema_path = Path(__file__).parents[2] / "schema.sql"
        with self._lock, self._conn.cursor() as cur:
            cur.execute(schema_path.read_text(encoding="utf-8"))
            cur.execute("SELECT 1")  # verify connectivity at startup
        self._seed_demo_records()

    def _reconnect_locked(self) -> None:
        try:
            if not self._conn.closed:
                self._conn.close()
        except Exception:
            pass
        self._conn = self._psycopg.connect(self._url, connect_timeout=10)
        self._conn.autocommit = True

    def _execute(self, sql: str, params: tuple[Any, ...] = (), fetch: str = "none") -> Any:
        with self._lock:
            for attempt in range(2):
                try:
                    if self._conn.closed:
                        self._reconnect_locked()
                    with self._conn.cursor() as cur:
                        cur.execute(sql, params)
                        if fetch == "one":
                            return cur.fetchone()
                        if fetch == "all":
                            return cur.fetchall()
                        return None
                except Exception as exc:
                    if attempt == 0:
                        logger.warning("Postgres operation failed (%s); reconnecting once.", exc)
                        try:
                            self._reconnect_locked()
                            continue
                        except Exception:
                            pass
                    raise

    def _seed_demo_records(self) -> None:
        """Seed the bundled records so workflow foreign keys work in a fresh DB."""
        data_path = Path(__file__).parents[2] / "data" / "mock_db.json"
        try:
            payload = json.loads(data_path.read_text(encoding="utf-8"))
            with self._lock, self._conn.cursor() as cur:
                for prisoner in payload.get("prisoners", []):
                    cur.execute(
                        "INSERT INTO prisoners (id, prison_number, name, gender, age, prison_name, district, state) "
                        "VALUES (%s,%s,%s,%s,%s,%s,%s,%s) ON CONFLICT (id) DO NOTHING",
                        (prisoner["id"], prisoner["prison_number"], prisoner["name"], prisoner.get("gender"),
                         prisoner.get("age"), prisoner["prison_name"], prisoner["district"], prisoner["state"]),
                    )
                for case in payload.get("cases", []):
                    cur.execute(
                        "INSERT INTO cases (id, prisoner_id, fir_number, court, sections, custody_start, "
                        "maximum_sentence_years, first_time_offender, multiple_pending_cases, punishable_by_death_or_life, "
                        "case_status, next_hearing) "
                        "VALUES (%s,%s,%s,%s,%s::jsonb,%s,%s,%s,%s,%s,%s,%s) ON CONFLICT (id) DO NOTHING",
                        (case["id"], case["prisoner_id"], case["fir_number"], case["court"],
                         json.dumps(case.get("sections", [])), case["custody_start"], case.get("maximum_sentence_years"),
                         case.get("first_time_offender"), case.get("multiple_pending_cases"),
                         case.get("punishable_by_death_or_life"),
                         case.get("case_status", "Undertrial"), case.get("next_hearing", "Not scheduled")),
                    )
        except Exception as exc:  # pragma: no cover - degraded path
            logger.warning("Could not seed bundled records: %s", exc)

    @property
    def available(self) -> bool:
        try:
            self._execute("SELECT 1", fetch="one")
            return True
        except Exception:  # pragma: no cover - degraded path
            return False

    def _write(self, sql: str, params: tuple[Any, ...] = ()) -> None:
        try:
            self._execute(sql, params)
        except Exception as exc:  # pragma: no cover - best-effort persistence
            logger.warning("Postgres write skipped: %s", exc)

    def get_prisoners(self) -> list[dict[str, Any]]:
        try:
            rows = self._execute(f"{self._PRISONER_SELECT} ORDER BY created_at DESC, id", fetch="all")
            return [_row_to_prisoner(row) for row in rows]
        except Exception as exc:
            logger.warning("Postgres get_prisoners fallback: %s", exc)
            return self._fallback_mock.get_prisoners()

    def get_prisoner(self, prisoner_id: str) -> dict[str, Any] | None:
        try:
            row = self._execute(f"{self._PRISONER_SELECT} WHERE id = %s", (prisoner_id,), fetch="one")
            return _row_to_prisoner(row) if row else None
        except Exception as exc:
            logger.warning("Postgres get_prisoner fallback: %s", exc)
            return self._fallback_mock.get_prisoner(prisoner_id)

    def save_prisoner(self, prisoner: dict[str, Any]) -> None:
        self._fallback_mock.save_prisoner(prisoner)
        self._write(
            "INSERT INTO prisoners (id, prison_number, name, gender, age, prison_name, district, state) "
            "VALUES (%s,%s,%s,%s,%s,%s,%s,%s) ON CONFLICT (id) DO UPDATE SET "
            "name=EXCLUDED.name, prison_number=EXCLUDED.prison_number, age=EXCLUDED.age, "
            "gender=EXCLUDED.gender, prison_name=EXCLUDED.prison_name, district=EXCLUDED.district, state=EXCLUDED.state",
            (prisoner["id"], prisoner.get("prison_number", prisoner["id"]), prisoner["name"], prisoner.get("gender"),
             prisoner.get("age"), prisoner.get("prison_name", "Not provided"), prisoner.get("district", "Not provided"),
             prisoner.get("state", "Not provided")),
        )

    def get_cases(self) -> list[dict[str, Any]]:
        try:
            rows = self._execute(f"{self._CASE_SELECT} ORDER BY updated_at DESC, id", fetch="all")
            return [_row_to_case(row) for row in rows]
        except Exception as exc:
            logger.warning("Postgres get_cases fallback: %s", exc)
            return self._fallback_mock.get_cases()

    def get_case(self, case_id: str) -> dict[str, Any] | None:
        try:
            row = self._execute(f"{self._CASE_SELECT} WHERE id = %s", (case_id,), fetch="one")
            return _row_to_case(row) if row else None
        except Exception as exc:
            logger.warning("Postgres get_case fallback: %s", exc)
            return self._fallback_mock.get_case(case_id)

    def get_case_by_fir(self, fir_number: str) -> dict[str, Any] | None:
        norm = _normalize_fir(fir_number)
        if not norm:
            return None
        for case in self.get_cases():
            if _normalize_fir(case.get("fir_number")) == norm:
                return case
        return None

    def save_case(self, case: dict[str, Any]) -> None:
        self._fallback_mock.save_case(case)
        self._write(
            "INSERT INTO cases (id, prisoner_id, fir_number, court, sections, custody_start, "
            "maximum_sentence_years, first_time_offender, multiple_pending_cases, punishable_by_death_or_life, "
            "documents, case_status, next_hearing) "
            "VALUES (%s,%s,%s,%s,%s::jsonb,%s,%s,%s,%s,%s,%s::jsonb,%s,%s) ON CONFLICT (id) DO UPDATE SET "
            "fir_number=EXCLUDED.fir_number, court=EXCLUDED.court, sections=EXCLUDED.sections, "
            "custody_start=EXCLUDED.custody_start, maximum_sentence_years=EXCLUDED.maximum_sentence_years, "
            "first_time_offender=EXCLUDED.first_time_offender, multiple_pending_cases=EXCLUDED.multiple_pending_cases, "
            "punishable_by_death_or_life=EXCLUDED.punishable_by_death_or_life, documents=EXCLUDED.documents, "
            "case_status=EXCLUDED.case_status, next_hearing=EXCLUDED.next_hearing, updated_at=NOW()",
            (case["id"], case["prisoner_id"], case.get("fir_number", "UNKNOWN"), case.get("court") or "Not provided",
             json.dumps(case.get("sections", [])), case.get("custody_start"), case.get("maximum_sentence_years"),
             case.get("first_time_offender"), case.get("multiple_pending_cases"), case.get("punishable_by_death_or_life"),
             json.dumps(case.get("documents_list", [])), case.get("case_status", "Undertrial"),
             case.get("next_hearing", "Not scheduled")),
        )

    def add_case_document(self, case_id: str, doc: dict[str, Any]) -> None:
        self._fallback_mock.add_case_document(case_id, doc)
        self._write(
            "UPDATE cases SET documents = COALESCE(documents, '[]'::jsonb) || jsonb_build_array(%s::jsonb), "
            "updated_at = NOW() WHERE id = %s",
            (json.dumps(doc), case_id),
        )

    def get_decision(self, case_id: str) -> dict[str, Any] | None:
        try:
            row = self._execute(
                "SELECT decision FROM decisions WHERE case_id = %s ORDER BY created_at DESC LIMIT 1",
                (case_id,),
                fetch="one",
            )
            if not row:
                return None
            return row[0] if isinstance(row[0], dict) else json.loads(row[0])
        except Exception as exc:
            logger.warning("Postgres get_decision fallback: %s", exc)
            return self._fallback_mock.get_decision(case_id)

    def save_decision(self, case_id: str, decision: dict[str, Any]) -> None:
        self._fallback_mock.save_decision(case_id, decision)
        self._write(
            "INSERT INTO decisions (case_id, rule_version, decision) VALUES (%s, %s, %s::jsonb)",
            (case_id, decision.get("rule_version", ""), json.dumps(decision)),
        )

    def add_workflow_event(
        self, case_id: str, action: str, actor: str, note: str, event: dict[str, Any] | None = None,
    ) -> None:
        self._fallback_mock.add_workflow_event(case_id, action, actor, note, event=event)
        event = event or {}
        self._write(
            "INSERT INTO workflow_events (case_id, action, actor, actor_role, note, created_at, "
            "previous_event_hash, event_hash, signature) VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s)",
            (
                case_id, action, event.get("actor_id", actor), event.get("actor_role"), note,
                event.get("at", datetime.now(timezone.utc).isoformat()),
                event.get("previous_event_hash"), event.get("event_hash"), event.get("signature"),
            ),
        )

    append_workflow_event = add_workflow_event

    def load_workflow_events(self, case_id: str) -> list[dict[str, Any]]:
        try:
            rows = self._execute(
                "SELECT action, actor, actor_role, note, created_at, previous_event_hash, event_hash, signature "
                "FROM workflow_events WHERE case_id = %s ORDER BY created_at, id",
                (case_id,),
                fetch="all",
            )
            if rows is not None:
                return [
                    {
                        "case_id": case_id,
                        "action": row[0], "actor": row[1], "actor_id": row[1], "actor_role": row[2],
                        "note": row[3], "at": row[4].isoformat() if hasattr(row[4], "isoformat") else str(row[4]),
                        "previous_event_hash": row[5], "event_hash": row[6], "signature": row[7],
                    }
                    for row in rows
                ]
        except Exception as exc:  # pragma: no cover - degraded path
            logger.warning("Could not load workflow events from Postgres: %s", exc)
        return self._fallback_mock.load_workflow_events(case_id)

    def log_truth_discovery(self, case_id: str, fields: list[dict[str, Any]]) -> None:
        self._fallback_mock.log_truth_discovery(case_id, fields)
        self._write(
            "INSERT INTO truth_discovery_log (case_id, field_name, resolved_value, resolved_source, "
            "confidence, detail) VALUES (%s, %s, %s, %s, %s, %s) ON CONFLICT DO NOTHING",
            (
                case_id,
                "batch",
                json.dumps([f.get("selected_value") for f in fields], default=str),
                ",".join(str(f.get("sources", [{}])[0].get("source", "")) for f in fields if f.get("sources")),
                None,
                json.dumps(fields, default=str),
            ),
        )


def get_repository() -> MockRepository | PostgresRepository:
    """Return Postgres when configured and reachable, else the mock repository.

    In CLOUD mode a missing/unreachable database is a hard error.
    """
    url = settings.db_url or settings.db_url_env
    if url:
        try:
            return PostgresRepository(url)
        except Exception as exc:
            logger.warning("Postgres unavailable (%s); falling back to mock persistence.", exc)
            if settings.is_cloud:
                raise RuntimeError(f"CLOUD mode requires a reachable DATABASE_URL: {exc}") from exc
    return MockRepository()
