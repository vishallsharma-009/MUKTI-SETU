from __future__ import annotations

from app.services.section_mapper import compare_case_sections, lookup_section, search_sections


def test_lookup_works_both_ways_ipc_and_bns() -> None:
    from_ipc = lookup_section("IPC 420")
    from_bns = lookup_section("BNS 318(4)")
    from_base = lookup_section("318")
    assert from_ipc is not None and from_ipc["new_section"] == "318(4)"
    assert from_bns is not None and from_bns["old_section"] == "420"
    assert from_base is not None and from_base["old_section"] == "420"


def test_crpc_436a_maps_to_bnss_479() -> None:
    hit = lookup_section("CrPC 436A")
    assert hit is not None
    assert hit["new_code"] == "BNSS"
    assert hit["new_section"] == "479"
    assert hit["punishment_changed"] is True


def test_compare_flags_changed_punishment_and_article_20_cutoff() -> None:
    before = compare_case_sections(["IPC 304A"], fir_date="2024-06-30")
    after = compare_case_sections(["IPC 304A"], fir_date="2024-07-01")

    assert before["governing_regime"] == "IPC"
    assert before["suggested_max_sentence_years"] == 2.0
    assert before["any_punishment_changed"] is True

    assert after["governing_regime"] == "BNS"
    assert after["suggested_max_sentence_years"] == 5.0


def test_compare_fails_closed_for_unknown_section() -> None:
    result = compare_case_sections(["IPC 9999"], fir_date="2024-05-01")
    assert result["unmapped"] == ["IPC 9999"]
    assert result["requires_lawyer_verification"] is True


def test_search_sections_finds_by_keyword() -> None:
    res = search_sections("theft")
    old_sections = [m["old_section"] for m in res["mappings"]]
    assert "379" in old_sections
    assert "380" in old_sections
