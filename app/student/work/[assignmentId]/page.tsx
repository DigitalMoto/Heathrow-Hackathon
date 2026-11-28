"use client"

import { useParams, useRouter } from "next/navigation"
import { useEffect, useMemo, useState } from "react"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Field, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { handInSubmission, startSubmission } from "@/lib/student/client"

export default function StudentWorkPlayerPage() {
  const params = useParams<{ assignmentId: string }>()
  const router = useRouter()
  const assignmentId = params.assignmentId
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [submissionId, setSubmissionId] = useState<string | null>(null)
  const [items, setItems] = useState<{ questionId?: string; prompt: string; max: number }[]>([])
  const [meta, setMeta] = useState<
    Record<string, { type: string; options?: string[]; orderItems?: string[] }>
  >({})
  const [answers, setAnswers] = useState<Record<string, string>>({})
  type HandInView = {
    status: string
    objectiveScore?: { total: number; max: number }
    waitingForTeacher?: boolean
    xpAwarded?: number
    xpMessages?: string[]
    items?: { prompt: string; auto?: string; marks?: number; max: number }[]
  }
  const [result, setResult] = useState<HandInView | null>(null)

  useEffect(() => {
    setLoading(true)
    void startSubmission(assignmentId)
      .then((payload) => {
        if (payload.status !== "Not started") {
          setResult({ status: payload.status })
          setLoading(false)
          return
        }
        setSubmissionId(payload.submissionId)
        setItems(payload.items)
        const nextMeta: typeof meta = {}
        payload.questions.forEach((question) => {
          nextMeta[question.id] = {
            type: question.type,
            options: question.options,
            orderItems: question.orderItems,
          }
        })
        setMeta(nextMeta)
      })
      .catch((err: Error) => setError(err.message))
      .finally(() => setLoading(false))
  }, [assignmentId])

  const orderedQuestions = useMemo(
    () => items.filter((item) => item.questionId),
    [items],
  )

  if (loading) {
    return (
      <main className="mx-auto max-w-lg px-4 py-8 text-sm">Loading work…</main>
    )
  }

  if (error) {
    return (
      <main className="mx-auto max-w-lg px-4 py-8">
        <p className="text-destructive text-sm">{error}</p>
        <Button variant="outline" className="mt-4 h-11" onClick={() => router.push("/student/work")}>
          Back
        </Button>
      </main>
    )
  }

  if (result) {
    return (
      <main className="mx-auto flex max-w-lg flex-col gap-4 px-4 py-8">
        <Card>
          <CardHeader>
            <CardTitle>{result.status === "Returned" ? "Your result" : "Handed in"}</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-3 text-sm">
            {result.objectiveScore ? (
              <p>
                Score so far: {result.objectiveScore.total}/{result.objectiveScore.max}
              </p>
            ) : null}
            {result.waitingForTeacher ? (
              <p>Your teacher will mark the rest and return your result.</p>
            ) : null}
            {result.xpAwarded != null && result.xpAwarded > 0 ? (
              <p className="font-medium tabular-nums">+{result.xpAwarded} XP</p>
            ) : null}
            {result.xpMessages?.map((line) => (
              <p key={line} className="text-muted-foreground">
                {line}
              </p>
            ))}
            {result.items?.map((item, index) => (
              <div key={index} className="border p-3">
                <p>{item.prompt}</p>
                {item.auto ? (
                  <p>
                    {item.auto} · {item.marks ?? "—"}/{item.max}
                  </p>
                ) : null}
              </div>
            ))}
            <Button className="h-11" onClick={() => router.push("/student/work")}>
              Back to my work
            </Button>
          </CardContent>
        </Card>
      </main>
    )
  }

  return (
    <main className="mx-auto flex max-w-lg flex-col gap-4 px-4 py-8">
      <Card>
        <CardHeader>
          <CardTitle>Answer every question</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col gap-5">
          {orderedQuestions.map((item) => {
            const questionId = item.questionId!
            const spec = meta[questionId]
            const value = answers[questionId] ?? ""

            if (spec?.type === "Multiple choice" && spec.options) {
              return (
                <Field key={questionId}>
                  <FieldLabel>{item.prompt}</FieldLabel>
                  <div className="flex flex-col gap-2">
                    {spec.options.map((option, index) => (
                      <Button
                        key={option}
                        type="button"
                        variant={value === String(index) ? "default" : "outline"}
                        className="h-11 justify-start"
                        onClick={() =>
                          setAnswers((current) => ({
                            ...current,
                            [questionId]: String(index),
                          }))
                        }
                      >
                        {option}
                      </Button>
                    ))}
                  </div>
                </Field>
              )
            }

            if (spec?.type === "True or false") {
              return (
                <Field key={questionId}>
                  <FieldLabel>{item.prompt}</FieldLabel>
                  <div className="flex gap-2">
                    {["true", "false"].map((choice) => (
                      <Button
                        key={choice}
                        type="button"
                        variant={value === choice ? "default" : "outline"}
                        className="h-11"
                        onClick={() =>
                          setAnswers((current) => ({ ...current, [questionId]: choice }))
                        }
                      >
                        {choice === "true" ? "True" : "False"}
                      </Button>
                    ))}
                  </div>
                </Field>
              )
            }

            return (
              <Field key={questionId}>
                <FieldLabel>{item.prompt}</FieldLabel>
                <Input
                  className="h-11"
                  value={value}
                  onChange={(event) =>
                    setAnswers((current) => ({
                      ...current,
                      [questionId]: event.target.value,
                    }))
                  }
                />
              </Field>
            )
          })}
          <Button
            className="h-11"
            disabled={submitting || !submissionId}
            onClick={() => {
              if (!submissionId) return
              setSubmitting(true)
              const payload = orderedQuestions.map((item) => ({
                questionId: item.questionId!,
                value: answers[item.questionId!] ?? "",
              }))
              void handInSubmission(submissionId, payload)
                .then((json) => {
                  setResult(json as HandInView)
                  toast.success("Handed in")
                })
                .catch((err: Error) => toast.error(err.message))
                .finally(() => setSubmitting(false))
            }}
          >
            {submitting ? "Handing in…" : "Hand in"}
          </Button>
        </CardContent>
      </Card>
    </main>
  )
}