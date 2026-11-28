import fs from "node:fs"
import path from "node:path"
import type { Honorific, Subtopic, Subject, Topic } from "../lib/teacher/types"
import { SUBJECTS, lessonRule, unitRule } from "./oak-unit-mapping"

type ManifestEntry = {
  kind: "unit" | "curriculum-meta"
  unitSlug: string
  unitTitle: string
  lessons: { slug: string; order: number }[]
}

type Manifest = {
  entries: ManifestEntry[]
}

const SCHOOL_ID = "school-demo"

function lessonTitle(slug: string): string {
  const rest = slug.replace(/^\d+-/, "")
  const words = rest.split("-")
  const small = new Set([
    "a",
    "an",
    "and",
    "as",
    "at",
    "for",
    "in",
    "of",
    "on",
    "or",
    "the",
    "to",
    "with",
  ])
  return words
    .map((w, i) => {
      if (i > 0 && small.has(w)) return w
      if (w.toLowerCase() === "allah") return "Allah"
      if (w.toLowerCase() === "muhammad") return "Muhammad"
      if (w.toLowerCase() === "islam" || w.toLowerCase() === "islamic")
        return w.charAt(0).toUpperCase() + w.slice(1).toLowerCase()
      return w.charAt(0).toUpperCase() + w.slice(1)
    })
    .join(" ")
    .replace(/\bAllah'?s\b/g, "Allah's")
}

function topicId(unitSlug: string): string {
  return `topic-oak-${unitSlug}`
}

function subtopicId(unitSlug: string, lessonSlug: string): string {
  return `sub-oak-${unitSlug}-${lessonSlug}`
}

function build() {
  const manifestPath = path.join(
    process.cwd(),
    "research/oak-re/manifest.json",
  )
  const manifest = JSON.parse(
    fs.readFileSync(manifestPath, "utf8"),
  ) as Manifest

  const subjects: Subject[] = SUBJECTS.map((s) => ({
    id: s.id,
    schoolId: SCHOOL_ID,
    name: s.name,
    kind: "Understand",
  }))

  const topics: Topic[] = []
  const subtopics: Subtopic[] = []
  const metaRows: Record<
    string,
    {
      oakUnitSlug: string
      oakLessonSlug: string
      zipLessonFolder: string
      bandHint: ("A" | "B" | "C" | "D")[]
      includedForMadrasah: "yes" | "optional" | "exclude"
      madrasahReason: string
      traditionHeadReview: boolean
    }
  > = {}

  const units = manifest.entries.filter((e) => e.kind === "unit")
  const subjectTopicOrder = new Map<string, number>()
  let globalWeek = 1
  const syllabusRows: string[] = []

  for (const unit of units) {
    const rule = unitRule(unit.unitSlug)
    const order = (subjectTopicOrder.get(rule.subjectId) ?? 0) + 1
    subjectTopicOrder.set(rule.subjectId, order)

    const tid = topicId(unit.unitSlug)
    topics.push({
      id: tid,
      subjectId: rule.subjectId,
      name: unit.unitTitle,
      order,
    })

    let prevId: string | undefined
  const lessonList = unit.lessons.length
      ? unit.lessons
      : [{ slug: `1-${unit.unitSlug}`, order: 1 }]

    for (const lesson of lessonList) {
      const name = lessonTitle(lesson.slug)
      const lr = lessonRule(unit.unitSlug, lesson.slug, name)
      const sid = subtopicId(unit.unitSlug, lesson.slug)
      const prerequisiteIds = prevId ? [prevId] : []

      subtopics.push({
        id: sid,
        topicId: tid,
        name,
        order: lesson.order,
        prerequisiteIds,
        importance: (lr.importance ?? rule.defaultImportance) as 1 | 2 | 3,
        tradition: "",
        teacherLed: lr.teacherLed ?? false,
        honorific: (lr.honorific ?? "") as Honorific,
      })

      metaRows[sid] = {
        oakUnitSlug: unit.unitSlug,
        oakLessonSlug: lesson.slug,
        zipLessonFolder: lesson.slug,
        bandHint: lr.bandHint ?? rule.bandHint,
        includedForMadrasah: lr.madrasah,
        madrasahReason: lr.reason,
        traditionHeadReview: rule.traditionHeadReview ?? false,
      }

      const subjectName =
        SUBJECTS.find((s) => s.id === rule.subjectId)?.name ?? rule.subjectId
      if (lr.madrasah !== "exclude") {
        syllabusRows.push(
          `| ${globalWeek} | ${subjectName} | ${unit.unitTitle} | ${name} | ${lr.bandHint?.join(", ") ?? ""} | ${lr.madrasah} |`,
        )
        globalWeek += 1
      }

      prevId = sid
    }
  }

  const seedDir = path.join(process.cwd(), "seed/content")
  fs.mkdirSync(seedDir, { recursive: true })

  fs.writeFileSync(
    path.join(seedDir, "oak-curriculum-tree.json"),
    JSON.stringify({ subjects, topics, subtopics }, null, 2),
  )

  fs.writeFileSync(
    path.join(seedDir, "oak-curriculum-meta.json"),
    JSON.stringify(
      {
        schoolId: SCHOOL_ID,
        source: "Oak National Academy",
        license: "OGL-3.0",
        subtopics: metaRows,
      },
      null,
      2,
    ),
  )

  const demoOpen = pickDemoSubtopics(subtopics, metaRows)
  const scheme = demoOpen.map((subtopicId) => ({
    classId: "class-3a",
    subtopicId,
    open: true,
    openedAt: "2026-11-03",
    term: 1,
    suggestedWeek: demoOpen.indexOf(subtopicId) + 1,
  }))

  fs.writeFileSync(
    path.join(seedDir, "class-scheme-demo.json"),
    JSON.stringify(
      {
        classId: "class-3a",
        term: 1,
        label: "Oak RE demo — term 1 openings",
        scheme,
      },
      null,
      2,
    ),
  )

  const exceptions = [
    {
      studentId: "stu-rayank",
      subtopicId: "sub-oak-muslim-beliefs-7-predestination",
      mode: "lock" as const,
      note: "Example: family asked to pause qadr topics until teacher conversation.",
    },
    {
      studentId: "stu-hanam",
      subtopicId:
        "sub-oak-prophet-muhammad-how-does-he-inspire-muslims-today-1-the-childhood-of-prophet-muhammad",
      mode: "open" as const,
      note: "Example: younger student promoted to open Seerah unit early.",
    },
    {
      studentId: "stu-ibrahimt",
      subtopicId: "sub-oak-muslim-beliefs-9-the-five-roots-of-shia-islam",
      mode: "lock" as const,
      note: "Example: lock optional Shia comparison until head approves.",
    },
  ]

  fs.writeFileSync(
    path.join(seedDir, "student-exceptions-template.json"),
    JSON.stringify(
      {
        description:
          "Examples only — not applied in seed automatically. Shows per-child open/lock overrides.",
        exceptions,
      },
      null,
      2,
    ),
  )

  const researchDir = path.join(process.cwd(), "research/oak-re")
  const table = [
    "# Oak → Sabaq syllabus (term-style week order)",
    "",
    "Week order follows Oak lesson chains within each unit, skipping **exclude** lessons.",
    "",
    "| Week | Subject | Topic (Oak unit) | Subtopic (lesson) | Bands | Madrasah |",
    "| --- | --- | --- | --- | --- | --- |",
    ...syllabusRows,
  ].join("\n")
  fs.writeFileSync(path.join(researchDir, "syllabus-table.md"), table)

  console.log(
    `Built ${subjects.length} subjects, ${topics.length} topics, ${subtopics.length} subtopics`,
  )
  console.log(`Demo scheme opens ${demoOpen.length} subtopics for class-3a`)
}

function pickDemoSubtopics(
  subtopics: Subtopic[],
  meta: Record<string, { includedForMadrasah: string; oakUnitSlug: string }>,
): string[] {
  const yes = subtopics.filter(
    (s) => meta[s.id]?.includedForMadrasah === "yes" && !s.teacherLed,
  )
  const byUnit = new Map<string, Subtopic[]>()
  for (const s of yes) {
    const slug = meta[s.id]?.oakUnitSlug ?? ""
    const list = byUnit.get(slug) ?? []
    list.push(s)
    byUnit.set(slug, list)
  }

  const pickFrom = (unitSlug: string, max: number) =>
    (byUnit.get(unitSlug) ?? [])
      .sort((a, b) => a.order - b.order)
      .slice(0, max)
      .map((s) => s.id)

  const chosen = [
    ...pickFrom("prophet-muhammad-how-does-he-inspire-muslims-today", 2),
    ...pickFrom(
      "early-islamic-civilisation-how-did-baghdad-become-the-city-of-peace",
      2,
    ),
    ...pickFrom("muslim-beliefs", 3),
    ...pickFrom("muslims-how-does-prayer-and-fasting-help-muslims-find-harmony", 2),
    ...pickFrom("living-the-muslim-life", 2),
  ]

  const unique = [...new Set(chosen)]
  return unique.slice(0, 12)
}

build()