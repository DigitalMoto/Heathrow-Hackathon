"use client"

import { useParams } from "next/navigation"
import { useState } from "react"
import { toast } from "sonner"

import { Pill } from "@/components/meta"
import { ErrorState, EmptyState } from "@/components/teacher/states"
import { Button } from "@/components/ui/button"
import { Field, FieldLabel } from "@/components/ui/field"
import { Textarea } from "@/components/ui/textarea"
import { useTeacher } from "@/lib/teacher/store"
import type { Submission } from "@/lib/teacher/types"

export default function MarkingScreenPage() {
  const params = useParams<{ assignmentId: string }>()
  const teacher = useTeacher()
  const work = teacher.data.assignments.find((item) => item.id === params.assignmentId)
  const submissions = teacher.data.submissions.filter((item) => item.assignmentId === params.assignmentId && item.status !== "Not started")
  const [currentId, setCurrentId] = useState(submissions[0]?.id)
  const current = submissions.find((item) => item.id === currentId) ?? submissions[0]

  if (!work || !teacher.canSeeClass(work.classId)) return <ErrorState message="You can only see your own classes." />
  if (!current) return <EmptyState title="Nothing to mark." />

  function save(next: Submission, returned: boolean) {
    const result = teacher.saveSubmission(next, returned)
    if (result.ok) toast.success(result.message)
  }

  return (
    <div className="grid gap-4 lg:grid-cols-[200px_1fr]">
      <div className="flex flex-col gap-2">
        {submissions.map((item) => {
          const student = teacher.data.students.find((entry) => entry.id === item.studentId)
          return (
            <Button key={item.id} variant={item.id === current.id ? "default" : "outline"} className="h-11 justify-start" onClick={() => setCurrentId(item.id)}>
              {student?.displayName} · {item.status}
            </Button>
          )
        })}
      </div>
      <div className="flex flex-col gap-4">
        <h1 className="font-heading text-[1.75rem] leading-none">{teacher.data.assessments.find((item) => item.id === work.assessmentId)?.title}</h1>
        {current.items.map((item, index) => (
          <div key={item.questionId ?? index} className="flex flex-col gap-3 rounded-xl border p-3">
            <div>
              <p className="font-medium">{item.prompt}</p>
              <div className="mt-2 flex flex-wrap items-center gap-1">
                <span className="font-sans text-sm">{item.answer || "—"}</span>
                {item.auto ? <Pill tone="accent">{item.auto}</Pill> : null}
              </div>
              {item.modelAnswer ? <p className="text-sm text-muted-foreground">Model: {item.modelAnswer}</p> : null}
            </div>
            <div className="flex flex-wrap gap-2">
              <Button variant="outline" className="h-11" onClick={() => patch(index, item.max)}>Full marks</Button>
              <Button variant="outline" className="h-11" onClick={() => patch(index, item.max / 2)}>Half</Button>
              <Button variant="outline" className="h-11" onClick={() => patch(index, 0)}>Zero</Button>
            </div>
          </div>
        ))}
        <Field>
          <FieldLabel htmlFor="feedback">Feedback</FieldLabel>
          <Textarea id="feedback" maxLength={500} value={current.feedback} onChange={(event) => save({ ...current, feedback: event.target.value }, false)} />
        </Field>
        <div className="flex flex-wrap gap-2">
          <Button className="h-11" onClick={() => save(current, true)}>Return to student</Button>
          <Button variant="outline" className="h-11" onClick={() => save(current, false)}>Save for later</Button>
          <Button variant="ghost" className="h-11" onClick={() => {
            const index = submissions.findIndex((item) => item.id === current.id)
            const next = submissions[index + 1]
            if (next) setCurrentId(next.id)
          }}>Next student</Button>
        </div>
      </div>
    </div>
  )

  function patch(index: number, marks: number) {
    const items = current.items.map((item, itemIndex) => (itemIndex === index ? { ...item, marks } : item))
    save({ ...current, items }, false)
  }
}
