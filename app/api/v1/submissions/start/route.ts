import { NextResponse } from "next/server"

import { requireStudent } from "@/lib/server/student-auth"
import { mutateTeacherData } from "@/lib/teacher/mutate"
import { startSubmission } from "@/lib/student/work-service"

export async function POST(request: Request) {
  const auth = await requireStudent()
  if (!auth.ok) return auth.response

  const body = (await request.json()) as { assignmentId?: string }
  if (!body.assignmentId) {
    return NextResponse.json({ error: "Choose a piece of work." }, { status: 400 })
  }

  try {
    const { result } = await mutateTeacherData(({ data }) => {
      const started = startSubmission(data, auth.student, body.assignmentId!)
      const exists = data.submissions.some((item) => item.id === started.submission.id)
      const nextData = exists
        ? data
        : { ...data, submissions: [...data.submissions, started.submission] }
      return {
        data: nextData,
        result: {
          submissionId: started.submission.id,
          status: started.submission.status,
          kind: started.assessment.kind,
          items: started.submission.items.map((item) => ({
            questionId: item.questionId,
            prompt: item.prompt,
            max: item.max,
            steps: item.steps,
          })),
          questions: started.questions.map((question) => ({
            id: question.id,
            type: question.type,
            options: question.options,
            orderItems: question.orderItems,
          })),
        },
      }
    })
    return NextResponse.json(result)
  } catch (error) {
    const message = error instanceof Error ? error.message : "Could not start work."
    return NextResponse.json({ error: message }, { status: 400 })
  }
}