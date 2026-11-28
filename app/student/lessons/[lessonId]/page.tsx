"use client"

import { useParams } from "next/navigation"

import { Surface } from "@/components/student/bits"
import { useStudent } from "@/lib/student/store"

export default function LessonPage() {
  const params = useParams<{ lessonId: string }>()
  const student = useStudent()
  const lesson = student.data.lessons.find((item) => item.id === params.lessonId)
  if (!lesson || lesson.review.status !== "Approved") return <p>This lesson is not ready yet.</p>
  return (
    <Surface className="flex max-w-lg flex-col gap-4 p-4">
      <h2 className="font-heading text-[1.75rem] leading-none">{lesson.title}</h2>
      {lesson.blocks.map((block, index) => {
        if (block.type === "text") return <p key={index}>{block.text}</p>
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
          return (
            <p key={index}>
              Surah {block.surah}, ayah {block.from} to {block.to}. Text is served from Tanzil when the school is connected.
            </p>
          )
        }
        return (
          <a key={index} href={block.href} className="underline">{block.label}</a>
        )
      })}
    </Surface>
  )
}
