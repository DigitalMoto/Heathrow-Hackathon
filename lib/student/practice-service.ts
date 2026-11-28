import "server-only"

import type { Assessment, Data, Question, Student } from "@/lib/teacher/types"
import { uid } from "@/lib/teacher/uid"
import { studentProgress } from "@/lib/teacher/read"

const AUTO_TYPES = new Set([
  "Multiple choice",
  "True or false",
  "Matching",
  "Ordering",
  "Fill the gap",
])

function pickQuestions(data: Data, student: Student, subtopicId: string): Question[] {
  const row = studentProgress(data, student.id, subtopicId)
  const m = row?.mastery ?? 0
  const target =
    m < 40 ? "Easy" : m < 70 ? ("Medium" as const) : ("Hard" as const)

  const pool = data.questions.filter(
    (item) =>
      !item.archived &&
      item.review.status === "Approved" &&
      item.subtopicIds.includes(subtopicId) &&
      AUTO_TYPES.has(item.type),
  )

  const preferred = pool.filter((item) => item.difficulty === target)
  const fill = preferred.length >= 3 ? preferred : [...preferred, ...pool.filter((q) => !preferred.includes(q))]
  const unique = [...new Map(fill.map((item) => [item.id, item])).values()]
  return unique.slice(0, 5)
}

export function startPracticeForSubtopic(
  data: Data,
  student: Student,
  subtopicId: string,
): { data: Data; assessmentId: string; assignmentId: string } {
  const questions = pickQuestions(data, student, subtopicId)
  if (questions.length < 3) {
    throw new Error("Not enough practice questions yet.")
  }

  const existing = data.assignments.find(
    (item) =>
      item.schoolId === student.schoolId &&
      item.classId === student.classId &&
      item.studentIds.length === 1 &&
      item.studentIds[0] === student.id &&
      item.status === "Open" &&
      data.assessments.find((a) => a.id === item.assessmentId)?.title.startsWith(
        `Practice: `,
      ) &&
      item.note === `practice:${subtopicId}`,
  )

  if (existing) {
    return { data, assessmentId: existing.assessmentId, assignmentId: existing.id }
  }

  const subtopic = data.subtopics.find((item) => item.id === subtopicId)
  const assessment: Assessment = {
    id: uid("assess"),
    schoolId: student.schoolId,
    title: `Practice: ${subtopic?.name ?? "topic"}`,
    kind: "Practice",
    instructions: "Answer every question.",
    questionIds: questions.map((item) => item.id),
    marks: Object.fromEntries(questions.map((item) => [item.id, item.marks])),
    showAnswers: "After hand-in",
    shuffle: true,
    paper: false,
    used: true,
  }

  const now = new Date()
  const opensAt = now.toISOString()
  const dueAt = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000).toISOString()
  const assignmentId = uid("work")
  const assignment = {
    id: assignmentId,
    schoolId: student.schoolId,
    assessmentId: assessment.id,
    classId: student.classId,
    studentIds: [student.id],
    opensAt,
    dueAt,
    note: `practice:${subtopicId}`,
    status: "Open" as const,
  }

  const submission = {
    id: uid("submission"),
    assignmentId,
    studentId: student.id,
    status: "Not started" as const,
    feedback: "",
    savedForLater: false,
    items: [],
  }

  return {
    data: {
      ...data,
      assessments: [...data.assessments, assessment],
      assignments: [...data.assignments, assignment],
      submissions: [...data.submissions, submission],
    },
    assessmentId: assessment.id,
    assignmentId,
  }
}