import classSchemeDemo from "../../seed/content/class-scheme-demo.json"
import { oakCurriculumMeta, oakCurriculumTree } from "@/lib/seed/oak-curriculum"
import type {
  AgeBand,
  MadrasahFit,
  SchemeRow,
  Subject,
  Subtopic,
  Topic,
} from "@/lib/teacher/types"

const DEMO_CLASS_ID = "class-3a"
const OAK_OPENED_AT = "2026-11-03"

export function applyOakCurriculum(input: {
  subjects: Subject[]
  topics: Topic[]
  subtopics: Subtopic[]
  scheme: SchemeRow[]
  classIds: string[]
}): {
  subjects: Subject[]
  topics: Topic[]
  subtopics: Subtopic[]
  scheme: SchemeRow[]
} {
  const oakOpen = new Set(
    classSchemeDemo.scheme
      .filter((row) => row.open)
      .map((row) => row.subtopicId),
  )

  const subjects = [...input.subjects, ...oakCurriculumTree.subjects]
  const topics = [...input.topics, ...oakCurriculumTree.topics]
  const subtopics = [
    ...input.subtopics,
    ...oakCurriculumTree.subtopics.map((item) => enrichOakSubtopic(item)),
  ]

  const existing = new Set(
    input.scheme.map((row) => `${row.classId}:${row.subtopicId}`),
  )

  const extra: SchemeRow[] = []
  for (const classId of input.classIds) {
    for (const item of oakCurriculumTree.subtopics) {
      const key = `${classId}:${item.id}`
      if (existing.has(key)) continue
      const open = classId === DEMO_CLASS_ID && oakOpen.has(item.id)
      extra.push({
        classId,
        subtopicId: item.id,
        open,
        openedAt: open ? OAK_OPENED_AT : undefined,
      })
    }
  }

  return {
    subjects,
    topics,
    subtopics,
    scheme: [...input.scheme, ...extra],
  }
}

function enrichOakSubtopic(item: Subtopic): Subtopic {
  const meta = oakCurriculumMeta.subtopics[item.id]
  if (!meta) return item
  return {
    ...item,
    bandHint: meta.bandHint as AgeBand[],
    madrasahFit: meta.includedForMadrasah as MadrasahFit,
    madrasahReason: meta.madrasahReason,
  }
}

export function openOakSubtopicIds(): string[] {
  return classSchemeDemo.scheme.filter((row) => row.open).map((row) => row.subtopicId)
}