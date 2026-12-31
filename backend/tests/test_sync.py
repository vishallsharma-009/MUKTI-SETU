from __future__ import annotations

from pathlib import Path

from app.db.repository import MockRepository
from app.services.sync import JsonFileAdapter, run_sync


def test_sync_reconciles_all_mock_sources_and_detects_conflicts(tmp_path: Path) -> None:
    repo = MockRepository(path=tmp_path / "state.json")
    report = run_sync(repository=repo)

    assert report["sources"]["fir"]["status"] == "ok"
    assert report["sources"]["court_order"]["status"] == "ok"
    assert report["sources"]["prison_register"]["status"] == "ok"
    assert report["cases_synced"] == 5
    assert report["total_records"] > 0
    assert report["conflicts_found"] >= 2  # CASE-1042 custody_start & CASE-2088 max sentence

    # Verify court_order priority beats prison_register for CASE-1042
    case_1042 = report["per_case"]["CASE-1042"]["fields"]
    custody = next(f for f in case_1042 if f["field"] == "custody_start")
    assert custody["status"] == "conflict"
    assert custody["selected_value"] == "2024-01-15"
    assert custody["requires_human_review"] is True

    # Verify truth discovery results were persisted to repository
    assert "CASE-1042" in repo._state["truth_discovery"]


def test_sync_handles_missing_source_without_crashing(tmp_path: Path) -> None:
    missing = JsonFileAdapter("prison_register", tmp_path / "does_not_exist.json")
    report = run_sync(adapters=[missing])

    assert report["sources"]["prison_register"]["status"] == "unavailable"
    assert report["cases_synced"] == 0
    assert report["warnings"]

