"use client"

import { Stack, StudyCard } from "@/components/student/bits"
import { starCount, studentWord } from "@/lib/student/engine"
import { bandOfMean } from "@/lib/teacher/format"
import { studentProgress, subjectTree } from "@/lib/teacher/read"
import { useStudent } from "@/lib/student/store"
import type { Band } from "@/lib/teacher/types"

export default function CurriculumPage() {
  const student = useStudent()
  const person = student.data.students.find((item) => item.id === student.session?.studentId)
  if (!person) return null
  const tree = subjectTree(student.data, person.schoolId)
  return (
    <Stack>
      {tree.map((subject) => {
        const subtopics = subject.topics.flatMap((topic) => topic.subtopics)
        const bands = subtopics.map((item) => {
          const row = studentProgress(student.data, person.id, item.id)
          if (row?.exempt) return null
          if (!row || row.evidenceCount === 0) return "Not started" as Band
          return bandOfMean(row.mastery)
        }).filter((item): item is Band => Boolean(item))
        const mastered = bands.filter((item) => item === "Mastered" || item === "Secure").length
        const top = bands.includes("Mastered") ? "Mastered" : bands.includes("Secure") ? "Secure" : bands.includes("Practising") ? "Practising" : bands.includes("Learning") ? "Learning" : "Not started"
        return (
          <StudyCard
            key={subject.id}
            href={`/student/curriculum/${subject.id}`}
            title={subject.name}
            label="Ready"
            value={`${mastered} of ${bands.length}`}
            status={studentWord(top)}
            stars={starCount(top)}
          />
        )
      })}
    </Stack>
  )
}
