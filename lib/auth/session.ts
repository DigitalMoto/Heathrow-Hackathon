import "server-only"

import { cookies } from "next/headers"

import type { Session as StaffClientSession } from "@/lib/teacher/types"

export const STAFF_COOKIE = "sabaq_staff_session"
export const STUDENT_COOKIE = "sabaq_student_session"
export const TWELVE_HOURS_MS = 12 * 60 * 60 * 1000

export type StaffSessionPayload = {
  staffId: string
  schoolId: string
  signedInAt: number
}

export type StudentSessionPayload = {
  studentId: string
  schoolId: string
  signedInAt: number
}

export async function readStaffSession(): Promise<StaffSessionPayload | null> {
  const raw = (await cookies()).get(STAFF_COOKIE)?.value
  if (!raw) return null
  try {
    const parsed = JSON.parse(raw) as StaffSessionPayload
    if (Date.now() - parsed.signedInAt > TWELVE_HOURS_MS) return null
    return parsed
  } catch {
    return null
  }
}

export async function writeStaffSession(payload: StaffSessionPayload | null) {
  const jar = await cookies()
  if (!payload) {
    jar.delete(STAFF_COOKIE)
    return
  }
  jar.set(STAFF_COOKIE, JSON.stringify(payload), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: TWELVE_HOURS_MS / 1000,
  })
}

export async function readStudentSession(): Promise<StudentSessionPayload | null> {
  const raw = (await cookies()).get(STUDENT_COOKIE)?.value
  if (!raw) return null
  try {
    const parsed = JSON.parse(raw) as StudentSessionPayload
    if (Date.now() - parsed.signedInAt > TWELVE_HOURS_MS) return null
    return parsed
  } catch {
    return null
  }
}

export async function writeStudentSession(payload: StudentSessionPayload | null) {
  const jar = await cookies()
  if (!payload) {
    jar.delete(STUDENT_COOKIE)
    return
  }
  jar.set(STUDENT_COOKIE, JSON.stringify(payload), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: TWELVE_HOURS_MS / 1000,
  })
}

export function toClientStaffSession(
  payload: StaffSessionPayload,
): StaffClientSession {
  return { staffId: payload.staffId, signedInAt: payload.signedInAt }
}