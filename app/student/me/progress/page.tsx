"use client"

import { Stack, StudyCard } from "@/components/student/bits"
import { starCount, studentWord } from "@/lib/student/engine"
import { bandOfMean } from "@/lib/teacher/format"
import { studentProgress, subjectTree } from "@/lib/teacher/read"
import { useStudent } from "@/lib/student/store"
import type { Band } from "@/lib/teacher/types"

export default function ProgressPage() {
  const student = useStudent()
  const person = student.data.students.find((item) => item.id === student.session?.studentId)
  if (!person) return null
  const tree = subjectTree(student.data, person.schoolId)
  return (
    <div className="flex flex-col gap-6">
      {tree.map((subject) => (
        <section key={subject.id} className="flex flex-col gap-2">
          <h2 className="font-medium">{subject.name}</h2>
          <Stack>
          {subject.topics.flatMap((topic) => topic.subtopics).map((item) => {
            const row = studentProgress(student.data, person.id, item.id)
            const band: Band = !row || row.evidenceCount === 0 ? "Not started" : bandOfMean(row.mastery)
            return (
              <StudyCard
                key={item.id}
                href={`/student/subtopics/${item.id}`}
                title={item.name}
                label="Mastery"
                status={row?.exempt ? "Not in your plan" : studentWord(band)}
                stars={row?.exempt ? undefined : starCount(band)}
                dim={Boolean(row?.reviewDue)}
              />
            )
          })}
          </Stack>
        </section>
      ))}
    </div>
  )
}
