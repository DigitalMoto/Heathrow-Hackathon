import type { LessonBlock } from "@/lib/teacher/types"

import {
  LESSON_ADAPTATIONS,
  LESSON_PREFERENCES,
  type LessonAdaptationId,
  type LessonPreferenceId,
} from "@/lib/learning/lesson-customisation"

function labelPrefs(ids: LessonPreferenceId[]) {
  return ids.map((id) => LESSON_PREFERENCES.find((item) => item.id === id)?.label ?? id)
}

function labelNeeds(ids: LessonAdaptationId[]) {
  return ids.map((id) => LESSON_ADAPTATIONS.find((item) => item.id === id)?.label ?? id)
}

function splitLongParagraphs(blocks: LessonBlock[]): LessonBlock[] {
  const out: LessonBlock[] = []
  for (const block of blocks) {
    if (block.type !== "text" || block.text.length < 320) {
      out.push(block)
      continue
    }
    const parts = block.text.split(/(?<=[.!?])\s+/).filter(Boolean)
    if (parts.length < 2) {
      out.push(block)
      continue
    }
    const pedagogy = block.pedagogy
    for (const part of parts) {
      out.push({ type: "text", text: part.trim(), pedagogy })
    }
  }
  return out
}

export function personaliseLessonBlocks(
  blocks: LessonBlock[],
  preferences: LessonPreferenceId[] | undefined,
  adaptations: LessonAdaptationId[] | undefined,
): LessonBlock[] {
  const prefs = preferences ?? []
  const needs = adaptations ?? []
  if (!prefs.length && !needs.length) return blocks

  const introParts: string[] = []
  if (prefs.length) {
    introParts.push(`Formats emphasised: ${labelPrefs(prefs).join(", ")}.`)
  }
  if (needs.length) {
    introParts.push(`Adaptations for you: ${labelNeeds(needs).join(", ")}.`)
  }

  let next: LessonBlock[] = [...blocks]
  if (needs.some((id) => id === "dyslexia" || id === "working_memory" || id === "adhd")) {
    next = splitLongParagraphs(next)
  }
  if (needs.includes("planning")) {
    const steps = next.filter((block) => block.type === "text").length
    if (steps > 2) {
      introParts.push(`This lesson has about ${steps} parts — tick each off in your head as you finish.`)
    }
  }

  return [{ type: "text", text: introParts.join(" ") }, ...next]
}