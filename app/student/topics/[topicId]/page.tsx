"use client"

import { useParams } from "next/navigation"

import { Stack, StudyCard } from "@/components/student/bits"
import { starCount, studentWord } from "@/lib/student/engine"
import { bandOfMean } from "@/lib/teacher/format"
import { studentProgress } from "@/lib/teacher/read"
import { useStudent } from "@/lib/student/store"

export default function TopicPage() {
  const params = useParams<{ topicId: string }>()
  const student = useStudent()
  const person = student.data.students.find((item) => item.id === student.session?.studentId)
  if (!person) return null
  const topic = student.data.topics.find((item) => item.id === params.topicId)
  const subtopics = student.data.subtopics.filter((item) => item.topicId === params.topicId && !item.archived).sort((a, b) => a.order - b.order)
  return (
    <div className="flex flex-col gap-3">
      <h2 className="text-xl font-medium">{topic?.name}</h2>
      <Stack>
      {subtopics.map((item) => {
        const row = studentProgress(student.data, person.id, item.id)
        const band = !row || row.evidenceCount === 0 ? "Not started" : bandOfMean(row.mastery)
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
    </div>
  )
}
