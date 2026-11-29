import "server-only"

import type { ExpandCurriculumResult, GeneratedQuestion } from "@/lib/ai/expand-types"
import { geminiGenerateJson } from "@/lib/ai/gemini"
import {
  promptLinesForCustomisation,
  sanitiseAdaptationIds,
  sanitisePreferenceIds,
  type LessonAdaptationId,
  type LessonPreferenceId,
} from "@/lib/learning/lesson-customisation"
import type { LessonBlock, QuestionType } from "@/lib/teacher/types"

export type { ExpandCurriculumResult, GeneratedQuestion } from "@/lib/ai/expand-types"

export type ExpandCurriculumInput = {
  subjectName: string
  topicName: string
  subtopicName: string
  teacherNotes?: string
  existingLessonTitle?: string
  focus?: string
  questionCount: number
  includeLesson: boolean
  learningPreferences?: LessonPreferenceId[]
  lessonAdaptations?: LessonAdaptationId[]
}

function coerceQuestionType(value: string): QuestionType | null {
  const map: Record<string, QuestionType> = {
    multiple_choice: "Multiple choice",
    true_false: "True or false",
    short_answer: "Short answer",
  }
  return map[value] ?? null
}

function sanitizeBlocks(raw: unknown): LessonBlock[] {
  if (!Array.isArray(raw)) return []
  const blocks: LessonBlock[] = []
  for (const item of raw) {
    if (!item || typeof item !== "object") continue
    const row = item as Record<string, unknown>
    if (row.type === "text" && typeof row.text === "string" && row.text.trim()) {
      const pedagogy = sanitisePreferenceIds([row.pedagogy])[0]
      blocks.push(
        pedagogy
          ? { type: "text", text: row.text.trim(), pedagogy }
          : { type: "text", text: row.text.trim() },
      )
    }
  }
  return blocks
}

function sanitizeQuestions(raw: unknown): GeneratedQuestion[] {
  if (!Array.isArray(raw)) return []
  const out: GeneratedQuestion[] = []
  for (const item of raw) {
    if (!item || typeof item !== "object") continue
    const row = item as Record<string, unknown>
    if (typeof row.text !== "string" || !row.text.trim()) continue
    const type = coerceQuestionType(String(row.type ?? ""))
    if (!type) continue
    const difficulty =
      row.difficulty === "Easy" || row.difficulty === "Hard" ? row.difficulty : "Medium"
    const marks = typeof row.marks === "number" && row.marks > 0 ? Math.round(row.marks) : 1
    const base: GeneratedQuestion = {
      text: row.text.trim(),
      type,
      difficulty,
      marks,
    }
    if (type === "Multiple choice" && Array.isArray(row.options)) {
      const options = row.options.filter((opt): opt is string => typeof opt === "string" && !!opt.trim()).map((opt) => opt.trim())
      if (options.length >= 2) {
        let correctOption = typeof row.correctOption === "number" ? row.correctOption : 0
        if (correctOption < 0 || correctOption >= options.length) correctOption = 0
        out.push({ ...base, options, correctOption })
        continue
      }
    }
    if (type === "True or false" && typeof row.trueAnswer === "boolean") {
      out.push({ ...base, trueAnswer: row.trueAnswer })
      continue
    }
    if (type === "Short answer" && typeof row.modelAnswer === "string" && row.modelAnswer.trim()) {
      out.push({ ...base, modelAnswer: row.modelAnswer.trim() })
      continue
    }
  }
  return out
}

function buildPrompt(input: ExpandCurriculumInput) {
  const lines = [
    "You help UK Islamic supplementary school (madrasah) teachers aged 5-16.",
    "Output JSON only, matching this schema:",
    JSON.stringify({
      lesson: input.includeLesson
        ? {
            title: "string",
            blocks: [{ type: "text", text: "string", pedagogy: "visual | auditory | ... optional" }],
          }
        : null,
      questions: [
        {
          type: "multiple_choice | true_false | short_answer",
          text: "string",
          difficulty: "Easy | Medium | Hard",
          marks: 1,
          options: ["only for multiple_choice"],
          correctOption: 0,
          trueAnswer: true,
          modelAnswer: "only for short_answer",
        },
      ],
    }),
    "",
    `Subject: ${input.subjectName}`,
    `Topic: ${input.topicName}`,
    `Subtopic: ${input.subtopicName}`,
  ]
  if (input.teacherNotes) lines.push(`Teacher notes: ${input.teacherNotes}`)
  if (input.existingLessonTitle) lines.push(`Existing lesson title (for context): ${input.existingLessonTitle}`)
  if (input.focus) lines.push(`Teacher focus: ${input.focus}`)
  const customLines = promptLinesForCustomisation(
    input.learningPreferences ?? [],
    input.lessonAdaptations ?? [],
  )
  if (customLines.length) {
    lines.push("", ...customLines)
  }
  lines.push(
    "",
    `Generate ${input.questionCount} quiz questions for this subtopic.`,
    input.includeLesson
      ? "Also generate one short lesson (4-8 text blocks). Each block may include optional pedagogy (visual, auditory, reading_writing, practical, movement, discussion, reflective, mixed) matching how that block is meant to be delivered."
      : "Set lesson to null.",
    "",
    "Rules:",
    "- English only in lesson blocks and questions.",
    "- Never quote the Quran, any hadith, Arabic duas, or fiqh rulings. Do not invent religious Arabic text.",
    "- Stick to widely taught facts appropriate for children. No sectarian controversy.",
    "- Questions must be safe to mark automatically (multiple choice, true/false, or short answer with a brief model answer).",
    "- End every lesson with a text block: \"Demo AI draft — a teacher must review before students see this.\"",
  )
  return lines.join("\n")
}

export async function expandCurriculumContent(input: ExpandCurriculumInput): Promise<ExpandCurriculumResult> {
  const raw = await geminiGenerateJson(buildPrompt(input))
  let parsed: Record<string, unknown>
  try {
    parsed = JSON.parse(raw) as Record<string, unknown>
  } catch {
    throw new Error("Gemini did not return valid JSON.")
  }
  const questions = sanitizeQuestions(parsed.questions).slice(0, Math.min(input.questionCount, 12))
  if (!questions.length) {
    throw new Error("No usable questions were generated. Try a different focus.")
  }
  let lesson: ExpandCurriculumResult["lesson"]
  if (input.includeLesson && parsed.lesson && typeof parsed.lesson === "object") {
    const row = parsed.lesson as Record<string, unknown>
    const title = typeof row.title === "string" ? row.title.trim() : ""
    const blocks = sanitizeBlocks(row.blocks)
    if (title && blocks.length) {
      lesson = { title, blocks }
    }
  }
  return {
    lesson,
    questions,
    reviewNote: "AI draft — review in Content before approving for students.",
  }
}