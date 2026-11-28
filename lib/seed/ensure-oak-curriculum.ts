import { createSeed } from "@/lib/teacher/seed"
import type { Data } from "@/lib/teacher/types"

export function ensureOakCurriculum(data: Data): Data {
  const hasOak = data.subjects.some((item) => item.id.startsWith("subject-oak-"))
  if (hasOak) {
    return backfillOakContent(data)
  }

  const seed = createSeed()
  return {
    ...data,
    subjects: [...data.subjects, ...seed.subjects.filter((s) => s.id.startsWith("subject-oak-"))],
    topics: [...data.topics, ...seed.topics.filter((t) => t.id.startsWith("topic-oak-"))],
    subtopics: [...data.subtopics, ...seed.subtopics.filter((s) => s.id.startsWith("sub-oak-"))],
    scheme: [
      ...data.scheme,
      ...seed.scheme.filter(
        (row) =>
          row.subtopicId.startsWith("sub-oak-") &&
          !data.scheme.some(
            (existing) =>
              existing.classId === row.classId &&
              existing.subtopicId === row.subtopicId,
          ),
      ),
    ],
    lessons: mergeById(data.lessons, seed.lessons, (item) => item.id.startsWith("lesson-oak-")),
    questions: mergeById(data.questions, seed.questions, (item) => item.id.startsWith("q-oak-")),
    exceptions: mergeExceptions(data.exceptions, seed.exceptions),
  }
}

function mergeById<T extends { id: string }>(
  current: T[],
  fromSeed: T[],
  pick: (item: T) => boolean,
) {
  const ids = new Set(current.map((item) => item.id))
  const extra = fromSeed.filter((item) => pick(item) && !ids.has(item.id))
  return extra.length ? [...current, ...extra] : current
}

function mergeExceptions(
  current: Data["exceptions"],
  fromSeed: Data["exceptions"],
) {
  const keys = new Set(current.map((item) => `${item.studentId}:${item.subtopicId}`))
  const extra = fromSeed.filter(
    (item) =>
      item.subtopicId.startsWith("sub-oak-") &&
      !keys.has(`${item.studentId}:${item.subtopicId}`),
  )
  return extra.length ? [...current, ...extra] : current
}

function backfillOakContent(data: Data): Data {
  const seed = createSeed()
  let next = data

  const subtopics = next.subtopics.map((item) => {
    if (!item.id.startsWith("sub-oak-")) return item
    const fresh = seed.subtopics.find((row) => row.id === item.id)
    if (!fresh) return item
    return {
      ...item,
      madrasahFit: item.madrasahFit ?? fresh.madrasahFit,
      madrasahReason: item.madrasahReason ?? fresh.madrasahReason,
      bandHint: item.bandHint ?? fresh.bandHint,
      teacherLed: fresh.teacherLed,
      honorific: fresh.honorific || item.honorific,
    }
  })

  if (subtopics !== next.subtopics) {
    next = { ...next, subtopics }
  }

  const lessons = mergeById(next.lessons, seed.lessons, (item) => item.id.startsWith("lesson-oak-"))
  const questions = mergeById(next.questions, seed.questions, (item) => item.id.startsWith("q-oak-"))

  if (lessons === next.lessons && questions === next.questions) {
    return next
  }

  return { ...next, lessons, questions }
}