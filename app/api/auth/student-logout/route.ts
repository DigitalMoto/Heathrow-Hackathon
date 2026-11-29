import { NextResponse } from "next/server"

import { writeStudentSession } from "@/lib/auth/session"

export async function POST() {
  await writeStudentSession(null)
  return NextResponse.json({ ok: true })
}