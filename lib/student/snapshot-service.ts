import "server-only"

import { dayKey } from "@/lib/learning/xp"
import type { Data, Student } from "@/lib/teacher/types"

export function buildStudentSnapshot(data: Data, student: Student): Data {
  const classId = student.classId
  const schoolId = student.schoolId
  const classStudents = data.students
    .filter((item) => item.schoolId === schoolId && item.classId === classId)
    .map((item) => ({ ...item, pin: "" }))

  const myAssignments = data.assignments.filter((work) =>
    work.studentIds.includes(student.id),
  )
  const assessmentIds = new Set(myAssignments.map((work) => work.assessmentId))
  const questionIds = new Set<string>()
  for (const assessment of data.assessments) {
    if (assessmentIds.has(assessment.id)) {
      assessment.questionIds.forEach((id) => questionIds.add(id))
    }
  }
  const practiceAssessments = data.assessments.filter(
    (item) =>
      item.title.startsWith("Practice: ") &&
      myAssignments.some((work) => work.assessmentId === item.id),
  )
  practiceAssessments.forEach((item) =>
    item.questionIds.forEach((id) => questionIds.add(id),
  ))

  const subtopicIds = new Set<string>()
  for (const question of data.questions) {
    if (questionIds.has(question.id)) {
      question.subtopicIds.forEach((id) => subtopicIds.add(id))
    }
  }
  data.progress
    .filter((row) => row.studentId === student.id)
    .forEach((row) => subtopicIds.add(row.subtopicId))

  const topicIds = new Set(
    data.subtopics
      .filter((item) => subtopicIds.has(item.id))
      .map((item) => item.topicId),
  )
  const subjectIds = new Set(
    data.topics
      .filter((item) => topicIds.has(item.id))
      .map((item) => item.subjectId),
  )

  return {
    ...data,
    schools: data.schools.filter((item) => item.id === schoolId),
    staff: [],
    students: classStudents,
    assignments: myAssignments,
    assessments: data.assessments.filter(
      (item) =>
        assessmentIds.has(item.id) ||
        practiceAssessments.some((p) => p.id === item.id),
    ),
    submissions: data.submissions.filter((item) => item.studentId === student.id),
    questions: data.questions.filter(
      (item) =>
        questionIds.has(item.id) ||
        (item.review.status === "Approved" &&
          item.subtopicIds.some((id) => subtopicIds.has(id))),
    ),
    progress: data.progress.filter((item) => item.studentId === student.id),
    studentStats: data.studentStats.filter((item) => item.studentId === student.id),
    xpEntries: data.xpEntries.filter((item) => item.studentId === student.id),
    scheme: data.scheme.filter((row) => row.classId === classId),
    focus: data.focus.filter(
      (item) =>
        item.classId === classId &&
        (item.scope === "class" || item.studentId === student.id),
    ),
    recordings: data.recordings.filter((item) => item.studentId === student.id),
    subjects: data.subjects.filter((item) => subjectIds.has(item.id)),
    topics: data.topics.filter((item) => topicIds.has(item.id)),
    subtopics: data.subtopics.filter((item) => subtopicIds.has(item.id)),
    lessons: data.lessons.filter((item) =>
      item.subtopicIds.some((id) => subtopicIds.has(id)),
    ),
    boards: data.boards.filter((item) => item.classId === classId),
    terms: data.terms.filter((item) => item.schoolId === schoolId),
    classes: data.classes.filter((item) => item.id === classId),
    notifications: [],
    audit: [],
    comments: [],
    placements: [],
    recitation: [],
    hifzPlans: data.hifzPlans.filter((item) => item.studentId === student.id),
    showOtherTraditions: data.showOtherTraditions,
  }
}

export function weeklyBoardXp(data: Data, student: Student) {
  const board = data.boards.find((item) => item.classId === student.classId)
  return board?.weeklyXp ?? {}
}

export function todayXpForStudent(data: Data, studentId: string) {
  const today = dayKey()
  return data.xpEntries
    .filter(
      (item) =>
        item.studentId === studentId &&
        item.dayKey === today &&
        item.kind !== "classGoal" &&
        item.kind !== "helper",
    )
    .reduce((sum, item) => sum + item.points, 0)
}