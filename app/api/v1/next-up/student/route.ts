import { NextResponse } from "next/server"

import { buildNextUp } from "@/lib/learning/next-up"
import { readStaffSession } from "@/lib/auth/session"
import { loadTeacherData } from "@/lib/teacher/repository"

export async function GET(request: Request) {
  const session = await readStaffSession()
  if (!session) {
    return NextResponse.json({ error: "Sign in again." }, { status: 401 })
  }

  const studentId = new URL(request.url).searchParams.get("studentId")
  const count = Number(new URL(request.url).searchParams.get("count") ?? "5")
  if (!studentId) {
    return NextResponse.json({ error: "Choose a student." }, { status: 400 })
  }

  const { data } = await loadTeacherData()
  const student = data.students.find(
    (item) => item.id === studentId && item.schoolId === session.schoolId,
  )
  if (!student) {
    return NextResponse.json({ error: "Not found." }, { status: 404 })
  }

  const staff = data.staff.find((item) => item.id === session.staffId)
  const teaches =
    staff?.role === "SchoolAdmin" ||
    data.classes.some(
      (item) =>
        item.id === student.classId && item.teacherIds.includes(session.staffId),
    )
  if (!teaches) {
    return NextResponse.json({ error: "Not found." }, { status: 404 })
  }

  const cards = buildNextUp(data, studentId, { staff: true, count })
  return NextResponse.json({ cards })
}