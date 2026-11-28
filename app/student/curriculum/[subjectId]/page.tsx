"use client"

import { useParams } from "next/navigation"

import { Stack, StudyCard } from "@/components/student/bits"
import { starCount, studentWord } from "@/lib/student/engine"
import { bandOfMean } from "@/lib/teacher/format"
import { studentProgress, subjectTree } from "@/lib/teacher/read"
import { useStudent } from "@/lib/student/store"
import type { Band } from "@/lib/teacher/types"

export default function SubjectPage() {
  const params = useParams<{ subjectId: string }>()
  const student = useStudent()
  const person = student.data.students.find((item) => item.id === student.session?.studentId)
  if (!person) return null
  const subject = subjectTree(student.data, person.schoolId).find((item) => item.id === params.subjectId)
  if (!subject) return <p>This subject is not on your curriculum.</p>
  return (
    <div className="flex flex-col gap-3">
      <h2 className="text-xl font-medium">{subject.name}</h2>
      <Stack>
      {subject.topics.map((topic) => {
        const bands = topic.subtopics.map((item) => {
          const row = studentProgress(student.data, person.id, item.id)
          if (!row || row.evidenceCount === 0) return "Not started" as Band
          return bandOfMean(row.mastery)
        })
        const top = bands.includes("Mastered") ? "Mastered" : bands.includes("Secure") ? "Secure" : bands.includes("Practising") ? "Practising" : bands.includes("Learning") ? "Learning" : "Not started"
        return (
          <StudyCard
            key={topic.id}
            href={`/student/topics/${topic.id}`}
            title={topic.name}
            label="Mastery"
            status={studentWord(top)}
            stars={starCount(top)}
          />
        )
      })}
      </Stack>
    </div>
  )
}
