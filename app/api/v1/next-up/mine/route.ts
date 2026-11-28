import { NextResponse } from "next/server"

import { buildNextUp } from "@/lib/learning/next-up"
import { requireStudent } from "@/lib/server/student-auth"

export async function GET() {
  const auth = await requireStudent()
  if (!auth.ok) return auth.response

  const cards = buildNextUp(auth.data, auth.student.id).map((card) => ({
    key: card.key,
    kind: card.kind,
    subtopicId: card.subtopicId,
    subtopicName: card.subtopicName,
    title: card.title,
    why: card.why,
    assignmentId: card.assignmentId,
    focusPointId: card.focusPointId,
    action: card.action,
  }))
  return NextResponse.json({ cards })
}