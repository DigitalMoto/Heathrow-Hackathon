import { NextResponse } from "next/server"

import { objectiveScore } from "@/lib/learning/auto-mark"
import { requireStudent } from "@/lib/server/student-auth"

export async function GET(request: Request) {
  const auth = await requireStudent()
  if (!auth.ok) return auth.response

  const submissionId = new URL(request.url).searchParams.get("submissionId")
  if (!submissionId) {
    return NextResponse.json({ error: "Choose a submission." }, { status: 400 })
  }

  const submission = auth.data.submissions.find(
    (item) => item.id === submissionId && item.studentId === auth.student.id,
  )
  if (!submission) {
    return NextResponse.json({ error: "Not found." }, { status: 404 })
  }

  const assignment = auth.data.assignments.find(
    (item) => item.id === submission.assignmentId,
  )
  const assessment = auth.data.assessments.find(
    (item) => item.id === assignment?.assessmentId,
  )
  const showFeedback =
    submission.status === "Returned" || assessment?.showAnswers === "After hand-in"
  const score = objectiveScore(submission.items)

  return NextResponse.json({
    submissionId: submission.id,
    status: submission.status,
    feedback: submission.status === "Returned" ? submission.feedback : "",
    outcome: {
      isReady: submission.status !== "Handed in" || !submission.items.some((item) => item.marks == null),
      score: `${score.total}/${score.max}`,
    },
    items: showFeedback
      ? submission.items
      : submission.items.map((item) => ({
          questionId: item.questionId,
          prompt: item.prompt,
          answer: item.answer,
          max: item.max,
        })),
  })
}