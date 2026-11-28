"use client"

import { useState } from "react"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import { Field, FieldLabel } from "@/components/ui/field"
import { Textarea } from "@/components/ui/textarea"
import { ratingWord } from "@/lib/teacher/format"
import { activeStudents } from "@/lib/teacher/read"
import { useTeacher } from "@/lib/teacher/store"
import type { RecitationMark } from "@/lib/teacher/types"

const ratings = [5, 4, 3, 2, 1] as const

export default function RecitationPage() {
  const teacher = useTeacher()
  const classId = teacher.selectedClassId && teacher.canSeeClass(teacher.selectedClassId) ? teacher.selectedClassId : teacher.myClasses[0]?.id
  const students = classId ? activeStudents(teacher.data, classId) : []
  const [studentId, setStudentId] = useState<string | null>(null)
  const [details, setDetails] = useState(false)
  const [note, setNote] = useState("")
  const student = students.find((item) => item.id === studentId)
  const last = teacher.data.recitation.find((item) => item.studentId === studentId)

  return (
    <div className="flex flex-col gap-4">
      <h1 className="text-xl font-medium">Recitation</h1>
      {!student ? (
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
          {students.map((item) => {
            const mark = teacher.data.recitation.find((entry) => entry.studentId === item.id)
            return (
              <Button key={item.id} variant="outline" className="h-16" onClick={() => setStudentId(item.id)}>
                {item.displayName}
                <span className="text-xs text-muted-foreground">{mark ? mark.portion : "No mark yet"}</span>
              </Button>
            )
          })}
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          <p className="text-sm">{student.displayName}. Portion {last?.portion ?? "Surah 112, ayah 1 to 4"}. Part New lesson (sabaq).</p>
          <div className="flex flex-wrap gap-2">
            {ratings.map((rating) => (
              <Button key={rating} className="h-11" onClick={() => save(rating)}>{ratingWord(rating)}</Button>
            ))}
          </div>
          <Button variant="outline" className="h-11 w-fit" onClick={() => setDetails((value) => !value)}>Add details</Button>
          {details ? (
            <Field>
              <FieldLabel htmlFor="note">Note</FieldLabel>
              <Textarea id="note" maxLength={300} value={note} onChange={(event) => setNote(event.target.value)} />
            </Field>
          ) : null}
          <Button variant="ghost" className="h-11 w-fit" onClick={() => setStudentId(null)}>Back to class</Button>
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
      portion: last?.portion ?? "Surah 112, ayah 1 to 4",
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
