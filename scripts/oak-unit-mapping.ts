export type MadrasahFit = "yes" | "optional" | "exclude"

export type UnitRule = {
  subjectId: string
  bandHint: ("A" | "B" | "C" | "D")[]
  defaultImportance: 1 | 2 | 3
  unitMadrasah: MadrasahFit
  unitReason: string
  teacherLed?: boolean
  traditionHeadReview?: boolean
}

export type LessonOverride = {
  madrasah?: MadrasahFit
  reason?: string
  teacherLed?: boolean
  honorific?: "the Prophet Muhammad ﷺ" | "peace be upon him" | ""
  importance?: 1 | 2 | 3
  bandHint?: ("A" | "B" | "C" | "D")[]
}

const comparative = new Set([
  "abraham-what-is-the-significance-of-covenants-for-jews-christians-and-muslims",
  "caring-how-do-stories-inspire-actions",
  "changing-world-how-should-the-earths-resources-be-used",
  "ethics-how-do-we-decide-what-is-good",
  "jesus-how-do-abrahamic-faiths-view-jesus-differently",
  "knowing-god-does-religious-experience-prove-god-exists",
  "peace-and-conflict",
  "places-of-worship-what-makes-them-sacred",
  "prayer-is-it-possible-to-speak-to-god",
  "prophethood-how-are-abrahamic-faiths-connected-through-prophets",
  "religion-peace-and-conflict",
  "religious-law-what-is-the-social-context-and-relevance-today",
  "spirituality-how-do-music-and-silence-express-beliefs",
  "spirituality-how-is-art-used-in-religions-and-beliefs",
  "stories-how-do-different-people-find-deeper-meanings",
  "the-world-how-do-different-people-explain-how-it-started",
])

const history = new Set([
  "11th-century-islamic-worlds-how-similar-were-the-regions-of-the-islamic-world",
  "early-islamic-civilisation-essay-writing",
  "early-islamic-civilisation-how-did-baghdad-become-the-city-of-peace",
  "early-islamic-civilisation-what-connected-baghdad-to-the-wider-world",
  "the-nature-and-importance-of-islamic-medicine-and-surgery",
])

const seerah = new Set([
  "prophet-muhammad-how-does-he-inspire-muslims-today",
])

const worship = new Set([
  "islam-practices",
  "islam-practices-",
  "islam-practices-5081",
  "muslims-how-does-prayer-and-fasting-help-muslims-find-harmony",
  "pilgrimage-why-might-some-people-visit-jerusalem-karbala-or-makkah",
])

const aqidah = new Set([
  "islam-beliefs",
  "islam-beliefs-and-teachings",
  "muslim-beliefs",
  "the-six-articles-of-faith",
])

const akhlaq = new Set([
  "crime-and-punishment",
  "issues-of-good-and-evil",
  "living-the-muslim-life",
  "muslims-what-are-the-joys-and-challenges-of-being-muslim-in-britain",
])

export const SUBJECTS = [
  {
    id: "subject-oak-aqidah",
    name: "Aqidah",
    order: 10,
  },
  {
    id: "subject-oak-worship",
    name: "Worship and practice",
    order: 11,
  },
  {
    id: "subject-oak-seerah",
    name: "Seerah",
    order: 12,
  },
  {
    id: "subject-oak-history",
    name: "Islamic history",
    order: 13,
  },
  {
    id: "subject-oak-akhlaq",
    name: "Akhlaq and life in Britain",
    order: 14,
  },
  {
    id: "subject-oak-comparative",
    name: "Comparative RE",
    order: 15,
  },
] as const

export function unitRule(unitSlug: string): UnitRule {
  if (comparative.has(unitSlug)) {
    return {
      subjectId: "subject-oak-comparative",
      bandHint: ["B", "C", "D"],
      defaultImportance: 2,
      unitMadrasah: "optional",
      unitReason:
        "Multi-faith Oak RE unit; useful for GCSE context, not core madrasah syllabus.",
      teacherLed: unitSlug.includes("karbala") ? true : false,
    }
  }
  if (history.has(unitSlug)) {
    return {
      subjectId: "subject-oak-history",
      bandHint: ["C", "D"],
      defaultImportance: 2,
      unitMadrasah: "yes",
      unitReason: "Islamic civilisation and heritage; strong teenage fit.",
    }
  }
  if (seerah.has(unitSlug)) {
    return {
      subjectId: "subject-oak-seerah",
      bandHint: ["B", "C", "D"],
      defaultImportance: 3,
      unitMadrasah: "yes",
      unitReason: "Prophetic example for madrasah students.",
    }
  }
  if (worship.has(unitSlug) || unitSlug.startsWith("islam-practices")) {
    return {
      subjectId: "subject-oak-worship",
      bandHint: ["B", "C", "D"],
      defaultImportance: 3,
      unitMadrasah: "yes",
      unitReason: "Salah, fasting, and related worship themes.",
    }
  }
  if (aqidah.has(unitSlug)) {
    return {
      subjectId: "subject-oak-aqidah",
      bandHint: ["C", "D"],
      defaultImportance: 3,
      unitMadrasah: "yes",
      unitReason: "Core belief content aligned with Islamic studies.",
    }
  }
  if (akhlaq.has(unitSlug)) {
    return {
      subjectId: "subject-oak-akhlaq",
      bandHint: ["C", "D"],
      defaultImportance: 2,
      unitMadrasah: "yes",
      unitReason: "Ethics, justice, and Muslim life in the UK.",
    }
  }
  return {
    subjectId: "subject-oak-comparative",
    bandHint: ["C", "D"],
    defaultImportance: 2,
    unitMadrasah: "optional",
    unitReason: "Unmapped Oak unit; treat as optional RE until reviewed.",
  }
}

