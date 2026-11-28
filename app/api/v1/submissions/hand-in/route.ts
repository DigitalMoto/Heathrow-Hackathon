import { NextResponse } from "next/server"

import { requireStudent } from "@/lib/server/student-auth"
import { handInSubmission } from "@/lib/student/work-service"
import { DataConflictError, mutateTeacherData } from "@/lib/teacher/mutate"

export async function POST(request: Request) {
  const auth = await requireStudent()
  if (!auth.ok) return auth.response

  const body = (await request.json()) as {
    submissionId?: string
    answers?: { questionId: string; value: string }[]
  }
  if (!body.submissionId || !body.answers) {
    return NextResponse.json({ error: "Hand in your answers." }, { status: 400 })
  }

  try {
    const { result } = await mutateTeacherData(({ data }) =>
      handInSubmission(data, auth.student, body.submissionId!, body.answers!),
    )
    return NextResponse.json(result)
  } catch (error) {
    if (error instanceof DataConflictError) {
      return NextResponse.json(
        { error: error.message, version: error.version },
        { status: 409 },
      )
    }
    const message = error instanceof Error ? error.message : "Could not hand in."
    return NextResponse.json({ error: message }, { status: 400 })
  }
}