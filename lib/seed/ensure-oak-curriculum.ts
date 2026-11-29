import {
  mergeOakAssessments,
  mergeOakAssignments,
  mergeOakQuizQuestions,
} from "@/lib/seed/oak-quiz-import"
import { RECITE_SUBJECT_IDS } from "@/lib/seed/recite-curriculum"
import { createSeed } from "@/lib/teacher/seed"
import { stripLegacyDemoCurriculum } from "@/lib/seed/syllabus-only"
import type { Data } from "@/lib/teacher/types"

export function ensureOakCurriculum(data: Data): Data {
  const stripped = stripLegacyDemoCurriculum(data)
  const hasOak = stripped.subjects.some((item) =>
    item.id.startsWith("subject-oak-"),
  )
  const hasRecite = stripped.subjects.some((item) => RECITE_SUBJECT_IDS.has(item.id))

  if (hasOak && hasRecite) {
    return backfillOakContent(stripped)
  }

  const seed = createSeed()
  return mergeCurriculumFromSeed(stripped, seed)
}

function mergeCurriculumFromSeed(stripped: Data, seed: Data): Data {
  return {
    ...stripped,
    subjects: mergeById(stripped.subjects, seed.subjects, () => true),
    topics: mergeById(stripped.topics, seed.topics, () => true),
    subtopics: mergeById(stripped.subtopics, seed.subtopics, () => true),
    scheme: mergeScheme(stripped.scheme, seed.scheme),
    lessons: mergeById(stripped.lessons, seed.lessons, (item) =>
      item.id.startsWith("lesson-oak-") || item.id.startsWith("lesson-"),
    ),
    questions: mergeOakQuizQuestions(
      mergeById(stripped.questions, seed.questions, (item) =>
        item.id.startsWith("q-oak-") || item.id.startsWith("q-"),
      ),
    ),
    assessments: mergeOakAssessments(stripped.assessments),
    assignments: mergeOakAssignments(stripped.assignments, stripped.students),
    exceptions: mergeExceptions(stripped.exceptions, seed.exceptions),
    recitation:
      stripped.recitation.length > 0 ? stripped.recitation : seed.recitation,
    recordings:
      stripped.recordings.length > 0 ? stripped.recordings : seed.recordings,
  }
}

function mergeScheme(current: Data["scheme"], fromSeed: Data["scheme"]) {
  const keys = new Set(current.map((row) => `${row.classId}:${row.subtopicId}`))
  const extra = fromSeed.filter(
    (row) => !keys.has(`${row.classId}:${row.subtopicId}`),
  )
  return extra.length ? [...current, ...extra] : current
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
      (item.subtopicId.startsWith("sub-oak-") ||
        item.subtopicId.startsWith("sub-")) &&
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

  const lessons = mergeById(next.lessons, seed.lessons, (item) =>
    item.id.startsWith("lesson-oak-"),
  )
  const questions = mergeOakQuizQuestions(
    mergeById(next.questions, seed.questions, (item) =>
      item.id.startsWith("q-") && !item.id.startsWith("q-oak-"),
    ),
  )
  const assessments = mergeOakAssessments(next.assessments)
  const assignments = mergeOakAssignments(next.assignments, next.students)
  const recitation =
    next.recitation.length > 0 ? next.recitation : seed.recitation
  const recordings =
    next.recordings.length > 0 ? next.recordings : seed.recordings
  const scheme = mergeScheme(next.scheme, seed.scheme)

  const changed =
    lessons !== next.lessons ||
    questions !== next.questions ||
    assessments !== next.assessments ||
    assignments !== next.assignments ||
    recitation !== next.recitation ||
    recordings !== next.recordings ||
    scheme !== next.scheme

  if (!changed) {
    return next
  }

  return {
    ...next,
    lessons,
    questions,
    assessments,
    assignments,
    recitation,
    recordings,
    scheme,
  }
}