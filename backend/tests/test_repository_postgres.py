from __future__ import annotations

from datetime import date
from decimal import Decimal
import json
import threading

from app.db.repository import (
    PostgresRepository,
    _normalize_db_url,
    _row_to_case,
    _row_to_prisoner,
)


def test_normalize_db_url_upgrades_legacy_postgres_scheme() -> None:
    assert _normalize_db_url("postgres://user:pass@host/db") == "postgresql://user:pass@host/db"
    assert _normalize_db_url("postgresql://user:pass@host/db") == "postgresql://user:pass@host/db"


def test_row_to_prisoner_and_case_convert_postgres_types() -> None:
    p = _row_to_prisoner(("P-1", "TN-1", "Aarav", None, 29, "Puzhal", "Chennai", "Tamil Nadu"))
    assert p["id"] == "P-1"
    assert p["gender"] == "Not provided"

    c = _row_to_case((
        "CASE-1",
        "P-1",
        "FIR 10/2024",
        "Sessions Court",
        json.dumps(["IPC 379"]),
        date(2024, 1, 15),
        Decimal("3.00"),
        True,
        False,
        False,
        [{"filename": "a.pdf"}],
        "Undertrial",
        "2026-09-01",
    ))
    assert c["custody_start"] == "2024-01-15"
    assert c["maximum_sentence_years"] == 3
    assert c["sections"] == ["IPC 379"]
    assert c["documents"] == 1
    assert c["case_status"] == "Undertrial"
    assert c["next_hearing"] == "2026-09-01"


def test_postgres_repository_reads_from_sql_before_fallback() -> None:
    repo = PostgresRepository.__new__(PostgresRepository)
    repo._lock = threading.Lock()
    repo._fallback_mock = None

    sample_row = (
        "CASE-DB-1",
        "P-DB-1",
        "FIR 99/2026",
        "High Court",
        ["IPC 420"],
        date(2025, 1, 1),
        Decimal("7.00"),
        True,
        False,
        False,
        [],
        "Undertrial",
        "Not scheduled",
    )
    repo._execute = lambda sql, params=(), fetch="none": [sample_row] if fetch == "all" else sample_row

    cases = repo.get_cases()
    assert len(cases) == 1
    assert cases[0]["id"] == "CASE-DB-1"
    assert cases[0]["maximum_sentence_years"] == 7
    assert repo.get_case_by_fir("99/2026")["id"] == "CASE-DB-1"
