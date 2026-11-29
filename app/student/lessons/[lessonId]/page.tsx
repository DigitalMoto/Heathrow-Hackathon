"use client"

import { useParams } from "next/navigation"

import { QuranPortion, Surface } from "@/components/student/bits"
import { LESSON_PREFERENCES } from "@/lib/learning/lesson-customisation"
import { personaliseLessonBlocks } from "@/lib/learning/personalise-lesson"
import { useStudent } from "@/lib/student/store"

export default function LessonPage() {
  const params = useParams<{ lessonId: string }>()
  const student = useStudent()
  const lesson = student.data.lessons.find((item) => item.id === params.lessonId)
  const person = student.data.students.find((item) => item.id === student.session?.studentId)
  if (!lesson || lesson.review.status !== "Approved") return <p>This lesson is not ready yet.</p>
  const subtopicId = lesson.subtopicIds[0]
  const subtopic = subtopicId ? student.data.subtopics.find((item) => item.id === subtopicId) : undefined
  const mergedPrefs = [
    ...new Set([...(subtopic?.lessonPreferences ?? []), ...(person?.learningPreferences ?? [])]),
  ]
  const mergedNeeds = [
    ...new Set([...(subtopic?.lessonAdaptations ?? []), ...(person?.learningNeeds ?? [])]),
  ]
  const blocks = personaliseLessonBlocks(lesson.blocks, mergedPrefs, mergedNeeds)
  return (
    <Surface className="flex max-w-lg flex-col gap-4 p-4">
      <h2 className="font-heading text-[1.75rem] leading-none">{lesson.title}</h2>
      {blocks.map((block, index) => {
        if (block.type === "text") {
          const pedagogy = block.pedagogy
            ? LESSON_PREFERENCES.find((item) => item.id === block.pedagogy)?.label
            : null
          return (
            <p key={index} className="flex flex-col gap-1">
              {pedagogy ? <span className="text-xs text-muted-foreground">{pedagogy}</span> : null}
              <span>{block.text}</span>
            </p>
          )
        }
        if (block.type === "arabic") {
          return (
            <p key={index} className="flex flex-col gap-1">
              <span className="text-xl" dir="rtl" style={{ fontFamily: "var(--font-arabic)" }}>{block.arabic}</span>
              <span className="text-sm text-muted-foreground">{block.transliteration}</span>
              <span>{block.meaning}</span>
            </p>
          )
        }
        if (block.type === "quran") {
          return <QuranPortion key={index} surah={block.surah} from={block.from} to={block.to} />
        }
        return (
          <a key={index} href={block.href} className="underline">{block.label}</a>
        )
      })}
    </Surface>
  )
}
