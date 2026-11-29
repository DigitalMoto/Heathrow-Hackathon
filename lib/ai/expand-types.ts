import type { LessonBlock, QuestionType } from "@/lib/teacher/types"

export type GeneratedQuestion = {
  text: string
  type: QuestionType
  difficulty: "Easy" | "Medium" | "Hard"
  marks: number
  options?: string[]
  correctOption?: number
  trueAnswer?: boolean
  modelAnswer?: string
}

export type ExpandCurriculumResult = {
  lesson?: { title: string; blocks: LessonBlock[] }
  questions: GeneratedQuestion[]
  reviewNote: string
}