export const LESSON_OVERRIDES: Record<string, Record<string, LessonOverride>> = {
  "muslim-beliefs": {
    "9-the-five-roots-of-shia-islam": {
      madrasah: "optional",
      reason: "Shia doctrinal outline — discuss in class with the head.",
      teacherLed: true,
      importance: 2,
    },
    "10-the-imamah": {
      madrasah: "optional",
      reason: "Shia imamah content — teacher-led only.",
      teacherLed: true,
      importance: 2,
    },
    "4-seal-of-the-prophets": {
      honorific: "the Prophet Muhammad ﷺ",
    },
    "3-prophethood": {
      honorific: "the Prophet Muhammad ﷺ",
    },
  },
  "pilgrimage-why-might-some-people-visit-jerusalem-karbala-or-makkah": {
    "4-karbala-a-shia-place-of-pilgrimage": {
      teacherLed: true,
      madrasah: "optional",
      reason: "Shia pilgrimage focus — teacher-led framing.",
    },
    "5-jerusalem-the-site-of-the-jewish-temple": {
      madrasah: "optional",
      teacherLed: true,
      reason: "Jewish sacred history — comparative RE.",
    },
    "6-jerusalem-a-place-of-christian-pilgrimage": {
      madrasah: "exclude",
      teacherLed: true,
      reason: "Christian pilgrimage focus — not core madrasah syllabus.",
    },
    "2-hajj-a-sacred-duty-for-muslims": {
      madrasah: "yes",
      importance: 3,
    },
  },
  "crime-and-punishment": {
    "9-muslim-attitudes-towards-the-death-penalty": {
      teacherLed: true,
      madrasah: "optional",
      reason: "Sensitive hukm topic — head teacher should frame for the class madhab.",
    },
  },
  "knowing-god-does-religious-experience-prove-god-exists": {
    "1-religious-experience-and-god": {
      madrasah: "optional",
      teacherLed: true,
      reason: "Philosophy of religion; GCSE style argumentation.",
    },
  },
  "prophet-muhammad-how-does-he-inspire-muslims-today": {
    "1-the-childhood-of-prophet-muhammad": {
      honorific: "the Prophet Muhammad ﷺ",
    },
    "2-the-early-life-of-prophet-muhammad": {
      honorific: "the Prophet Muhammad ﷺ",
    },
    "3-prophet-muhammads-challenges": {
      honorific: "the Prophet Muhammad ﷺ",
    },
    "4-prophet-muhammad-the-leader": {
      honorific: "the Prophet Muhammad ﷺ",
    },
    "5-the-words-of-prophet-muhammad-today": {
      honorific: "the Prophet Muhammad ﷺ",
    },
    "6-prophet-muhammad-and-care-for-the-world": {
      honorific: "the Prophet Muhammad ﷺ",
    },
  },
}

export function lessonRule(
  unitSlug: string,
  lessonSlug: string,
  lessonName: string,
): LessonOverride & { madrasah: MadrasahFit; reason: string } {
  const unit = unitRule(unitSlug)
  const override = LESSON_OVERRIDES[unitSlug]?.[lessonSlug] ?? {}
  let madrasah = override.madrasah ?? unit.unitMadrasah
  let reason = override.reason ?? unit.unitReason
  let teacherLed =
    override.teacherLed ??
    unit.teacherLed ??
    (madrasah === "optional" ||
      lessonSlug.includes("christian") ||
      lessonSlug.includes("humanist"))

  if (
    lessonSlug.includes("shia") ||
    lessonSlug.includes("imamah") ||
    lessonName.toLowerCase().includes("karbala")
  ) {
    teacherLed = true
    if (!override.madrasah) {
      madrasah = "optional"
      reason = "Doctrinal diversity content — teacher-led discussion."
    }
  }

  let honorific = override.honorific ?? ""
  const lower = lessonName.toLowerCase()
  if (!honorific && lower.includes("prophet muhammad")) {
    honorific = "the Prophet Muhammad ﷺ"
  }
  if (!honorific && lower.includes("muhammad") && lower.includes("prophet")) {
    honorific = "the Prophet Muhammad ﷺ"
  }

  return {
    ...override,
    madrasah,
    reason,
    teacherLed,
    honorific,
    importance: override.importance ?? unit.defaultImportance,
    bandHint: override.bandHint ?? unit.bandHint,
  }
}