from __future__ import annotations

from datetime import date
from pathlib import Path
import re
from typing import Any

import yaml

MAPPING_PATH = Path(__file__).parents[1] / "core" / "rules" / "ipc_bns_mapping.yaml"
EFFECTIVE_DATE = date(2024, 7, 1)


def _normalize_token(value: str) -> str:
    return re.sub(r"[^a-z0-9]", "", value.lower())


def load_mappings(path: Path = MAPPING_PATH) -> dict[str, Any]:
    return yaml.safe_load(path.read_text(encoding="utf-8"))


def search_sections(query: str = "") -> dict[str, Any]:
    data = load_mappings()
    mappings: list[dict[str, Any]] = data.get("mappings", [])
    q = query.strip().lower()
    if not q:
        filtered = mappings
    else:
        q_norm = _normalize_token(q)
        filtered = [
            m for m in mappings
            if q in f"{m['old_code']} {m['old_section']} {m['new_code']} {m['new_section']} {m['offence']} {m['change_note']}".lower()
            or (q_norm and (
                q_norm in _normalize_token(f"{m['old_code']}{m['old_section']}")
                or q_norm in _normalize_token(f"{m['new_code']}{m['new_section']}")
            ))
        ]
    return {
        "effective_date": data.get("effective_date", "2024-07-01"),
        "version": data.get("version", ""),
        "source_note": data.get("source_note", ""),
        "total": len(filtered),
        "mappings": filtered,
    }


def lookup_section(section_label: str) -> dict[str, Any] | None:
    """Match an IPC/CrPC or BNS/BNSS section string (e.g., 'IPC 420', 'BNS 318(4)', '304A')."""
    raw = section_label.strip()
    if not raw:
        return None
    norm = _normalize_token(raw)
    digits = re.sub(r"^(?:ipc|bns|crpc|bnss|sec|section)", "", norm)
    base_digits = re.sub(r"\(.*?\)", "", raw.lower())
    base_digits = re.sub(r"[^0-9a-z]", "", re.sub(r"\b(?:ipc|bns|crpc|bnss|sec|section)\b", "", base_digits))

    mappings: list[dict[str, Any]] = load_mappings().get("mappings", [])
    for m in mappings:
        old_full = _normalize_token(f"{m['old_code']}{m['old_section']}")
        new_full = _normalize_token(f"{m['new_code']}{m['new_section']}")
        old_num = _normalize_token(m["old_section"])
        new_num = _normalize_token(m["new_section"])
        new_base = _normalize_token(re.sub(r"\(.*?\)", "", m["new_section"]))
        if norm in {old_full, new_full, old_num, new_num, new_base}:
            return m
        if digits and digits in {old_num, new_num, new_base}:
            return m
        if base_digits and base_digits in {old_num, new_base}:
            return m
    return None


def compare_case_sections(sections: list[str], fir_date: str | None = None) -> dict[str, Any]:
    """Compare a case's sections across old (IPC/CrPC) and new (BNS/BNSS) law.

    Applies Article 20(1) guidance:
      - Offence / FIR before 2024-07-01 -> old IPC penalty ceiling governs.
      - Offence / FIR on or after 2024-07-01 -> BNS penalty ceiling governs.
    """
    governing_regime = "UNKNOWN"
    regime_note = "Provide FIR/offence date to confirm whether IPC or BNS penalty cap governs (cutoff: 1 July 2024)."
    if fir_date:
        try:
            parsed = date.fromisoformat(fir_date.strip())
            if parsed < EFFECTIVE_DATE:
                governing_regime = "IPC"
                regime_note = "FIR predates 1 July 2024 — old IPC punishment ceiling governs under Article 20(1) of the Constitution."
            else:
                governing_regime = "BNS"
                regime_note = "FIR is on or after 1 July 2024 — new BNS punishment ceiling governs."
        except ValueError:
            pass

    matched: list[dict[str, Any]] = []
    unmapped: list[str] = []
    any_changed = False
    any_death_or_life = False
    max_years_candidates: list[float] = []

    for label in sections:
        hit = lookup_section(label)
        if not hit:
            unmapped.append(label)
            continue
        any_changed = any_changed or bool(hit.get("punishment_changed"))
        any_death_or_life = any_death_or_life or bool(hit.get("death_or_life"))
        if governing_regime == "BNS" and hit.get("new_max_years") is not None:
            max_years_candidates.append(float(hit["new_max_years"]))
        elif governing_regime == "IPC" and hit.get("old_max_years") is not None:
            max_years_candidates.append(float(hit["old_max_years"]))
        else:
            for key in ("old_max_years", "new_max_years"):
                if hit.get(key) is not None:
                    max_years_candidates.append(float(hit[key]))
        matched.append({"input": label, **hit})

    return {
        "effective_date": EFFECTIVE_DATE.isoformat(),
        "governing_regime": governing_regime,
        "regime_note": regime_note,
        "matched": matched,
        "unmapped": unmapped,
        "any_punishment_changed": any_changed,
        "any_death_or_life": any_death_or_life,
        "suggested_max_sentence_years": max(max_years_candidates) if max_years_candidates else None,
        "requires_lawyer_verification": bool(unmapped) or any_changed or governing_regime == "UNKNOWN",
        "disclaimer": "Reference mapping only — always verify exact sub-section and punishment against the official Gazette / Bare Act.",
    }
