"use client"

import { useParams, useRouter } from "next/navigation"
import { useState } from "react"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import { Field, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Switch } from "@/components/ui/switch"
import { Textarea } from "@/components/ui/textarea"
import { useTeacher } from "@/lib/teacher/store"
import type { Assessment, AssessmentKind, ShowAnswers } from "@/lib/teacher/types"

const kinds: AssessmentKind[] = ["Homework", "Exam", "Practice", "Diagnostic"]

export default function AssessmentBuilderPage() {
  const params = useParams<{ assessmentId: string }>()
  const router = useRouter()
  const teacher = useTeacher()
  const existing = teacher.data.assessments.find((item) => item.id === params.assessmentId)
  const [draft, setDraft] = useState<Assessment>(
    existing ?? {
      id: "new",
      schoolId: teacher.staff?.schoolId ?? "",
      title: "",
      kind: "Homework",
      instructions: "",
      questionIds: [],
      marks: {},
      showAnswers: "After hand-in",
      shuffle: false,
      paper: false,
      used: false,
    },
  )
  const [error, setError] = useState<string | null>(null)
  const questions = teacher.data.questions.filter((item) => item.schoolId === teacher.staff?.schoolId && !item.archived && item.review.status === "Approved")

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_1fr]">
      <div className="flex flex-col gap-2">
        <h2 className="text-sm font-medium">Question bank</h2>
        {questions.map((question) => (
          <div key={question.id} className="flex items-center justify-between gap-2 border p-2 text-sm">
            <span>{question.text}</span>
            <Button variant="outline" className="h-11" disabled={draft.used} onClick={() => setDraft({ ...draft, questionIds: [...draft.questionIds, question.id], marks: { ...draft.marks, [question.id]: question.marks } })}>Add</Button>
          </div>
        ))}
      </div>
      <form
        className="flex flex-col gap-4"
        onSubmit={(event) => {
          event.preventDefault()
          const result = teacher.saveAssessment(draft)
          if (!result.ok) {
            setError(result.error)
            return
          }
          toast.success(result.message)
          router.push("/teacher/assessments")
        }}
      >
        <h1 className="text-xl font-medium">Assessment</h1>
        {draft.questionIds.length === 0 ? <p className="text-sm">Add questions from the bank on the left.</p> : null}
        <FieldGroup>
          <Field data-invalid={error ? true : undefined}>
            <FieldLabel htmlFor="title">Title</FieldLabel>
            <Input id="title" className="h-11" value={draft.title} onChange={(event) => setDraft({ ...draft, title: event.target.value })} />
            {error ? <FieldError>{error}</FieldError> : null}
          </Field>
          <Field>
            <FieldLabel>Kind</FieldLabel>
            <Select items={kinds.map((item) => ({ label: item, value: item }))} value={draft.kind} onValueChange={(value) => value && setDraft({ ...draft, kind: value as AssessmentKind, showAnswers: value === "Exam" ? "After return" : draft.showAnswers })}>
              <SelectTrigger className="h-11 w-full"><SelectValue /></SelectTrigger>
              <SelectContent><SelectGroup>{kinds.map((item) => <SelectItem key={item} value={item}>{item}</SelectItem>)}</SelectGroup></SelectContent>
            </Select>
          </Field>
          <Field>
            <FieldLabel htmlFor="instructions">Instructions</FieldLabel>
            <Textarea id="instructions" maxLength={300} value={draft.instructions} onChange={(event) => setDraft({ ...draft, instructions: event.target.value })} />
          </Field>
          {draft.kind === "Exam" ? (
            <Field>
              <FieldLabel htmlFor="limit">Time limit</FieldLabel>
              <Input id="limit" className="h-11" type="number" min={5} max={120} value={draft.timeLimit ?? ""} onChange={(event) => setDraft({ ...draft, timeLimit: Number(event.target.value) })} />
            </Field>
          ) : null}
          <label className="flex items-center gap-2 text-sm">
            <Switch checked={draft.shuffle} onCheckedChange={(shuffle) => setDraft({ ...draft, shuffle })} />
            Shuffle question order
          </label>
          <label className="flex items-center gap-2 text-sm">
            <Switch checked={draft.paper} onCheckedChange={(paper) => setDraft({ ...draft, paper })} />
            Done on paper
          </label>
        </FieldGroup>
        <div className="flex flex-col gap-2">
          {draft.questionIds.map((id) => {
            const question = teacher.data.questions.find((item) => item.id === id)
            return <p key={id} className="text-sm">{question?.text} · {draft.marks[id] ?? question?.marks} marks</p>
          })}
        </div>
        <p className="text-sm">Total marks {Object.values(draft.marks).reduce((sum, value) => sum + value, 0)}. Show answers {draft.showAnswers as ShowAnswers}.</p>
        <div className="flex gap-2">
          <Button type="submit" className="h-11" disabled={draft.used}>Save</Button>
          {draft.used ? <Button type="button" variant="outline" className="h-11" onClick={() => {
            const result = teacher.copyAssessment(draft.id)
            if (result.ok && result.message) router.push(`/teacher/assessments/${result.message}`)
          }}>Make a copy</Button> : null}
          <Button type="button" variant="outline" className="h-11" onClick={() => router.push("/teacher/work")}>Set work</Button>
        </div>
      </form>
    </div>
  )
}
