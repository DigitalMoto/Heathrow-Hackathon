export type WorkListItem = {
  assignmentId: string
  title: string
  kind: string
  dueAt: string
  status: string
  isLate: boolean
  score?: string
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
    items: { questionId?: string; prompt: string; max: number }[]
    questions: {
      id: string
      type: string
      options?: string[]
      orderItems?: string[]
    }[]
  }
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
  return json
}