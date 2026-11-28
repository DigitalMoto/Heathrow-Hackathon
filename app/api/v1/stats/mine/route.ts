import { NextResponse } from "next/server"

import { buildStudentStats } from "@/lib/student/stats-service"
import { requireStudent } from "@/lib/server/student-auth"

export async function GET() {
  const auth = await requireStudent()
  if (!auth.ok) return auth.response

  return NextResponse.json(buildStudentStats(auth.data, auth.student))
}