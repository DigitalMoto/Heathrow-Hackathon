"use client"

import { useParams, useRouter } from "next/navigation"
import { useEffect, useState } from "react"

import { Pill } from "@/components/meta"

import { Mosaic } from "@/components/student/bits"
import { firstName, ranked } from "@/lib/student/engine"
import { useTeacher } from "@/lib/teacher/store"

export default function ClassScreenPage() {
  const params = useParams<{ classId: string }>()
  const router = useRouter()
  const teacher = useTeacher()
  const room = teacher.data.classes.find((item) => item.id === params.classId)
  const board = teacher.data.boards.find((item) => item.classId === params.classId)
  const mode = board?.mode ?? "Goal only"
  const slides = mode === "Full" ? ["podium", "mosaic", "improved", "goal"] : mode === "Kind" ? ["podium", "mosaic"] : ["mosaic", "goal"]
  const [index, setIndex] = useState(0)
  const [paused, setPaused] = useState(false)
  const [hidden, setHidden] = useState(false)
  const [bar, setBar] = useState(false)
  const [extra, setExtra] = useState<Record<string, number>>({})

  useEffect(() => {
    if (paused) return
    const timer = window.setInterval(() => setIndex((value) => value + 1), 12000)
    return () => window.clearInterval(timer)
  }, [paused])

  useEffect(() => {
    const timer = window.setInterval(() => {
      const people = teacher.data.students.filter((item) => item.classId === params.classId)
      const person = people[Math.floor(Date.now() / 15000) % Math.max(people.length, 1)]
      if (!person) return
      setExtra((current) => ({ ...current, [person.id]: (current[person.id] ?? 0) + 1 }))
    }, 15000)
    return () => window.clearInterval(timer)
  }, [params.classId, teacher.data.students])

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (event.key === "h" || event.key === "H") setHidden((value) => !value)
      if (event.key === " ") {
        event.preventDefault()
        setPaused((value) => !value)
      }
      if (event.key === "f" || event.key === "F") void document.documentElement.requestFullscreen?.()
      if (event.key === "Escape") router.push(`/teacher/classes/${params.classId}`)
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [params.classId, router])

  if (!room) return null
  const people = teacher.data.students.filter((item) => item.classId === room.id && !board?.hiddenStudentIds.includes(item.id))
  const rows = ranked(people.map((item) => ({
    studentId: item.id,
    name: hidden ? "Student" : firstName(item.displayName),
    xp: (board?.weeklyXp[item.id] ?? 0) + (extra[item.id] ?? 0),
    level: 1,
    tile: 0,
  })))
  const goal = (board?.goalPerStudent ?? 100) * Math.max(people.length, 1)
  const soFar = rows.reduce((sum, row) => sum + row.xp, 0)
  const lit = Math.min(36, Math.floor((soFar / Math.max(goal, 1)) * 36))
  const slide = slides[index % slides.length]

  return (
    <div
      className="fixed inset-0 z-50 flex flex-col bg-background p-8 text-[28px]"
      onMouseMove={() => setBar(true)}
    >
      <div className="flex flex-1 flex-col justify-center gap-6">
        <div className="flex flex-wrap items-center gap-2">
          <Pill>{room.name}</Pill>
          {paused ? <Pill tone="accent">Paused</Pill> : null}
        </div>
        {slide === "podium" ? (
          <ol className="flex flex-col gap-3">
            {rows.slice(0, 3).map((row) => (
              <li key={row.studentId} className="student-rise flex justify-between rounded-xl border border-transparent px-4 py-3 elevation">
                <span>{row.rank}. {row.name}</span>
                <span className="tabular-nums">{row.xp}</span>
              </li>
            ))}
          </ol>
        ) : null}
        {slide === "mosaic" || slide === "goal" ? <Mosaic lit={lit} /> : null}
        {slide === "goal" ? <p>Class goal {goal.toLocaleString("en-GB")}. {soFar} so far.</p> : null}
        {slide === "improved" ? (
          <ol className="flex flex-col gap-3">
            {ranked(rows.map((row) => ({ ...row, xp: Math.max(0, row.xp - 10) }))).slice(0, 3).map((row) => (
              <li key={row.studentId} className="flex justify-between rounded-xl border border-transparent px-4 py-3 elevation">
                <span>{row.name}</span>
                <span className="tabular-nums">+{row.xp}</span>
              </li>
            ))}
          </ol>
        ) : null}
        {board?.line ? <p className="text-base">{board.line}</p> : null}
      </div>
      {bar ? (
        <button className="h-12 self-start text-base underline" onClick={() => router.push(`/teacher/classes/${params.classId}`)}>
          Leave
        </button>
      ) : null}
    </div>
  )
}
