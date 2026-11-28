import { NextResponse } from "next/server"

import { writeStaffSession } from "@/lib/auth/session"
import { loadTeacherData } from "@/lib/teacher/repository"
import { toClientStaffSession } from "@/lib/auth/session"

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as { email?: string; password?: string }
    const email = body.email?.trim().toLowerCase() ?? ""
    const password = body.password ?? ""
    if (!email || !password) {
      return NextResponse.json(
        { ok: false, error: "Check your email and password." },
        { status: 400 },
      )
    }

    const { data } = await loadTeacherData()
    const match = data.staff.find(
      (item) =>
        item.email.toLowerCase() === email && item.status === "Active",
    )
    if (!match || match.password !== password) {
      return NextResponse.json(
        { ok: false, error: "Check your email and password." },
        { status: 401 },
      )
    }

    const signedInAt = Date.now()
    const session = {
      staffId: match.id,
      schoolId: match.schoolId,
      signedInAt,
    }
    await writeStaffSession(session)

    return NextResponse.json({
      ok: true,
      session: toClientStaffSession(session),
      staff: { id: match.id, role: match.role, schoolId: match.schoolId },
    })
  } catch (error) {
    const message = error instanceof Error ? error.message : "Sign-in failed"
    return NextResponse.json({ ok: false, error: message }, { status: 500 })
  }
}