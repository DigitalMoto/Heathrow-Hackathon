import type { Assessment, Assignment, Data } from "@/lib/teacher/types"

export function workHandInSummary(data: Data, work: Assignment, assessment: Assessment | undefined) {
  const submissions = data.submissions.filter((item) => item.assignmentId === work.id)
  const total = work.studentIds.length
  if (assessment?.paper) {
    const recorded = submissions.filter((item) => item.status === "Returned" || item.status === "Absent").length
    return { count: recorded, total, label: "recorded" as const }
  }
  const handed = submissions.filter((item) => item.status !== "Not started").length
  return { count: handed, total, label: "in" as const }
}