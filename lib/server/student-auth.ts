import "server-only"

import { NextResponse } from "next/server"

import { readStudentSession } from "@/lib/auth/session"
import { loadTeacherData } from "@/lib/teacher/repository"
import type { Data, Student } from "@/lib/teacher/types"

export async function requireStudent(): Promise<
  | { ok: true; student: Student; schoolId: string; data: Data; version: number }
  | { ok: false; response: NextResponse }
> {
  const session = await readStudentSession()
  if (!session) {
    return {
      ok: false,
      response: NextResponse.json({ error: "Sign in again." }, { status: 401 }),
    }
  }

  const { data, version } = await loadTeacherData()
  const student = data.students.find(
    (item) => item.id === session.studentId && item.schoolId === session.schoolId,
  )
  if (!student || student.status === "Archived") {
    return {
      ok: false,
      response: NextResponse.json({ error: "Sign in again." }, { status: 401 }),
    }
  }

  return { ok: true, student, schoolId: session.schoolId, data, version }
}