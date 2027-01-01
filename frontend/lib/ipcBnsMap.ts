export interface SectionMapping {
  old_code: "IPC" | "CrPC";
  old_section: string;
  new_code: "BNS" | "BNSS";
  new_section: string;
  offence: string;
  category: "offence" | "procedure";
  old_max_years: number | null;
  new_max_years: number | null;
  old_punishment: string;
  new_punishment: string;
  punishment_changed: boolean;
  death_or_life: boolean;
  bailable: boolean;
  change_note: string;
}

export const BNS_EFFECTIVE_DATE = "2024-07-01";

export const IPC_BNS_MAPPINGS: SectionMapping[] = [
  {
    old_code: "IPC", old_section: "302", new_code: "BNS", new_section: "103(1)",
    offence: "Punishment for murder", category: "offence",
    old_max_years: null, new_max_years: null,
    old_punishment: "Death or imprisonment for life, and fine",
    new_punishment: "Death or imprisonment for life, and fine",
    punishment_changed: false, death_or_life: true, bailable: false,
    change_note: "Renumbered from IPC 302 to BNS 103(1). Excluded from Section 479 BNSS bail relief.",
  },
  {
    old_code: "IPC", old_section: "304A", new_code: "BNS", new_section: "106(1)",
    offence: "Causing death by negligence", category: "offence",
    old_max_years: 2, new_max_years: 5,
    old_punishment: "Up to 2 years, or fine, or both",
    new_punishment: "Up to 5 years, and fine",
    punishment_changed: true, death_or_life: false, bailable: true,
    change_note: "Maximum penalty increased from 2 years (IPC 304A) to 5 years (BNS 106(1)). Pre-1 July 2024 offences remain governed by IPC 2-year cap under Article 20(1).",
  },
  {
    old_code: "IPC", old_section: "307", new_code: "BNS", new_section: "109(1)",
    offence: "Attempt to murder", category: "offence",
    old_max_years: 10, new_max_years: 10,
    old_punishment: "Up to 10 years and fine (life if hurt is caused)",
    new_punishment: "Up to 10 years and fine (life if hurt is caused)",
    punishment_changed: false, death_or_life: false, bailable: false,
    change_note: "Renumbered to BNS 109(1). Verify whether hurt was caused — if life imprisonment applies, S.479(1) opening exclusion triggers.",
  },
  {
    old_code: "IPC", old_section: "323", new_code: "BNS", new_section: "115(2)",
    offence: "Voluntarily causing simple hurt", category: "offence",
    old_max_years: 1, new_max_years: 1,
    old_punishment: "Up to 1 year, or fine up to ₹1,000, or both",
    new_punishment: "Up to 1 year, or fine up to ₹10,000, or both",
    punishment_changed: true, death_or_life: false, bailable: true,
    change_note: "Imprisonment cap unchanged (1 year); maximum fine increased from ₹1,000 to ₹10,000.",
  },
  {
    old_code: "IPC", old_section: "324", new_code: "BNS", new_section: "118(1)",
    offence: "Voluntarily causing hurt by dangerous weapons", category: "offence",
    old_max_years: 3, new_max_years: 3,
    old_punishment: "Up to 3 years, or fine, or both",
    new_punishment: "Up to 3 years, or fine up to ₹20,000, or both",
    punishment_changed: true, death_or_life: false, bailable: false,
    change_note: "Imprisonment cap unchanged (3 years); fine cap explicitly specified at ₹20,000.",
  },
  {
    old_code: "IPC", old_section: "325", new_code: "BNS", new_section: "117(2)",
    offence: "Voluntarily causing grievous hurt", category: "offence",
    old_max_years: 7, new_max_years: 7,
    old_punishment: "Up to 7 years, and fine",
    new_punishment: "Up to 7 years, and fine",
    punishment_changed: false, death_or_life: false, bailable: true,
    change_note: "Renumbered from IPC 325 to BNS 117(2). Maximum sentence remains 7 years.",
  },
  {
    old_code: "IPC", old_section: "354", new_code: "BNS", new_section: "74",
    offence: "Assault or criminal force to outrage modesty of woman", category: "offence",
    old_max_years: 5, new_max_years: 5,
    old_punishment: "1 to 5 years, and fine",
    new_punishment: "1 to 5 years, and fine",
    punishment_changed: false, death_or_life: false, bailable: false,
    change_note: "Renumbered from IPC 354 to BNS 74. Minimum 1 year, maximum 5 years.",
  },
  {
    old_code: "IPC", old_section: "363", new_code: "BNS", new_section: "137(2)",
    offence: "Kidnapping", category: "offence",
    old_max_years: 7, new_max_years: 7,
    old_punishment: "Up to 7 years, and fine",
    new_punishment: "Up to 7 years, and fine",
    punishment_changed: false, death_or_life: false, bailable: true,
    change_note: "Renumbered from IPC 363 to BNS 137(2). Maximum sentence remains 7 years.",
  },
  {
    old_code: "IPC", old_section: "376", new_code: "BNS", new_section: "64(1)",
    offence: "Punishment for rape", category: "offence",
    old_max_years: null, new_max_years: null,
    old_punishment: "10 years rigorous imprisonment to life, and fine",
    new_punishment: "10 years rigorous imprisonment to life, and fine",
    punishment_changed: false, death_or_life: true, bailable: false,
    change_note: "Renumbered from IPC 376 to BNS 64(1). Life imprisonment specified — excluded under S.479(1).",
  },
  {
    old_code: "IPC", old_section: "379", new_code: "BNS", new_section: "303(2)",
    offence: "Theft", category: "offence",
    old_max_years: 3, new_max_years: 3,
    old_punishment: "Up to 3 years, or fine, or both",
    new_punishment: "Up to 3 years, or fine, or both (community service for first petty theft < ₹5,000)",
    punishment_changed: true, death_or_life: false, bailable: false,
    change_note: "Same 3-year max sentence; BNS introduces community service for first-time theft under ₹5,000 if property is returned.",
  },
  {
    old_code: "IPC", old_section: "380", new_code: "BNS", new_section: "305",
    offence: "Theft in dwelling house, tent, or vessel", category: "offence",
    old_max_years: 7, new_max_years: 7,
    old_punishment: "Up to 7 years, and fine",
    new_punishment: "Up to 7 years, and fine",
    punishment_changed: false, death_or_life: false, bailable: false,
    change_note: "Renumbered from IPC 380 to BNS 305. Maximum sentence remains 7 years.",
  },
  {
    old_code: "IPC", old_section: "392", new_code: "BNS", new_section: "309(4)",
    offence: "Robbery", category: "offence",
    old_max_years: 10, new_max_years: 10,
    old_punishment: "Up to 10 years RI and fine (14 years on highway at night)",
    new_punishment: "Up to 10 years RI and fine (14 years on highway at night)",
    punishment_changed: false, death_or_life: false, bailable: false,
    change_note: "Renumbered from IPC 392 to BNS 309(4). Verify highway/night aggravation (14-year cap).",
  },
  {
    old_code: "IPC", old_section: "406", new_code: "BNS", new_section: "316(2)",
    offence: "Criminal breach of trust", category: "offence",
    old_max_years: 3, new_max_years: 5,
    old_punishment: "Up to 3 years, or fine, or both",
    new_punishment: "Up to 5 years, or fine, or both",
    punishment_changed: true, death_or_life: false, bailable: false,
    change_note: "Maximum penalty increased from 3 years (IPC 406) to 5 years (BNS 316(2)). Pre-1 July 2024 offences remain governed by IPC 3-year cap under Article 20(1).",
  },
  {
    old_code: "IPC", old_section: "411", new_code: "BNS", new_section: "317(2)",
    offence: "Dishonestly receiving stolen property", category: "offence",
    old_max_years: 3, new_max_years: 3,
    old_punishment: "Up to 3 years, or fine, or both",
    new_punishment: "Up to 3 years, or fine, or both",
    punishment_changed: false, death_or_life: false, bailable: false,
    change_note: "Renumbered from IPC 411 to BNS 317(2). Maximum sentence remains 3 years.",
  },
  {
    old_code: "IPC", old_section: "420", new_code: "BNS", new_section: "318(4)",
    offence: "Cheating and dishonestly inducing delivery of property", category: "offence",
    old_max_years: 7, new_max_years: 7,
    old_punishment: "Up to 7 years, and fine",
    new_punishment: "Up to 7 years, and fine",
    punishment_changed: false, death_or_life: false, bailable: false,
    change_note: "Renumbered from IPC 420 to BNS 318(4). Maximum sentence remains 7 years.",
  },
  {
    old_code: "IPC", old_section: "498A", new_code: "BNS", new_section: "85",
    offence: "Cruelty by husband or relatives of husband", category: "offence",
    old_max_years: 3, new_max_years: 3,
    old_punishment: "Up to 3 years, and fine",
    new_punishment: "Up to 3 years, and fine",
    punishment_changed: false, death_or_life: false, bailable: false,
    change_note: "Renumbered from IPC 498A to BNS 85. Maximum sentence remains 3 years.",
  },
  {
    old_code: "IPC", old_section: "506", new_code: "BNS", new_section: "351(2)",
    offence: "Criminal intimidation", category: "offence",
    old_max_years: 2, new_max_years: 2,
    old_punishment: "Up to 2 years, or fine, or both (7 years for threat of death/grievous hurt)",
    new_punishment: "Up to 2 years, or fine, or both (7 years under 351(3) for threat of death/grievous hurt)",
    punishment_changed: false, death_or_life: false, bailable: true,
    change_note: "Basic threat maps to BNS 351(2) (2 yrs); aggravated threat maps to BNS 351(3) (7 yrs).",
  },
  {
    old_code: "IPC", old_section: "120B", new_code: "BNS", new_section: "61(2)",
    offence: "Criminal conspiracy", category: "offence",
    old_max_years: null, new_max_years: null,
    old_punishment: "Depends on principal offence (or up to 6 months for other offences)",
    new_punishment: "Depends on principal offence (or up to 6 months for other offences)",
    punishment_changed: false, death_or_life: false, bailable: false,
    change_note: "Punishment follows the main offence alleged alongside conspiracy. Verify principal section.",
  },
  {
    old_code: "CrPC", old_section: "436A", new_code: "BNSS", new_section: "479",
    offence: "Maximum period for which an undertrial prisoner can be detained", category: "procedure",
    old_max_years: null, new_max_years: null,
    old_punishment: "Bail after 1/2 of maximum sentence (excluding death offences)",
    new_punishment: "1/3 threshold added for first-time offenders; 1/2 for others (excluding death/life)",
    punishment_changed: true, death_or_life: false, bailable: true,
    change_note: "Major reform: BNSS 479 adds the 1/3 custody bail proviso for first-time offenders, excludes life-imprisonment offences, and bars multiple pending proceedings under S.479(2).",
  },
];

