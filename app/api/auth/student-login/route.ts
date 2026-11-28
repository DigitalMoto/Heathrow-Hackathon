import { NextResponse } from "next/server"

import { writeStudentSession } from "@/lib/auth/session"
import { loadTeacherData } from "@/lib/teacher/repository"

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      schoolCode?: string
      username?: string
      pin?: string
    }
    const schoolCode = body.schoolCode?.trim().toUpperCase() ?? ""
    const username = body.username?.trim().toLowerCase() ?? ""
    const pin = body.pin?.trim() ?? ""

    const { data } = await loadTeacherData()
    const school = data.schools.find((item) => item.code === schoolCode)
    if (!school) {
      return NextResponse.json(
        { ok: false, error: "Check your school code, username and PIN." },
        { status: 401 },
      )
    }

    const student = data.students.find(
      (item) =>
        item.schoolId === school.id &&
        item.username === username &&
        item.status !== "Archived",
    )
    if (!student) {
      return NextResponse.json(
        { ok: false, error: "Check your school code, username and PIN." },
        { status: 401 },
      )
    }

    if (student.status === "Locked out") {
      return NextResponse.json(
        { ok: false, error: "Too many tries. Ask your teacher to reset your PIN." },
        { status: 423 },
      )
    }

    if (student.pin !== pin) {
      return NextResponse.json(
        { ok: false, error: "Check your school code, username and PIN." },
        { status: 401 },
      )
    }

    const signedInAt = Date.now()
    await writeStudentSession({
      studentId: student.id,
      schoolId: school.id,
      signedInAt,
    })

    return NextResponse.json({
      ok: true,
      student: {
        id: student.id,
        displayName: student.displayName,
        ageBand: student.ageBand,
        classId: student.classId,
      },
      school: { id: school.id, name: school.name, code: school.code },
    })
  } catch (error) {
    const message = error instanceof Error ? error.message : "Sign-in failed"
    return NextResponse.json({ ok: false, error: message }, { status: 500 })
  }
}