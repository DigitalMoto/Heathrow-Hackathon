import classSchemeDemo from "../../seed/content/class-scheme-demo.json"
import type { Assessment, Assignment, Question, Student } from "@/lib/teacher/types"
import questionsImport from "../../seed/content/oak-questions-import.json"
import assessmentsImport from "../../seed/content/oak-assessments-import.json"

export type OakQuestionsImportFile = {
  license: string
  source: string
  generatedAt?: string
  questions: Question[]
}

export type OakAssessmentsImportFile = {
  license: string
  source: string
  assessments: Assessment[]
}

export const oakImportedQuestions = (
  questionsImport as OakQuestionsImportFile
).questions

export const oakImportedAssessments = (
  assessmentsImport as unknown as OakAssessmentsImportFile
).assessments

const DEMO_META_PREFIX = "q-oak-"

export function mergeOakQuizQuestions(base: Question[]): Question[] {
  const strip = base.filter((item) => !item.id.startsWith(DEMO_META_PREFIX))
  const ids = new Set(strip.map((item) => item.id))
  const extra = oakImportedQuestions.filter((item) => !ids.has(item.id))
  return [...strip, ...extra]
}

export function mergeOakAssessments(base: Assessment[]): Assessment[] {
  const ids = new Set(base.map((item) => item.id))
  const extra = oakImportedAssessments.filter((item) => !ids.has(item.id))
  return [...base, ...extra]
}

function oakAssessmentForSubtopic(subtopicId: string): Assessment | undefined {
  return oakImportedAssessments.find((assessment) =>
    assessment.questionIds.some((questionId) => {
      const question = oakImportedQuestions.find((item) => item.id === questionId)
      return question?.subtopicIds.includes(subtopicId)
    }),
  )
}

export function mergeOakAssignments(
  base: Assignment[],
  students: Student[],
  classId = "class-3a",
): Assignment[] {
  const classStudents = students.filter((item) => item.classId === classId)
  if (!classStudents.length) return base

  const ids = new Set(base.map((item) => item.id))
  const scheme = classSchemeDemo.scheme.filter(
    (row) => row.classId === classId && row.open,
  )

  const extra: Assignment[] = []
  for (const row of scheme) {
    const assessment = oakAssessmentForSubtopic(row.subtopicId)
    if (!assessment) continue
    const assignmentId = `work-oak-hw-${row.subtopicId.replace(/^sub-oak-/, "").slice(0, 36)}`
    if (ids.has(assignmentId)) continue

    const week = row.suggestedWeek ?? extra.length + 1
    const openDay = `2026-11-${String(10 + week).padStart(2, "0")}T17:00:00Z`
    const dueDay = `2026-11-${String(12 + week).padStart(2, "0")}T17:00:00Z`
    extra.push({
      id: assignmentId,
      schoolId: "school-demo",
      assessmentId: assessment.id,
      classId,
      studentIds: classStudents.map((item) => item.id),
      opensAt: openDay,
      dueAt: dueDay,
      note: "Oak RE homework",
      status: week <= 2 ? "Past due" : "Open",
    })
  }

  return extra.length ? [...base, ...extra] : base
}