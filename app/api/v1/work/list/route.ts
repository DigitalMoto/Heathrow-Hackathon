import { NextResponse } from "next/server"

import { requireStudent } from "@/lib/server/student-auth"
import { workListForStudent } from "@/lib/student/work-service"

export async function GET(request: Request) {
  const auth = await requireStudent()
  if (!auth.ok) return auth.response

  const url = new URL(request.url)
  const state = url.searchParams.get("state") ?? "due"

  let items = workListForStudent(auth.data, auth.student)
  if (state === "due") {
    items = items.filter((item) => item.status !== "Returned")
  } else if (state === "done") {
    items = items.filter((item) => item.status === "Returned")
  }

  return NextResponse.json({ items })
}