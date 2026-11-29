import {
  RECITE_SUBJECT_IDS,
  RECITE_SUBTOPIC_IDS,
} from "@/lib/seed/recite-curriculum"
import type { Data } from "@/lib/teacher/types"

function isOakSubtopicId(id: string) {
  return id.startsWith("sub-oak-")
}

function isOakSubjectId(id: string) {
  return id.startsWith("subject-oak-")
}

function isReciteSubtopicId(id: string) {
  return RECITE_SUBTOPIC_IDS.has(id)
}

function isKeptSubtopicId(id: string) {
  return isOakSubtopicId(id) || isReciteSubtopicId(id)
}

function isKeptSubjectId(id: string) {
  return isOakSubjectId(id) || RECITE_SUBJECT_IDS.has(id)
}

export function stripLegacyDemoCurriculum(data: Data): Data {
  const keptTopicIds = new Set(
    data.topics
      .filter((item) => isKeptSubjectId(item.subjectId))
      .map((item) => item.id),
  )

  const subtopicIds = new Set(
    data.subtopics
      .filter(
        (item) =>
          isKeptSubtopicId(item.id) && keptTopicIds.has(item.topicId),
      )
      .map((item) => item.id),
  )

  const questions = data.questions.filter(
    (item) =>
      item.id.startsWith("q-oak-") ||
      item.subtopicIds.every((id) => subtopicIds.has(id)),
  )

  const lessons = data.lessons.filter(
    (item) =>
      item.id.startsWith("lesson-oak-") ||
      item.subtopicIds.every((id) => subtopicIds.has(id)),
  )

  const assessments = data.assessments.filter(
    (item) =>
      item.id.startsWith("assess-oak-") ||
      item.questionIds.every((id) => questions.some((q) => q.id === id)),
  )

  const assessmentIds = new Set(assessments.map((item) => item.id))
  const topicIds = new Set(
    data.subtopics
      .filter((item) => subtopicIds.has(item.id))
      .map((item) => item.topicId),
  )

  return {
    ...data,
    subjects: data.subjects.filter((item) => isKeptSubjectId(item.id)),
    topics: data.topics.filter(
      (item) => isKeptSubjectId(item.subjectId) && topicIds.has(item.id),
    ),
    subtopics: data.subtopics.filter((item) => subtopicIds.has(item.id)),
    scheme: data.scheme.filter((item) => subtopicIds.has(item.subtopicId)),
    questions,
    lessons,
    assessments,
    assignments: data.assignments.filter((item) =>
      assessmentIds.has(item.assessmentId),
    ),
    submissions: data.submissions.filter((item) =>
      assessmentIds.has(
        data.assignments.find((a) => a.id === item.assignmentId)?.assessmentId ?? "",
      ),
    ),
    progress: data.progress.filter((item) => subtopicIds.has(item.subtopicId)),
    exceptions: data.exceptions.filter((item) => subtopicIds.has(item.subtopicId)),
    focus: data.focus.filter(
      (item) => !item.subtopicId || subtopicIds.has(item.subtopicId),
    ),
    recitation: data.recitation.filter((item) =>
      item.subtopicIds.every((id) => subtopicIds.has(id)),
    ),
    recordings: data.recordings.filter((item) =>
      data.students.some((student) => student.id === item.studentId),
    ),
  }
}