"use client"

import { useParams } from "next/navigation"

import { useTeacher } from "@/lib/teacher/store"

export default function ClassScreenPage() {
  const params = useParams<{ classId: string }>()
  const teacher = useTeacher()
  const room = teacher.data.classes.find((item) => item.id === params.classId)
  const board = teacher.data.boards.find((item) => item.classId === params.classId)
  return (
    <main className="flex min-h-svh flex-col gap-4 bg-background p-8">
      <h1 className="text-xl font-medium">{room?.name} class screen</h1>
      <p>{board?.line}</p>
    </main>
  )
}
