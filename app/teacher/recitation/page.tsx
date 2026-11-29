"use client"

import { useState } from "react"
import { toast } from "sonner"

import { Pill } from "@/components/meta"
import { RecordingPlayer } from "@/components/teacher/recording-player"
import { Button } from "@/components/ui/button"
import { Field, FieldLabel } from "@/components/ui/field"
import { Textarea } from "@/components/ui/textarea"
import { formatDay, ratingWord } from "@/lib/teacher/format"
import { activeStudents } from "@/lib/teacher/read"
import { useTeacher } from "@/lib/teacher/store"
import type { RecitationMark } from "@/lib/teacher/types"

const ratings = [5, 4, 3, 2, 1] as const

function ratingName(rating: 1 | 2 | 3 | 4 | 5) {
  if (rating === 5) return "Excellent"
  if (rating === 4) return "Very good"
  if (rating === 3) return "Good"
  if (rating === 2) return "Needs practice"
  return "Repeat"
}

function portionLines(portion: string) {
  const match = portion.match(/surah\s+(\d+).*ayah\s+(.+)/i)
  if (!match) return { surah: null as string | null, ayah: portion }
  return { surah: `Surah ${match[1]}`, ayah: `Ayah ${match[2]}` }
}

export default function RecitationPage() {
  const teacher = useTeacher()
  const classId = teacher.selectedClassId && teacher.canSeeClass(teacher.selectedClassId) ? teacher.selectedClassId : teacher.myClasses[0]?.id
  const students = classId ? activeStudents(teacher.data, classId) : []
  const [studentId, setStudentId] = useState<string | null>(null)
  const [details, setDetails] = useState(false)
  const [note, setNote] = useState("")
  const student = students.find((item) => item.id === studentId)
  const last = teacher.data.recitation.find((item) => item.studentId === studentId)
  const recording = teacher.data.recordings.find((item) => item.studentId === studentId)
  const portion = last?.portion ?? "Surah 112, ayah 1 to 4"

  return (
    <div className="flex flex-col gap-6">
      <h1 className="font-heading text-[1.75rem] leading-none">Recitation</h1>
      {students.length === 0 ? (
        <div className="flex max-w-lg flex-col gap-2 rounded-xl bg-card p-6 elevation">
          <h2 className="font-heading text-2xl leading-none">No one to hear yet</h2>
        </div>
      ) : !student ? (
        <div className="grid gap-3 lg:grid-cols-2">
          {students.map((item) => {
            const mark = teacher.data.recitation.find((entry) => entry.studentId === item.id)
            const lines = mark ? portionLines(mark.portion) : null
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setStudentId(item.id)}
                className="pressable flex w-full items-stretch overflow-hidden rounded-xl bg-primary-foreground text-left elevation"
              >
                <div className="flex w-20 shrink-0 flex-col items-center justify-center gap-0.5 border-r border-border bg-background px-2 py-2.5">
                  {mark ? (
                    <>
                      <span className="font-heading text-3xl leading-none">{mark.rating}</span>
                      <span className="text-center text-[10px] uppercase text-accent">{ratingName(mark.rating)}</span>
                    </>
                  ) : (
                    <span className="text-center text-[10px] uppercase text-muted-foreground">No mark</span>
                  )}
                </div>
                <div className="flex min-w-0 flex-1 flex-col justify-center gap-1 px-4 py-2.5">
                  <p className="font-heading text-xl leading-none">{item.displayName}</p>
                  {lines ? (
                    <div>
                      {lines.surah ? <p className="text-[10px] uppercase text-muted-foreground">{lines.surah}</p> : null}
                      <p className="font-sans text-sm">{lines.ayah}</p>
                    </div>
                  ) : (
                    <p className="font-sans text-sm text-secondary-foreground">No portion yet</p>
                  )}
                  {teacher.data.recordings.some((entry) => entry.studentId === item.id && !entry.returned && !entry.deleted) ? (
                    <p className="font-sans text-sm text-accent">Recording waiting</p>
                  ) : null}
                </div>
              </button>
            )
          })}
        </div>
      ) : (
        <div className="flex max-w-lg flex-col gap-6">
          <div>
            <h2 className="font-heading text-[1.75rem] leading-none">{student.displayName}</h2>
            <Pill className="mt-2">New lesson (sabaq)</Pill>
          </div>
          <div className="rounded-xl bg-card p-5 elevation">
            <p className="mt-1 font-heading text-2xl leading-none">{portion}</p>
            {recording && !recording.deleted ? (
              <p className="mt-2 font-sans text-sm text-secondary-foreground">Handed in {formatDay(recording.handedInAt)}</p>
            ) : null}
            {recording?.deleted ? (
              <p className="mt-3 font-sans text-sm text-secondary-foreground">Recording deleted after 60 days.</p>
            ) : (
              <RecordingPlayer />
            )}
          </div>
          <div className="flex flex-col gap-2">
            {ratings.map((rating) => (
              <Button key={rating} className="h-12 justify-start px-4" onClick={() => save(rating)}>{ratingWord(rating)}</Button>
            ))}
          </div>
          <Button variant="outline" className="h-12 w-fit" onClick={() => setDetails((value) => !value)}>Add details</Button>
          {details ? (
            <Field>
              <FieldLabel htmlFor="note">Note</FieldLabel>
              <Textarea id="note" maxLength={300} value={note} onChange={(event) => setNote(event.target.value)} />
            </Field>
          ) : null}
          <Button variant="ghost" className="h-12 w-fit" onClick={() => setStudentId(null)}>Back to class</Button>
        </div>
      )}
    </div>
  )

  function save(rating: RecitationMark["rating"]) {
    if (!student || !classId) return
    const result = teacher.saveRecitation({
      studentId: student.id,
      classId,
      subtopicIds: last?.subtopicIds ?? ["sub-ikhlas"],
      portion,
      part: "New lesson (sabaq)",
      rating,
      mistakes: { jali: 0, khafi: 0, stumble: 0, prompt: 0, forgotten: 0 },
      rubric: { accuracy: 3, articulation: 3, rules: 3, fluency: 3 },
      note,
      memorised: false,
      source: "Class",
    })
    if (result.ok) {
      toast.success(result.message, {
        action: { label: "Change", onClick: () => setStudentId(student.id) },
      })
      setStudentId(null)
    }
  }
}
