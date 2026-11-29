import type { AgeBand, Data, Subject, SubjectKind } from "@/lib/teacher/types"

const GCSE_UNITS = new Set([
  "crime-and-punishment",
  "islam-beliefs",
  "islam-beliefs-and-teachings",
  "islam-practices",
  "islam-practices-",
  "islam-practices--",
  "islam-practices-5081",
  "issues-of-good-and-evil",
  "living-the-muslim-life",
  "muslim-beliefs",
  "peace-and-conflict",
  "religion-peace-and-conflict",
  "the-six-articles-of-faith",
])

const PRIMARY_UNITS = new Set([
  "prophet-muhammad-how-does-he-inspire-muslims-today",
])

export function ageBandToKeyStage(band: AgeBand): 1 | 2 | 3 | 4 {
  if (band === "A") return 1
  if (band === "B") return 2
  if (band === "C") return 3
  return 4
}

export function oakUnitSlugFromTopicId(topicId: string): string | null {
  if (!topicId.startsWith("topic-oak-")) return null
  return topicId.slice("topic-oak-".length)
}

export function oakCourseName(unitSlug: string): string {
  if (PRIMARY_UNITS.has(unitSlug)) return "Primary RE"
  if (GCSE_UNITS.has(unitSlug)) return "GCSE RE"
  return "Secondary Core RE"
}

export function keyStagesFromBands(bands: AgeBand[]): number[] {
  const out = new Set<number>()
  for (const band of bands) out.add(ageBandToKeyStage(band))
  return [...out].sort((a, b) => a - b)
}

export function formatKeyStages(stages: number[]): string | null {
  if (!stages.length) return null
  if (stages.length === 1) return `Key stage ${stages[0]}`
  return `Key stage ${stages[0]}–${stages[stages.length - 1]}`
}

export function isIslamicStudiesKind(kind: SubjectKind): boolean {
  return kind === "Understand"
}

export function topicSubtopics(data: Data, topicId: string) {
  return data.subtopics.filter((item) => item.topicId === topicId && !item.archived)
}

export function topicKeyStages(data: Data, topicId: string): number[] {
  const bands = topicSubtopics(data, topicId).flatMap((item) => item.bandHint ?? [])
  return keyStagesFromBands(bands)
}

export function courseNameForTopic(
  data: Data,
  topicId: string,
  subject: Subject | undefined,
): string {
  if (!subject) return ""
  if (subject.kind === "Recite") return subject.name
  const unitSlug = oakUnitSlugFromTopicId(topicId)
  if (unitSlug) return oakCourseName(unitSlug)
  return "Islamic studies"
}

export type TopicCurriculumLabel = {
  course: string
  keyStages: string | null
  keyStageNumbers: number[]
}

export function topicCurriculumLabel(
  data: Data,
  topicId: string,
): TopicCurriculumLabel | null {
  const topic = data.topics.find((item) => item.id === topicId)
  if (!topic) return null
  const subject = data.subjects.find((item) => item.id === topic.subjectId)
  const course = courseNameForTopic(data, topicId, subject)
  const numbers = isIslamicStudiesKind(subject?.kind ?? "Recite")
    ? topicKeyStages(data, topicId)
    : []
  return {
    course,
    keyStages: numbers.length ? formatKeyStages(numbers) : null,
    keyStageNumbers: numbers,
  }
}

export function questionCurriculumLabel(
  data: Data,
  subtopicIds: string[],
): TopicCurriculumLabel | null {
  const topicIds = new Set<string>()
  const courses = new Set<string>()
  const stageSet = new Set<number>()
  let islamic = false

  for (const subtopicId of subtopicIds) {
    const subtopic = data.subtopics.find((item) => item.id === subtopicId)
    if (!subtopic) continue
    topicIds.add(subtopic.topicId)
    const label = topicCurriculumLabel(data, subtopic.topicId)
    if (!label) continue
    courses.add(label.course)
    if (label.keyStageNumbers.length) {
      islamic = true
      for (const n of label.keyStageNumbers) stageSet.add(n)
    }
  }

  if (topicIds.size === 0) return null
  const course =
    courses.size === 1
      ? [...courses][0]
      : courses.size > 1
        ? "Multiple courses"
        : ""
  const numbers = [...stageSet].sort((a, b) => a - b)
  return {
    course,
    keyStages: islamic && numbers.length ? formatKeyStages(numbers) : null,
    keyStageNumbers: numbers,
  }
}

export function questionMatchesKeyStage(
  data: Data,
  subtopicIds: string[],
  stage: 1 | 2 | 3 | 4,
): boolean {
  if (!subtopicIds.length) return false
  const label = questionCurriculumLabel(data, subtopicIds)
  if (!label?.keyStageNumbers.length) return false
  return label.keyStageNumbers.includes(stage)
}