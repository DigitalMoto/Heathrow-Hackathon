"use client"

import { useParams } from "next/navigation"
import { useState } from "react"

import { Meta } from "@/components/meta"
import { ErrorState } from "@/components/teacher/states"
import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import { activeStudents, subjectTree } from "@/lib/teacher/read"
import { useTeacher } from "@/lib/teacher/store"

export default function ReportsPage() {
  const params = useParams<{ classId: string }>()
  const teacher = useTeacher()
  const room = teacher.data.classes.find((item) => item.id === params.classId)
  const [comments, setComments] = useState<Record<string, string>>({})
  if (!room || !teacher.canSeeClass(room.id)) return <ErrorState message="You can only see your own classes." />
  const school = teacher.data.schools.find((item) => item.id === room.schoolId)
  const term = teacher.data.terms.find((item) => item.schoolId === room.schoolId)
  const students = activeStudents(teacher.data, room.id)
  const tree = subjectTree(teacher.data, room.schoolId)

  return (
    <div className="flex flex-col gap-6 print:gap-0">
      <div className="flex items-center justify-between print:hidden">
        <h1 className="font-heading text-[1.75rem] leading-none">Print reports</h1>
        <Button className="h-11" onClick={() => window.print()}>Print</Button>
      </div>
      {students.map((student) => {
        const hifz = teacher.data.recitation.filter((item) => item.studentId === student.id && item.memorised)
        return (
          <article key={student.id} className="flex min-h-[100vh] flex-col gap-3 rounded-xl border p-6 print:break-after-page print:border-0">
            <h2 className="text-lg font-medium">{school?.name}</h2>
            <Meta parts={[term?.name, student.displayName, room.name]} />
            {tree.map((subject) => (
              <p key={subject.id} className="text-sm">{subject.name}</p>
            ))}
            <p className="text-sm">Present at 22 of 24 classes</p>
            {hifz.length ? <p className="text-sm">Hifz this term: {hifz.length} new lesson portions passed</p> : null}
            <label className="flex flex-col gap-2 text-sm print:hidden">
              Teacher&apos;s comment
              <Textarea
                maxLength={600}
                value={comments[student.id] ?? teacher.data.comments.find((item) => item.studentId === student.id && item.termId === term?.id)?.comment ?? ""}
                onChange={(event) => setComments({ ...comments, [student.id]: event.target.value })}
                onBlur={() => term && teacher.saveComment(student.id, term.id, comments[student.id] ?? "")}
              />
            </label>
          </article>
        )
      })}
    </div>
  )
}
