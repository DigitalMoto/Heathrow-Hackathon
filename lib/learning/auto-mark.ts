import type { Question } from "@/lib/teacher/types"
import type { SubmissionItem } from "@/lib/teacher/types"

function norm(value: string) {
  return value.trim().toLowerCase().replace(/\s+/g, " ")
}

function autoMarkQuestion(
  question: Question,
  answer: string,
): Pick<SubmissionItem, "auto" | "marks"> | null {
  switch (question.type) {
    case "Multiple choice": {
      const options = question.options ?? []
      const pickedIndex = Number(answer)
      const byIndex =
        !Number.isNaN(pickedIndex) && pickedIndex >= 0 && pickedIndex < options.length
          ? pickedIndex
          : options.findIndex((item) => norm(item) === norm(answer))
      const correct = question.correctOption ?? 0
      const right = byIndex === correct
      return {
        auto: right ? "Right" : "Wrong",
        marks: right ? question.marks : 0,
      }
    }
    case "True or false": {
      const value = norm(answer)
      const bool =
        value === "true" || value === "yes"
          ? true
          : value === "false" || value === "no"
            ? false
            : null
      if (bool == null) return null
      const right = bool === question.trueAnswer
      return {
        auto: right ? "Right" : "Wrong",
        marks: right ? question.marks : 0,
      }
    }
    case "Fill the gap": {
      const words = question.gapWords ?? []
      const right = words.some((word) => norm(word) === norm(answer))
      return {
        auto: right ? "Right" : "Wrong",
        marks: right ? question.marks : 0,
      }
    }
    case "Ordering": {
      const expected = (question.orderItems ?? []).join("|")
      const right = norm(answer) === norm(expected.replace(/\|/g, ", "))
      return {
        auto: right ? "Right" : "Wrong",
        marks: right ? question.marks : 0,
      }
    }
    default:
      return null
  }
}

export function buildSubmissionItem(
  question: Question,
  max: number,
  answer = "",
): SubmissionItem {
  const base: SubmissionItem = {
    questionId: question.id,
    prompt: question.text,
    answer,
    max,
    ...(question.type === "Short answer" ? { modelAnswer: question.modelAnswer } : {}),
    ...(question.type === "Teacher check"
      ? {
          steps: (question.steps ?? []).map((label) => ({ label, done: false })),
        }
      : {}),
  }
  return base
}

export function markSubmissionItems(
  questions: Question[],
  items: SubmissionItem[],
): SubmissionItem[] {
  return items.map((item) => {
    const question = questions.find((entry) => entry.id === item.questionId)
    if (!question) return item
    const auto = autoMarkQuestion(question, item.answer)
    if (!auto) return item
    return { ...item, ...auto }
  })
}

export function waitingForTeacher(items: SubmissionItem[]) {
  return items.some((item) => item.marks == null)
}

export function objectiveScore(items: SubmissionItem[]) {
  const scored = items.filter((item) => item.marks != null)
  const total = scored.reduce((sum, item) => sum + (item.marks ?? 0), 0)
  const max = items.reduce((sum, item) => sum + item.max, 0)
  return { total, max }
}