"use client"

import { useEffect, useState } from "react"
import { toast } from "sonner"

import { LessonBlocks } from "@/components/teacher/lesson-blocks"
import { Button } from "@/components/ui/button"
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { LessonCustomisationPicker } from "@/components/teacher/lesson-customisation-picker"
import type { ExpandCurriculumResult } from "@/lib/ai/expand-types"
import {
  sanitiseAdaptationIds,
  sanitisePreferenceIds,
  type LessonAdaptationId,
  type LessonPreferenceId,
} from "@/lib/learning/lesson-customisation"
import type { Subtopic } from "@/lib/teacher/types"
import { useTeacher } from "@/lib/teacher/store"

type Props = {
  subtopic: Subtopic | undefined
  embedded?: boolean
}

export function CurriculumExpand({ subtopic, embedded }: Props) {
  const teacher = useTeacher()
  const staff = teacher.staff
  const [focus, setFocus] = useState("")
  const [questionCount, setQuestionCount] = useState(4)
  const [includeLesson, setIncludeLesson] = useState(true)
  const [loading, setLoading] = useState(false)
  const [draft, setDraft] = useState<ExpandCurriculumResult | null>(null)
  const [learningPreferences, setLearningPreferences] = useState<LessonPreferenceId[]>([])
  const [lessonAdaptations, setLessonAdaptations] = useState<LessonAdaptationId[]>([])

  useEffect(() => {
    if (!subtopic) {
      setLearningPreferences([])
      setLessonAdaptations([])
      return
    }
    setLearningPreferences(sanitisePreferenceIds(subtopic.lessonPreferences))
    setLessonAdaptations(sanitiseAdaptationIds(subtopic.lessonAdaptations))
  }, [subtopic])

  async function generate() {
    if (!subtopic) {
      toast.error("Pick a subtopic first.")
      return
    }
    setLoading(true)
    setDraft(null)
    try {
      const response = await fetch("/api/v1/curriculum/expand", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          subtopicId: subtopic.id,
          focus,
          questionCount,
          includeLesson,
          learningPreferences,
          lessonAdaptations,
        }),
      })
      const payload = (await response.json()) as ExpandCurriculumResult & { error?: string }
      if (!response.ok) {
        toast.error(payload.error ?? "Generation failed.")
        return
      }
      setDraft(payload)
      toast.success("Draft ready — review before students see it.")
    } catch {
      toast.error("Could not reach the server.")
    } finally {
      setLoading(false)
    }
  }

  function saveDraft() {
    if (!draft || !staff || !subtopic) return
    const schoolId = staff.schoolId
    const review = { status: "Draft" as const, authorId: staff.id }
    let saved = 0
    if (draft.lesson) {
      const result = teacher.saveLesson({
        id: "new",
        schoolId,
        title: draft.lesson.title,
        blocks: draft.lesson.blocks,
        subtopicIds: [subtopic.id],
        tradition: subtopic.tradition,
        review,
        used: false,
        updatedAt: new Date().toISOString().slice(0, 10),
      })
      if (result.ok) saved += 1
      else toast.error(result.error)
    }
    for (const item of draft.questions) {
      const result = teacher.saveQuestion({
        id: "new",
        schoolId,
        type: item.type,
        text: item.text,
        subtopicIds: [subtopic.id],
        difficulty: item.difficulty,
        marks: item.marks,
        tradition: subtopic.tradition,
        review,
        used: false,
        updatedAt: new Date().toISOString().slice(0, 10),
        options: item.options,
        correctOption: item.correctOption,
        trueAnswer: item.trueAnswer,
        modelAnswer: item.modelAnswer,
      })
      if (result.ok) saved += 1
      else toast.error(result.error)
    }
    if (saved) {
      toast.success(`Saved ${saved} draft item${saved === 1 ? "" : "s"} to Content.`)
      setDraft(null)
    }
  }

  return (
    <div className={embedded ? "flex flex-col gap-4" : "flex max-w-2xl flex-col gap-4 rounded-xl border p-4"}>
      {embedded ? null : (
        <div>
          <h2 className="text-sm font-medium">Expand with Gemini</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Generates draft lessons and questions for {subtopic?.name ?? "the selected subtopic"}. Always
            review in Content before approval.
          </p>
        </div>
      )}
      <FieldGroup>
        <Field>
          <FieldLabel htmlFor="gemini-focus">What should it emphasise? (optional)</FieldLabel>
          <Textarea
            id="gemini-focus"
            className="min-h-20 text-sm"
            value={focus}
            onChange={(event) => setFocus(event.target.value)}
            placeholder="E.g. tie to our Year 7 trip, more examples for beginners…"
            disabled={!subtopic || loading}
          />
        </Field>
        <LessonCustomisationPicker
          preferences={learningPreferences}
          adaptations={lessonAdaptations}
          onPreferencesChange={setLearningPreferences}
          onAdaptationsChange={setLessonAdaptations}
          disabled={!subtopic || loading}
        />
        <div className="flex flex-wrap items-end gap-4">
          <Field>
            <FieldLabel htmlFor="gemini-count">Questions</FieldLabel>
            <Input
              id="gemini-count"
              type="number"
              min={1}
              max={8}
              className="h-11 w-24"
              value={questionCount}
              onChange={(event) => setQuestionCount(Number(event.target.value) || 4)}
              disabled={loading}
            />
          </Field>
          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={includeLesson}
              onChange={(event) => setIncludeLesson(event.target.checked)}
              disabled={loading}
            />
            Include lesson
          </label>
        </div>
        <Button
          type="button"
          className="h-11 w-fit"
          disabled={!subtopic || loading}
          onClick={() => void generate()}
        >
          {loading ? "Generating…" : "Generate draft"}
        </Button>
      </FieldGroup>
      {draft ? (
        <div className="flex flex-col gap-4 border-t border-border pt-4">
          <p className="text-xs text-muted-foreground">{draft.reviewNote}</p>
          {draft.lesson ? (
            <section className="flex flex-col gap-2">
              <p className="text-sm font-medium">{draft.lesson.title}</p>
              <LessonBlocks blocks={draft.lesson.blocks} />
            </section>
          ) : null}
          <ul className="list-inside list-disc text-sm text-muted-foreground">
            {draft.questions.map((item, index) => (
              <li key={index}>{item.text}</li>
            ))}
          </ul>
          <Button type="button" className="h-11 w-fit" onClick={saveDraft}>
            Save drafts to Content
          </Button>
        </div>
      ) : null}
    </div>
  )
}