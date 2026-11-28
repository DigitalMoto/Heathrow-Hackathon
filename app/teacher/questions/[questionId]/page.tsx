"use client"

import { useParams, useRouter } from "next/navigation"
import { useState } from "react"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Textarea } from "@/components/ui/textarea"
import { useTeacher } from "@/lib/teacher/store"
import type { Question, QuestionType } from "@/lib/teacher/types"

const types: QuestionType[] = ["Multiple choice", "True or false", "Short answer", "Matching", "Ordering", "Fill the gap", "Recitation", "Teacher check"]

export default function QuestionEditorPage() {
  const params = useParams<{ questionId: string }>()
  const router = useRouter()
  const teacher = useTeacher()
  const existing = teacher.data.questions.find((item) => item.id === params.questionId)
  const [draft, setDraft] = useState<Question>(
    existing ?? {
      id: "new",
      schoolId: teacher.staff?.schoolId ?? "",
      type: "Multiple choice",
      text: "",
      subtopicIds: [],
      difficulty: "Easy",
      marks: 1,
      tradition: "",
      review: { status: "Draft", authorId: teacher.staff?.id ?? "" },
      used: false,
      updatedAt: "",
      options: ["", ""],
      correctOption: 0,
    },
  )
  const [error, setError] = useState<string | null>(null)
  const [surah, setSurah] = useState(draft.quran?.surah ?? 112)
  const [from, setFrom] = useState(draft.quran?.from ?? 1)
  const [to, setTo] = useState(draft.quran?.to ?? 4)
  const subtopics = teacher.data.subtopics.filter((item) => !item.archived)
  const locked = draft.used

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_360px]">
      <form
        className="flex flex-col gap-4"
        onSubmit={(event) => {
          event.preventDefault()
          const result = teacher.saveQuestion({
            ...draft,
            quran: draft.type === "Recitation" || draft.type === "Fill the gap" ? { surah, from, to } : draft.quran,
            portion: draft.type === "Recitation" ? `Surah ${surah}, ayah ${from} to ${to}` : draft.portion,
          })
          if (!result.ok) {
            setError(result.error)
            return
          }
          toast.success(result.message)
          router.push("/teacher/questions")
        }}
      >
        <h1 className="text-xl font-medium">Question</h1>
        <FieldGroup>
          <Field>
            <FieldLabel>Type</FieldLabel>
            <Select items={types.map((item) => ({ label: item, value: item }))} value={draft.type} onValueChange={(value) => value && setDraft({ ...draft, type: value as QuestionType })}>
              <SelectTrigger className="h-11 w-full" disabled={locked}><SelectValue /></SelectTrigger>
              <SelectContent><SelectGroup>{types.map((item) => <SelectItem key={item} value={item}>{item}</SelectItem>)}</SelectGroup></SelectContent>
            </Select>
          </Field>
          <Field data-invalid={error ? true : undefined}>
            <FieldLabel htmlFor="text">Question text</FieldLabel>
            <Textarea id="text" value={draft.text} disabled={locked} aria-invalid={error ? true : undefined} onChange={(event) => setDraft({ ...draft, text: event.target.value })} />
            <FieldDescription>For Quran text, use Add Quran reference.</FieldDescription>
            {error ? <FieldError>{error}</FieldError> : null}
          </Field>
          {draft.type === "Multiple choice" ? (
            <Field>
              <FieldLabel>Options</FieldLabel>
              {(draft.options ?? ["", ""]).map((option, index) => (
                <Input key={index} className="h-11" disabled={locked} value={option} onChange={(event) => {
                  const options = [...(draft.options ?? [])]
                  options[index] = event.target.value
                  setDraft({ ...draft, options })
                }} />
              ))}
            </Field>
          ) : null}
          {draft.type === "Matching" ? (
            <Field>
              <FieldLabel htmlFor="pairs">Pairs, one per line as left = right</FieldLabel>
              <Textarea id="pairs" disabled={locked} value={(draft.pairs ?? []).map((pair) => `${pair.left} = ${pair.right}`).join("\n")} onChange={(event) => setDraft({ ...draft, pairs: event.target.value.split("\n").filter(Boolean).slice(0, 6).map((line) => {
                const [left, right] = line.split("=")
                return { left: (left ?? "").trim(), right: (right ?? "").trim() }
              }) })} />
            </Field>
          ) : null}
          {draft.type === "Ordering" ? (
            <Field>
              <FieldLabel htmlFor="order">Items in the right order, one per line</FieldLabel>
              <Textarea id="order" disabled={locked} value={(draft.orderItems ?? []).join("\n")} onChange={(event) => setDraft({ ...draft, orderItems: event.target.value.split("\n").filter(Boolean).slice(0, 8) })} />
            </Field>
          ) : null}
          {draft.type === "Short answer" ? (
            <Field>
              <FieldLabel htmlFor="model">Model answer</FieldLabel>
              <Textarea id="model" disabled={locked} value={draft.modelAnswer ?? ""} onChange={(event) => setDraft({ ...draft, modelAnswer: event.target.value })} />
            </Field>
          ) : null}
          {draft.type === "True or false" ? (
            <Field>
              <FieldLabel>Answer</FieldLabel>
              <Button type="button" variant="outline" className="h-11" disabled={locked} onClick={() => setDraft({ ...draft, trueAnswer: !draft.trueAnswer })}>{draft.trueAnswer ? "True" : "False"}</Button>
            </Field>
          ) : null}
          {(draft.type === "Recitation" || draft.type === "Fill the gap") ? (
            <Field>
              <FieldLabel>Quran reference</FieldLabel>
              <div className="flex gap-2">
                <Input className="h-11" type="number" min={1} max={114} value={surah} onChange={(event) => setSurah(Number(event.target.value))} />
                <Input className="h-11" type="number" value={from} onChange={(event) => setFrom(Number(event.target.value))} />
                <Input className="h-11" type="number" value={to} onChange={(event) => setTo(Number(event.target.value))} />
              </div>
              <FieldDescription>Text loads from the Tanzil file. Surah {surah}, ayah {from} to {to}.</FieldDescription>
            </Field>
          ) : null}
          {draft.type === "Teacher check" ? (
            <Field>
              <FieldLabel htmlFor="steps">Steps, one per line</FieldLabel>
              <Textarea id="steps" disabled={locked} value={(draft.steps ?? []).join("\n")} onChange={(event) => setDraft({ ...draft, steps: event.target.value.split("\n").slice(0, 12) })} />
            </Field>
          ) : null}
          <Field>
            <FieldLabel>Tags</FieldLabel>
            <div className="flex flex-wrap gap-2">
              {subtopics.map((item) => {
                const on = draft.subtopicIds.includes(item.id)
                return (
                  <Button key={item.id} type="button" variant={on ? "default" : "outline"} className="h-11" disabled={locked} onClick={() => setDraft({ ...draft, subtopicIds: on ? draft.subtopicIds.filter((id) => id !== item.id) : [...draft.subtopicIds, item.id].slice(0, 3) })}>
                    {item.name}
                  </Button>
                )
              })}
            </div>
          </Field>
        </FieldGroup>
        <div className="flex flex-wrap gap-2">
          <Button type="submit" className="h-11" disabled={locked}>Save</Button>
          {locked ? <Button type="button" variant="outline" className="h-11" onClick={() => {
            const result = teacher.copyQuestion(draft.id)
            if (result.ok && result.message) router.push(`/teacher/questions/${result.message}`)
          }}>Make a copy</Button> : (
            <Button type="button" variant="outline" className="h-11" onClick={() => {
              const result = draft.used ? teacher.archiveQuestion(draft.id) : teacher.deleteQuestion(draft.id)
              if (!result.ok) toast.error(result.error)
              else router.push("/teacher/questions")
            }}>{draft.used ? "Archive" : "Delete"}</Button>
          )}
          <Button type="button" variant="outline" className="h-11" onClick={() => {
            const result = teacher.markReviewed("question", draft.id)
            if (!result.ok) toast.error(result.error)
            else toast.success("Marked as reviewed")
          }}>Mark as reviewed</Button>
          {teacher.staff?.role === "SchoolAdmin" ? (
            <Button type="button" variant="outline" className="h-11" onClick={() => {
              const result = teacher.approveContent("question", draft.id)
              if (!result.ok) toast.error(result.error)
              else toast.success("Approved")
            }}>Approve</Button>
          ) : null}
        </div>
      </form>
      <Card className="w-[360px] max-w-full">
        <CardHeader><CardTitle>Preview</CardTitle></CardHeader>
        <CardContent className="text-sm">
          <p>{draft.text || "Question text"}</p>
          {draft.type === "Recitation" ? <p className="font-quran">Surah {surah}:{from}–{to}</p> : null}
        </CardContent>
      </Card>
    </div>
  )
}