function norm(value: string): string {
  return value.toLowerCase().replace(/[^a-z0-9]/g, "");
}

export function lookupLocalSection(label: string): SectionMapping | null {
  const cleaned = label.trim();
  if (!cleaned) return null;
  const n = norm(cleaned);
  const digits = n.replace(/^(?:ipc|bns|crpc|bnss|sec|section)/, "");
  const baseDigits = cleaned
    .toLowerCase()
    .replace(/\(.*?\)/g, "")
    .replace(/\b(?:ipc|bns|crpc|bnss|sec|section)\b/g, "")
    .replace(/[^0-9a-z]/g, "");

  for (const m of IPC_BNS_MAPPINGS) {
    const oldFull = norm(`${m.old_code}${m.old_section}`);
    const newFull = norm(`${m.new_code}${m.new_section}`);
    const oldNum = norm(m.old_section);
    const newNum = norm(m.new_section);
    const newBase = norm(m.new_section.replace(/\(.*?\)/g, ""));
    if ([oldFull, newFull, oldNum, newNum, newBase].includes(n)) return m;
    if (digits && [oldNum, newNum, newBase].includes(digits)) return m;
    if (baseDigits && [oldNum, newBase].includes(baseDigits)) return m;
  }
  return null;
}

export function getGoverningRegime(dateStr?: string | null): {
  regime: "IPC" | "BNS" | "UNKNOWN";
  note: string;
} {
  if (!dateStr || !/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
    return {
      regime: "UNKNOWN",
      note: "Enter FIR/offence date to check whether old IPC or new BNS penalty cap applies (cutoff: 1 July 2024).",
    };
  }
  if (dateStr < BNS_EFFECTIVE_DATE) {
    return {
      regime: "IPC",
      note: "Before 1 July 2024 — old IPC punishment ceiling governs under Article 20(1) of the Constitution.",
    };
  }
  return {
    regime: "BNS",
    note: "On or after 1 July 2024 — new BNS punishment ceiling governs.",
  };
}
