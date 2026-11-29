"use client"

import { useParams, useRouter } from "next/navigation"
import { useEffect, useState } from "react"
import { PauseIcon } from "lucide-react"

import { Mosaic } from "@/components/student/bits"
import { firstName, ranked } from "@/lib/student/engine"
import { useTeacher } from "@/lib/teacher/store"

const slideTitle: Record<string, string> = {
  podium: "Top of the class this week",
  mosaic: "Our class mosaic",
  improved: "Most improved",
  goal: "Class goal",
}

// Podium order on screen is 2nd, 1st, 3rd.
const podiumOrder = [1, 0, 2]
const podiumHeight = ["h-[44vh]", "h-[33vh]", "h-[25vh]"]
const medal = ["bg-saffron text-cobalt-deep", "bg-[#C9D1DC] text-[#2f3a44]", "bg-[#E0A275] text-[#3f2210]"]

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
  const rows = ranked(
    people.map((item) => ({
      studentId: item.id,
      name: hidden ? "Student" : firstName(item.displayName),
      xp: (board?.weeklyXp[item.id] ?? 0) + (extra[item.id] ?? 0),
      level: 1,
      tile: 0,
    })),
  )
  const goal = (board?.goalPerStudent ?? 100) * Math.max(people.length, 1)
  const soFar = rows.reduce((sum, row) => sum + row.xp, 0)
  const lit = Math.min(36, Math.floor((soFar / Math.max(goal, 1)) * 36))
  const pct = Math.round((soFar / Math.max(goal, 1)) * 100)
  const current = index % slides.length
  const slide = slides[current]
  const improved = ranked(rows.map((row) => ({ ...row, xp: Math.max(0, row.xp - 10) }))).slice(0, 3)

  return (
    <div className="fixed inset-0 z-50 flex flex-col overflow-hidden bg-cobalt-deep text-white" onMouseMove={() => setBar(true)}>
      <div aria-hidden className="pattern-girih absolute inset-0 opacity-60" />
      <div className="relative flex flex-1 flex-col gap-[3vh] p-[3vw]">
        <header className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <span className="rounded-full bg-white/12 px-4 py-1.5 text-lg font-bold ring-1 ring-white/20">{room.name}</span>
            {paused ? (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-saffron px-3 py-1 text-base font-bold text-cobalt-deep">
                <PauseIcon className="size-4" aria-hidden />
                Paused
              </span>
            ) : null}
          </div>
          <span lang="ar" dir="rtl" className="font-arabic text-3xl text-saffron">
            سَبَق
          </span>
        </header>

        <h1 key={slide} className="student-rise text-center text-[clamp(32px,4vw,72px)] leading-tight font-extrabold text-white">
          {slideTitle[slide]}
        </h1>

        <main className="flex flex-1 items-center justify-center">
          {slide === "podium" ? (
            <div className="flex w-full items-end justify-center gap-[3vw]">
              {podiumOrder.map((place) => {
                const row = rows[place]
                if (!row) return null
                return (
                  <div key={row.studentId} className="student-rise flex w-[22vw] max-w-96 flex-col items-center gap-4" style={{ animationDelay: `${place * 120}ms` }}>
                    <span className="text-center text-[clamp(28px,3.2vw,56px)] leading-none font-extrabold">{row.name}</span>
                    <span className="rounded-full bg-white/12 px-4 py-1.5 text-[clamp(16px,1.6vw,26px)] font-bold tabular-nums ring-1 ring-white/20">{row.xp} XP</span>
                    <div className={`flex w-full items-start justify-center rounded-t-2xl pt-[3vh] ${medal[place]} ${podiumHeight[place]}`}>
                      <span className="text-[clamp(48px,6vw,110px)] leading-none font-extrabold tabular-nums">{row.rank}</span>
                    </div>
                  </div>
                )
              })}
            </div>
          ) : null}

          {slide === "mosaic" ? (
            <div className="flex flex-col items-center gap-[4vh]">
              <div className="w-[min(52vh,560px)] [&>div]:max-w-none [&>div]:gap-2">
                <Mosaic lit={lit} />
              </div>
              <p className="text-center text-[clamp(20px,2vw,32px)] text-white/85 tabular-nums">
                {lit} of 36 tiles lit. Each tile is {Math.max(1, Math.round(goal / 36))} XP.
              </p>
            </div>
          ) : null}

          {slide === "goal" ? (
            <div className="flex w-full max-w-5xl flex-col items-center gap-[4vh]">
              <p className="text-[clamp(64px,10vw,180px)] leading-none font-extrabold text-saffron tabular-nums">{pct}%</p>
              <div className="h-6 w-full overflow-hidden rounded-full bg-white/15">
                <div className="h-full rounded-full bg-saffron" style={{ width: `${Math.min(100, pct)}%` }} />
              </div>
              <p className="text-center text-[clamp(20px,2.2vw,36px)] text-white/85 tabular-nums">
                {soFar.toLocaleString("en-GB")} of {goal.toLocaleString("en-GB")} XP this week
              </p>
            </div>
          ) : null}

          {slide === "improved" ? (
            <ol className="flex w-full max-w-5xl flex-col gap-4">
              {improved.map((row, place) => (
                <li
                  key={row.studentId}
                  className="student-rise flex items-center justify-between gap-6 rounded-2xl bg-white/10 px-8 py-5 ring-1 ring-white/15"
                  style={{ animationDelay: `${place * 120}ms` }}
                >
                  <span className="flex items-center gap-5">
                    <span className="inline-flex size-14 shrink-0 items-center justify-center rounded-full bg-turquoise text-[28px] font-extrabold">{place + 1}</span>
                    <span className="text-[clamp(28px,3vw,52px)] font-extrabold">{row.name}</span>
                  </span>
                  <span className="text-[clamp(24px,2.4vw,40px)] font-bold text-saffron tabular-nums">+{row.xp} XP</span>
                </li>
              ))}
            </ol>
          ) : null}
        </main>

        <footer className="flex flex-wrap items-center justify-between gap-4 text-base text-white/65">
          <span className="min-w-0 flex-1">
            {bar ? (
              <button className="rounded-full bg-white/12 px-5 py-2 font-semibold text-white ring-1 ring-white/25 hover:bg-white/20" onClick={() => router.push(`/teacher/classes/${params.classId}`)}>
                Leave class screen
              </button>
            ) : (
              (board?.line ?? "")
            )}
          </span>
          <span className="flex items-center gap-2" aria-hidden>
            {slides.map((name, dot) => (
              <span key={name} className={`h-2 rounded-full transition-all duration-300 ${dot === current ? "w-8 bg-saffron" : "w-2 bg-white/30"}`} />
            ))}
          </span>
          <span className="flex-1 text-right">Space pause · H hide names · F full screen · Esc leave</span>
        </footer>
      </div>
    </div>
  )
}
