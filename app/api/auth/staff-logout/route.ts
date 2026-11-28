import { NextResponse } from "next/server"

import { writeStaffSession } from "@/lib/auth/session"

export async function POST() {
  await writeStaffSession(null)
  return NextResponse.json({ ok: true })
}