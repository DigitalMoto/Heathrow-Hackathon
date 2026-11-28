import "server-only"

import {
  buildSubmissionItem,
  markSubmissionItems,
  objectiveScore,
  waitingForTeacher,
} from "@/lib/learning/auto-mark"
import { finalizeReturnedSubmission } from "@/lib/learning/outcome"
import type {
  Assessment,
  Assignment,
  Data,
  Question,
  Student,
  Submission,
} from "@/lib/teacher/types"
import { uid } from "@/lib/teacher/uid"

export type WorkListItem = {
  assignmentId: string
  title: string
  kind: Assessment["kind"]
  dueAt: string
  status: Submission["status"]
  isLate: boolean
  score?: string
}

function assignmentOpen(assignment: Assignment, now = Date.now()) {
  return new Date(assignment.opensAt).getTime() <= now
}

function assignmentLate(assignment: Assignment, handedInAt?: string, now = Date.now()) {
  const due = new Date(assignment.dueAt).getTime()
  const handed = handedInAt ? new Date(handedInAt).getTime() : now
  return handed > due
}

export function workListForStudent(data: Data, student: Student): WorkListItem[] {
  return data.assignments
    .filter(
      (assignment) =>
        assignment.schoolId === student.schoolId &&
        assignment.studentIds.includes(student.id) &&
        assignment.status !== "Closed",
    )
    .map((assignment) => {
      const assessment = data.assessments.find(
        (item) => item.id === assignment.assessmentId,
      )
      const submission = data.submissions.find(
        (item) =>
          item.assignmentId === assignment.id && item.studentId === student.id,
      )
      const status = submission?.status ?? "Not started"
      const score =
        status === "Returned"
          ? `${objectiveScore(submission?.items ?? []).total}/${objectiveScore(submission?.items ?? []).max}`
          : undefined
      return {
        assignmentId: assignment.id,
        title: assessment?.title ?? "Work",
        kind: assessment?.kind ?? "Homework",
        dueAt: assignment.dueAt,
        status,
        isLate: Boolean(submission?.late),
        score,
      }
    })
}

export function startSubmission(
  data: Data,
  student: Student,
  assignmentId: string,
): { submission: Submission; assessment: Assessment; questions: Question[] } {
  const assignment = data.assignments.find((item) => item.id === assignmentId)
  if (!assignment || !assignment.studentIds.includes(student.id)) {
    throw new Error("This work is not for you.")
  }
  if (!assignmentOpen(assignment)) {
    throw new Error("This work is not open yet.")
  }
  const assessment = data.assessments.find((item) => item.id === assignment.assessmentId)
  if (!assessment) throw new Error("Assessment not found.")

  const existing = data.submissions.find(
    (item) => item.assignmentId === assignmentId && item.studentId === student.id,
  )
  if (existing && existing.status !== "Not started") {
    return {
      submission: existing,
      assessment,
      questions: questionsForAssessment(data, assessment),
    }
  }

  const questions = questionsForAssessment(data, assessment)
  const submission: Submission = existing ?? {
    id: uid("submission"),
    assignmentId,
    studentId: student.id,
    status: "Not started",
    feedback: "",
    savedForLater: false,
    items: questions.map((question) =>
      buildSubmissionItem(question, assessment.marks[question.id] ?? question.marks),
    ),
  }

  return { submission, assessment, questions }
}

export function questionsForAssessment(data: Data, assessment: Assessment) {
  return assessment.questionIds
    .map((id) => data.questions.find((item) => item.id === id))
    .filter((item): item is Question => Boolean(item))
}

export type HandInResult = {
  status: Submission["status"]
  objectiveScore: { total: number; max: number }
  waitingForTeacher: boolean
  showItemFeedback: boolean
  xpAwarded?: number
  xpMessages?: string[]
  items: SubmissionItemSafe[]
}

export type SubmissionItemSafe = {
  questionId?: string
  prompt: string
  answer: string
  marks?: number
  max: number
  auto?: Submission["items"][number]["auto"]
}

export function handInSubmission(
  data: Data,
  student: Student,
  submissionId: string,
  answers: { questionId: string; value: string }[],
): { data: Data; result: HandInResult } {
  const submission = data.submissions.find(
    (item) => item.id === submissionId && item.studentId === student.id,
  )
  if (!submission) throw new Error("Submission not found.")
  if (submission.status !== "Not started") {
    throw new Error("You already handed this in.")
  }

  const assignment = data.assignments.find(
    (item) => item.id === submission.assignmentId,
  )
  const assessment = data.assessments.find(
    (item) => item.id === assignment?.assessmentId,
  )
  if (!assignment || !assessment) throw new Error("Work not found.")

  const questions = questionsForAssessment(data, assessment)
  const withAnswers = submission.items.map((item) => {
    const value = answers.find((entry) => entry.questionId === item.questionId)?.value ?? item.answer
    return { ...item, answer: value }
  })
  const marked = markSubmissionItems(questions, withAnswers)
  const needsTeacher = waitingForTeacher(marked)
  const handedInAt = new Date().toISOString()
  const late = assignmentLate(assignment, handedInAt)
  const kind = assessment.kind
  const status: Submission["status"] =
    kind === "Exam" || needsTeacher ? "Handed in" : "Returned"

  const nextSubmission: Submission = {
    ...submission,
    items: marked,
    status,
    handedInAt,
    late,
    savedForLater: false,
    feedback: status === "Returned" ? "Well done." : "",
  }

  let nextData: Data = {
    ...data,
    submissions: data.submissions.some((item) => item.id === submission.id)
      ? data.submissions.map((item) =>
          item.id === submission.id ? nextSubmission : item,
        )
      : [...data.submissions, nextSubmission],
  }

  let xpAwarded = 0
  let xpMessages: string[] = []
  if (status === "Returned") {
    const outcome = finalizeReturnedSubmission(nextData, nextSubmission.id)
    nextData = outcome.data
    xpAwarded = outcome.xpAwarded
    xpMessages = outcome.messages
  }

  const showItemFeedback = assessment.showAnswers === "After hand-in"
  const score = objectiveScore(marked)

  return {
    data: nextData,
    result: {
      status,
      objectiveScore: score,
      waitingForTeacher: needsTeacher,
      showItemFeedback,
      xpAwarded: status === "Returned" ? xpAwarded : undefined,
      xpMessages: status === "Returned" ? xpMessages : undefined,
      items: marked.map((item) => ({
        questionId: item.questionId,
        prompt: item.prompt,
        answer: item.answer,
        marks: showItemFeedback || status === "Returned" ? item.marks : undefined,
        max: item.max,
        auto: showItemFeedback || status === "Returned" ? item.auto : undefined,
      })),
    },
  }
}