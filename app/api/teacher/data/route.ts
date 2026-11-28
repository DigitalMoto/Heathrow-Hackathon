import { NextResponse } from "next/server"

import {
  readStaffSession,
  toClientStaffSession,
} from "@/lib/auth/session"
import { loadTeacherData, saveTeacherData } from "@/lib/teacher/repository"
import type { Data } from "@/lib/teacher/types"

export async function GET() {
  try {
    const { data, version } = await loadTeacherData()
    const staffSession = await readStaffSession()
    return NextResponse.json({
      data,
      version,
      session: staffSession ? toClientStaffSession(staffSession) : null,
    })
  } catch (error) {
    const message = error instanceof Error ? error.message : "Could not load data"
    return NextResponse.json({ error: message }, { status: 500 })
  }
}

export async function PUT(request: Request) {
  try {
    const body = (await request.json()) as { data: Data; version: number }
    if (!body?.data || typeof body.version !== "number") {
      return NextResponse.json({ error: "Send data and version." }, { status: 400 })
    }

    const staffSession = await readStaffSession()
    if (staffSession) {
      const staff = body.data.staff.find((item) => item.id === staffSession.staffId)
      if (!staff || staff.schoolId !== staffSession.schoolId) {
        return NextResponse.json({ error: "Sign in again." }, { status: 401 })
      }
    }

    try {
      const version = await saveTeacherData(body.data, body.version)
      return NextResponse.json({ data: body.data, version })
    } catch (error) {
      const message = error instanceof Error ? error.message : "Save failed"
      if (message.includes("Someone else changed")) {
        const { data, version } = await loadTeacherData()
        return NextResponse.json(
          { error: message, data, version },
          { status: 409 },
        )
      }
      throw error
    }
  } catch (error) {
    const message = error instanceof Error ? error.message : "Could not save data"
    return NextResponse.json({ error: message }, { status: 500 })
  }
}