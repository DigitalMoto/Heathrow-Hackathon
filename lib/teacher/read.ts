import { bandOfMean } from "@/lib/teacher/format"
import type { Band, Data, Subtopic } from "@/lib/teacher/types"

export function subjectTree(data: Data, schoolId: string) {
  return data.subjects
    .filter((subject) => subject.schoolId === schoolId && !subject.archived)
    .map((subject) => ({
      ...subject,
      topics: data.topics
        .filter((topic) => topic.subjectId === subject.id && !topic.archived)
        .sort((a, b) => a.order - b.order)
        .map((topic) => ({
          ...topic,
          subtopics: data.subtopics
            .filter((item) => item.topicId === topic.id && !item.archived)
            .sort((a, b) => a.order - b.order),
        })),
    }))
}

export function subtopicPath(data: Data, subtopicId: string) {
  const subtopic = data.subtopics.find((item) => item.id === subtopicId)
  const topic = data.topics.find((item) => item.id === subtopic?.topicId)
  const subject = data.subjects.find((item) => item.id === topic?.subjectId)
  return { subject, topic, subtopic }
}

export function hasContent(data: Data, subtopicId: string) {
  return (
    data.questions.some(
      (item) =>
        !item.archived &&
        item.review.status === "Approved" &&
        item.subtopicIds.includes(subtopicId),
    ) ||
    data.lessons.some(
      (item) =>
        !item.archived &&
        item.review.status === "Approved" &&
        item.subtopicIds.includes(subtopicId),
    )
  )
}

export function activeStudents(data: Data, classId: string) {
  return data.students.filter(
    (item) => item.classId === classId && item.status !== "Archived",
  )
}

export function studentProgress(data: Data, studentId: string, subtopicId: string) {
  return data.progress.find(
    (item) => item.studentId === studentId && item.subtopicId === subtopicId,
  )
}

export function cellBand(data: Data, studentId: string, subtopicIds: string[]): {
  band: Band
  mastery: number | null
  struggling: boolean
  content: boolean
  exempt: boolean
} {
  const rows = subtopicIds
    .map((id) => studentProgress(data, studentId, id))
    .filter((row) => row && !row.exempt && row.evidenceCount > 0)
  const content = subtopicIds.some((id) => hasContent(data, id) || rows.some((row) => row?.subtopicId === id))
  const exempt = subtopicIds.every((id) => studentProgress(data, studentId, id)?.exempt)
  if (!rows.length) {
    return { band: "Not started", mastery: null, struggling: false, content, exempt }
  }
  const mastery = Math.round(rows.reduce((sum, row) => sum + (row?.mastery ?? 0), 0) / rows.length)
  return {
    band: bandOfMean(mastery),
    mastery,
    struggling: subtopicIds.some((id) => studentProgress(data, studentId, id)?.struggling),
    content,
    exempt,
  }
}

export function openSubtopics(data: Data, classId: string) {
  return data.subtopics.filter((item) =>
    data.scheme.some((row) => row.classId === classId && row.subtopicId === item.id && row.open && !item.archived),
  )
}

export function prerequisitesClosed(data: Data, classId: string, subtopic: Subtopic) {
  return subtopic.prerequisiteIds.filter(
    (id) => !data.scheme.some((row) => row.classId === classId && row.subtopicId === id && row.open),
  )
}

export function classMean(data: Data, classId: string, subtopicIds: string[]) {
  const students = activeStudents(data, classId)
  const values = students
    .map((student) => cellBand(data, student.id, subtopicIds))
    .filter((cell) => cell.mastery != null)
  if (!values.length) return null
  return Math.round(values.reduce((sum, cell) => sum + (cell.mastery ?? 0), 0) / values.length)
}

export function reteachCount(data: Data, classId: string, subtopicId: string) {
  const students = activeStudents(data, classId)
  const struggling = students.filter((student) => studentProgress(data, student.id, subtopicId)?.struggling)
  const open = data.focus.some(
    (item) =>
      item.classId === classId &&
      item.subtopicId === subtopicId &&
      item.scope === "class" &&
      item.status === "Open",
  )
  return { struggling: struggling.length, total: students.length, open, students: struggling }
}

export function staffName(data: Data, id: string) {
  if (id === "Rule") return "Rule"
  return data.staff.find((item) => item.id === id)?.fullName ?? "Staff"
}

export function sessionsLabel(sessions: { weekday: string; start: string; end: string }[]) {
  return sessions.map((item) => `${item.weekday} ${item.start} to ${item.end}`).join(", ")
}
