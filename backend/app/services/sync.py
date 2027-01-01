from __future__ import annotations

from collections import defaultdict
from datetime import datetime, timezone
import json
from pathlib import Path
import os
from typing import Any, Protocol

from app.services.reconciliation import reconcile

DEFAULT_MOCK_DATA_DIR = Path(
    os.getenv("MOCK_DATA_DIR", "").strip() or (Path(__file__).resolve().parents[3] / "mock_data")
)

SOURCE_FILES: tuple[tuple[str, str], ...] = (
    ("fir", "cctns_entries.json"),
    ("court_order", "ecourts_entries.json"),
    ("prison_register", "eprisons_entries.json"),
)


class SourceAdapter(Protocol):
    """Contract every real or mock data-source adapter must follow.

    In production, swap JsonFileAdapter for ICJS / CCTNS / e-Courts / e-Prisons
    HTTP adapters that return records in this exact normalized shape.
    """

    source_name: str

    def fetch_records(self) -> list[dict[str, Any]]:
        ...


class JsonFileAdapter:
    """Mock adapter that reads a JSON export shaped like mock_data/*_entries.json."""

    def __init__(self, source_name: str, path: Path) -> None:
        self.source_name = source_name
        self._path = path

    def fetch_records(self) -> list[dict[str, Any]]:
        if not self._path.exists():
            raise FileNotFoundError(f"Feed file not found: {self._path.name}")
        payload = json.loads(self._path.read_text(encoding="utf-8"))
        normalized: list[dict[str, Any]] = []
        for entry in payload.get("entries", []):
            note = str(entry.get("note", ""))
            source = "ocr" if "ocr" in note.lower() else self.source_name
            normalized.append({
                "case_id": entry["case_id"],
                "field": entry["field"],
                "source": source,
                "value": entry.get("value"),
                "confidence": float(entry.get("confidence", 0.0)),
                "observed_at": datetime.now(timezone.utc).isoformat(),
            })
        return normalized


def default_adapters(mock_data_dir: Path | None = None) -> list[SourceAdapter]:
    base_dir = mock_data_dir or DEFAULT_MOCK_DATA_DIR
    return [JsonFileAdapter(source, base_dir / filename) for source, filename in SOURCE_FILES]


def run_sync(
    repository: Any | None = None,
    adapters: list[SourceAdapter] | None = None,
) -> dict[str, Any]:
    """Fetch records from all configured adapters, reconcile per case, and log results.

    A single unavailable source does NOT crash the whole sync — it is marked
    with status="unavailable" so downstream reviewers know the feed is stale.
    """
    synced_at = datetime.now(timezone.utc).isoformat()
    active_adapters = adapters if adapters is not None else default_adapters()

    grouped: dict[str, list[dict[str, Any]]] = defaultdict(list)
    sources_status: dict[str, dict[str, Any]] = {}
    warnings: list[str] = []
    total_records = 0

    for adapter in active_adapters:
        try:
            records = adapter.fetch_records()
            for record in records:
                grouped[record["case_id"]].append(record)
            total_records += len(records)
            sources_status[adapter.source_name] = {
                "status": "ok",
                "records": len(records),
                "last_synced_at": synced_at,
            }
        except Exception as exc:
            sources_status[adapter.source_name] = {
                "status": "unavailable",
                "records": 0,
                "error": str(exc),
                "last_synced_at": None,
            }
            warnings.append(f"Source '{adapter.source_name}' unavailable: {exc}")

    per_case: dict[str, dict[str, Any]] = {}
    conflicts_found = 0
    for case_id, records in sorted(grouped.items()):
        fields = reconcile(records)
        case_conflicts = sum(1 for field in fields if field["status"] == "conflict")
        conflicts_found += case_conflicts
        needs_review = any(field["requires_human_review"] for field in fields)
        if repository is not None and hasattr(repository, "log_truth_discovery"):
            repository.log_truth_discovery(case_id, fields)
        per_case[case_id] = {
            "records": len(records),
            "conflicts": case_conflicts,
            "requires_human_review": needs_review,
            "fields": fields,
        }

    return {
        "synced_at": synced_at,
        "cases_synced": len(per_case),
        "total_records": total_records,
        "conflicts_found": conflicts_found,
        "sources": sources_status,
        "warnings": warnings,
        "per_case": per_case,
    }

