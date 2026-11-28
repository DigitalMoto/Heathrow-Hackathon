import { NextResponse } from "next/server"

import { requireStudent } from "@/lib/server/student-auth"
import { mutateTeacherData } from "@/lib/teacher/mutate"
import { startPracticeForSubtopic } from "@/lib/student/practice-service"
import { startSubmission } from "@/lib/student/work-service"

export async function POST(request: Request) {
  const auth = await requireStudent()
  if (!auth.ok) return auth.response

  const body = (await request.json()) as { subtopicId?: string; cardKey?: string }
  const subtopicId = body.subtopicId
  if (!subtopicId) {
    return NextResponse.json({ error: "Choose a subtopic." }, { status: 400 })
  }

  try {
    const { result } = await mutateTeacherData(({ data }) => {
      const created = startPracticeForSubtopic(data, auth.student, subtopicId)
      const started = startSubmission(
        created.data,
        auth.student,
        created.assignmentId,
      )
      const nextData = {
        ...created.data,
        submissions: created.data.submissions.map((item) =>
          item.id === started.submission.id ? started.submission : item,
        ),
      }
      return {
        data: nextData,
        result: {
          assignmentId: created.assignmentId,
          submissionId: started.submission.id,
          cardKey: body.cardKey ?? `subtopic:${subtopicId}`,
        },
      }
    })
    return NextResponse.json(result)
  } catch (error) {
    const message = error instanceof Error ? error.message : "Could not start practice."
    return NextResponse.json({ error: message }, { status: 400 })
  }
}