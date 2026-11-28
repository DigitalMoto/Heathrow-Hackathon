import type { NextUpKind } from "@/lib/learning/next-up"

export type NextUpCardStudent = {
  key: string
  kind: NextUpKind
  subtopicId?: string
  subtopicName?: string
  title?: string
  why: string
  assignmentId?: string
  focusPointId?: string
  action?: "work" | "practice"
}