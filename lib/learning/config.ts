export const modelConfig = {
  /** D-28 strict: when false, written work still moves Recite subtopics (demo). */
  allowReciteWrittenWork: true,
  masteryStart: 30,
  confidenceHalfLifeDays: 45,
} as const

export function difficultyNumber(level: "Easy" | "Medium" | "Hard") {
  if (level === "Easy") return 30
  if (level === "Hard") return 70
  return 50
}

export function sourceWeight(
  kind: "Homework" | "Exam" | "Practice" | "Diagnostic",
) {
  if (kind === "Exam") return 1.0
  if (kind === "Homework") return 0.7
  if (kind === "Diagnostic") return 0.6
  return 0.4
}

export function itemFactor(itemCount: number) {
  return Math.min(1, 0.4 + 0.2 * itemCount)
}

export function recitationWeight(part: string) {
  if (part.includes("manzil")) return 1.0
  if (part.includes("sabqi")) return 0.9
  return 0.7
}

export function recitationScore(rating: number) {
  const table = [0.2, 0.4, 0.6, 0.8, 1.0]
  return table[Math.min(5, Math.max(1, rating)) - 1] ?? 0.2
}