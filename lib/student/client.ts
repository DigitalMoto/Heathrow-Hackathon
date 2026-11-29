import type { Data } from "@/lib/teacher/types"

export type WorkListItem = {
  assignmentId: string
  title: string
  kind: string
  dueAt: string
  status: string
  isLate: boolean
  score?: string
}

export type StudentBootstrap = {
  data: Data
  stats: {
    displayName: string
    firstName: string
    streak: number
    level: number
    totalXp: number
    xpToNextLevel: number
    levelProgress: number
    weekBoardXp: number
    dailyCapReached: boolean
    weeklyBoardCapReached: boolean
  }
  weekly: Record<string, number>
  profile: {
    motion: "Auto" | "Calm" | "Full"
    onBoards: boolean
    totalXp: number
    todayXp: number
    grace: number
  }
  student: {
    id: string
    displayName: string
    username: string
    ageBand: string
    classId: string
    streak: number
  }
  school: { id: string; name: string; code: string }
}

export function studentApiEnabled() {
  return process.env.NEXT_PUBLIC_SABAQ_API !== "false"
}

export async function studentLogin(
  schoolCode: string,
  username: string,
  pin: string,
) {
  const response = await fetch("/api/auth/student-login", {
    method: "POST",
    credentials: "include",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ schoolCode, username, pin }),
  })
  const json = (await response.json()) as { ok?: boolean; error?: string }
  if (!response.ok || !json.ok) {
    throw new Error(json.error ?? "Could not sign in.")
  }
  return json
}

export async function studentLogout() {
  await fetch("/api/auth/student-logout", {
    method: "POST",
    credentials: "include",
  })
}

/** An API failure that carries the HTTP status, so callers can tell "signed out" (401) from a network blip. */
export class StudentApiError extends Error {
  status: number
  constructor(message: string, status: number) {
    super(message)
    this.status = status
  }
}

export async function fetchBootstrap(): Promise<StudentBootstrap> {
  const response = await fetch("/api/v1/bootstrap", { credentials: "include" })
  const json = (await response.json()) as { error?: string } & StudentBootstrap
  if (!response.ok) throw new StudentApiError(json.error ?? "Could not load your data.", response.status)
  return json
}

export async function fetchWorkList(state: "due" | "done" = "due") {
  const response = await fetch(`/api/v1/work/list?state=${state}`, {
    credentials: "include",
  })
  if (!response.ok) {
    const json = (await response.json()) as { error?: string }
    throw new Error(json.error ?? "Could not load work.")
  }
  return (await response.json()) as { items: WorkListItem[] }
}

export async function startSubmission(assignmentId: string) {
  const response = await fetch("/api/v1/submissions/start", {
    method: "POST",
    credentials: "include",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ assignmentId }),
  })
  const json = (await response.json()) as { error?: string } & Record<string, unknown>
  if (!response.ok) throw new Error(json.error ?? "Could not start.")
  return json as {
    submissionId: string
    status: string
    kind: string
    items: { questionId?: string; prompt: string; max: number; steps?: string[] }[]
    questions: {
      id: string
      type: string
      options?: string[]
      orderItems?: string[]
    }[]
  }
}

export async function startPractice(subtopicId: string, cardKey?: string) {
  const response = await fetch("/api/v1/next-up/start-practice", {
    method: "POST",
    credentials: "include",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ subtopicId, cardKey }),
  })
  const json = (await response.json()) as { error?: string } & {
    submissionId: string
    assignmentId: string
  }
  if (!response.ok) throw new Error(json.error ?? "Could not start practice.")
  return json
}

export async function handInSubmission(
  submissionId: string,
  answers: { questionId: string; value: string }[],
) {
  const response = await fetch("/api/v1/submissions/hand-in", {
    method: "POST",
    credentials: "include",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ submissionId, answers }),
  })
  const json = (await response.json()) as { error?: string } & Record<string, unknown>
  if (!response.ok) throw new Error(json.error ?? "Could not hand in.")
  return json as {
    status: string
    xpAwarded?: number
    xpMessages?: string[]
    items?: { prompt: string; marks?: number; max: number; auto?: string }[]
    objectiveScore?: { total: number; max: number }
    waitingForTeacher?: boolean
  }
}