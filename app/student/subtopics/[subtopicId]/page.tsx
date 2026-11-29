"use client"

import { useParams, useRouter } from "next/navigation"

import { CardAction, CardFact, CardTitle, Stack, Stars, StudyCard, Surface } from "@/components/student/bits"
import { starCount, studentWord } from "@/lib/student/engine"
import { bandOfMean } from "@/lib/teacher/format"
import { studentProgress } from "@/lib/teacher/read"
import { useStudent } from "@/lib/student/store"

export default function SubtopicPage() {
  const params = useParams<{ subtopicId: string }>()
  const student = useStudent()
  const router = useRouter()
  const person = student.data.students.find((item) => item.id === student.session?.studentId)
  if (!person) return null
  const subtopic = student.data.subtopics.find((item) => item.id === params.subtopicId)
  if (!subtopic) return <p>This part is not on your curriculum.</p>
  const row = studentProgress(student.data, person.id, subtopic.id)
  const band = !row || row.evidenceCount === 0 ? "Not started" : bandOfMean(row.mastery)
  const lessons = student.data.lessons.filter((item) => item.subtopicIds.includes(subtopic.id) && item.review.status === "Approved" && !item.archived)
  return (
    <div className="flex max-w-lg flex-col gap-4">
      <Surface className="flex flex-col gap-8 p-5">
        <div className="flex flex-col gap-6">
          <CardTitle title={subtopic.name} trailing={<Stars count={starCount(band)} />} />
          <CardFact label="Mastery" status={studentWord(band)} />
          {subtopic.notes ? <p className="text-sm text-muted-foreground">{subtopic.notes}</p> : null}
        </div>
        {subtopic.teacherLed ? (
          <CardAction onClick={() => router.push(`/student/do/record-${subtopic.id}`)}>Record</CardAction>
        ) : (
          <CardAction
            onClick={() => {
              void student.beginPractice(subtopic.id).then((id) => router.push(`/student/do/${id}`))
            }}
          >
            Practise
          </CardAction>
        )}
      </Surface>
      {lessons.length ? (
        <Stack>
          {lessons.map((lesson) => (
            <StudyCard key={lesson.id} href={`/student/lessons/${lesson.id}`} title={lesson.title} label="Lesson" value="Read" />
          ))}
        </Stack>
      ) : null}
    </div>
  )
}
