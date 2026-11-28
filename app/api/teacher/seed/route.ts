import { NextResponse } from "next/server"

import { createSeed } from "@/lib/teacher/seed"
import { saveTeacherData } from "@/lib/teacher/repository"

export async function POST() {
  if (process.env.NODE_ENV === "production") {
    return NextResponse.json({ error: "Not available in production." }, { status: 403 })
  }

  try {
    const seed = createSeed()
    const version = await saveTeacherData(seed, 0)
    return NextResponse.json({ ok: true, version })
  } catch (error) {
    const message = error instanceof Error ? error.message : "Seed failed"
    return NextResponse.json({ error: message }, { status: 500 })
  }
}