"use client"

import { useEffect, useRef, useState } from "react"
import { TrophyIcon, ZapIcon } from "lucide-react"

import { CardFact, CardTitle, Mosaic, Surface } from "@/components/student/bits"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import {
  firstName,
  levelOf,
  ranked,
  visibleBoard,
  xpToNext,
} from "@/lib/student/engine"
import { useStudent } from "@/lib/student/store"

export default function BoardsPage() {
  const student = useStudent()
  const person = student.data.students.find(
    (item) => item.id === student.session?.studentId
  )
  const poll = useRef(student.poll)
  const [tab, setTab] = useState("week")
  useEffect(() => {
    poll.current = student.poll
  }, [student.poll])
  useEffect(() => {
    const timer = window.setInterval(() => poll.current(), 30000)
    return () => window.clearInterval(timer)
  }, [])
  if (!person) return null
  const settings = student.data.boards.find(
    (item) => item.classId === person.classId
  )
  const school = student.data.schools.find(
    (item) => item.id === person.schoolId
  )
  const mode = settings?.mode ?? "Goal only"
  const classmates = student.data.students.filter(
    (item) =>
      item.classId === person.classId &&
      !settings?.hiddenStudentIds.includes(item.id) &&
      !settings?.awayStudentIds.includes(item.id)
  )
  const goal = (settings?.goalPerStudent ?? 100) * classmates.length
  const soFar = classmates.reduce(
    (sum, item) => sum + (student.weekly[item.id] ?? 0),
    0
  )
  const lit = Math.min(36, Math.floor((soFar / Math.max(goal, 1)) * 36))
  const profiles = classmates.map((item) => {
    const weekly = student.weekly[item.id] ?? 0
    const total =
      item.id === person.id
        ? student.profile.totalXp
        : 180 + classmates.indexOf(item) * 40
    return {
      studentId: item.id,
      name: firstName(item.displayName),
      xp: weekly,
      level: levelOf(total),
      tile:
        item.id === person.id
          ? student.profile.tile
          : classmates.indexOf(item) % 24,
    }
  })
  const rows = ranked(
    profiles.filter(
      (item) =>
        item.studentId === person.id ||
        student.profile.onBoards ||
        item.studentId !== person.id
    )
  )
  const visible = visibleBoard(rows, person.id)
  const ring = xpToNext(student.profile.totalXp)
  const selfRow = rows.find((item) => item.studentId === person.id)

  if (mode === "Goal only") {
    return (
      <section className="flex flex-col gap-4">
        <Mosaic lit={lit} />
        <p>
          Class goal: {goal.toLocaleString("en-GB")} XP. {soFar} so far.
        </p>
        <p className="tabular-nums">
          Your week: {student.weekly[person.id] ?? 0} XP. Level {ring.level}.
        </p>
      </section>
    )
  }

  return (
    <Tabs value={tab} onValueChange={setTab}>
      <TabsList>
        <TabsTrigger value="week">This week</TabsTrigger>
        {mode === "Full" && !settings?.hideTerm ? (
          <TabsTrigger value="term">Term</TabsTrigger>
        ) : null}
        {mode === "Full" && !settings?.hideImproved ? (
          <TabsTrigger value="improved">Most improved</TabsTrigger>
        ) : null}
        {mode === "Full" && school?.schoolRace && !settings?.hideRace ? (
          <TabsTrigger value="school">School</TabsTrigger>
        ) : null}
      </TabsList>
      <TabsContent value="week" className="flex flex-col gap-4 pt-4 text-base">
        <Surface className="flex flex-col gap-6 p-5">
          <CardTitle title="Class goal" />
          <div className="flex items-end justify-between gap-4">
            <CardFact
              label="This week"
              value={
                <span className="tabular-nums">
                  {soFar} of {goal.toLocaleString("en-GB")} XP
                </span>
              }
              status={selfRow ? `#${selfRow.rank}` : undefined}
            />
            <Mosaic lit={lit} compact />
          </div>
          <p className="font-sans text-sm text-secondary-foreground tabular-nums">
            {Math.min(100, Math.round((soFar / Math.max(goal, 1)) * 100))}% of
            the class goal{selfRow ? ` · ${selfRow.xp} XP from you` : ""}
          </p>
        </Surface>
        <Board rows={visible.top} selfId={person.id} rise />
        {visible.gap ? (
          <p className="text-sm text-muted-foreground">
            There is a gap before your place.
          </p>
        ) : null}
        {visible.around.length ? (
          <Board rows={visible.around} selfId={person.id} />
        ) : null}
        {visible.wait ? (
          <p className="inline-flex items-center gap-1.5 font-sans text-sm text-secondary-foreground tabular-nums">
            <ZapIcon className="size-4 text-accent" aria-hidden />
            {visible.wait} XP to the next place.
          </p>
        ) : null}
      </TabsContent>
      <TabsContent value="term" className="pt-4">
        <Board
          rows={ranked(
            profiles.map((item) => ({ ...item, xp: item.xp * 4 }))
          ).slice(0, 10)}
          selfId={person.id}
        />
      </TabsContent>
      <TabsContent value="improved" className="pt-4">
        <Board
          rows={ranked(
            profiles.map((item) => ({ ...item, xp: Math.max(0, item.xp - 20) }))
          ).slice(0, 10)}
          selfId={person.id}
        />
      </TabsContent>
      <TabsContent value="school" className="pt-4">
        <Mosaic lit={Math.min(36, Math.floor(soFar / 40))} />
        <p>School race is on. Your class has {soFar} XP this week.</p>
      </TabsContent>
    </Tabs>
  )
}

function Board({
  rows,
  selfId,
  rise,
}: {
  rows: {
    studentId: string
    name: string
    xp: number
    rank: number
    joint: boolean
  }[]
  selfId: string
  rise?: boolean
}) {
  return (
    <ol className="flex flex-col gap-3">
      {rows.map((row, index) => {
        const self = row.studentId === selfId
        const medal =
          row.rank === 1
            ? "bg-gradient-to-br from-[#f3cf5c] to-[#c9921a] text-[#4a3200] shadow-[0_2px_8px_-1px_rgba(217,165,33,0.6)]"
            : row.rank === 2
              ? "bg-gradient-to-br from-[#eef1f4] to-[#a9b3bd] text-[#2f3a44]"
              : row.rank === 3
                ? "bg-gradient-to-br from-[#efc29a] to-[#b46e35] text-[#3f2210]"
                : "bg-muted text-muted-foreground"
        return (
          <li
            key={row.studentId}
            className={`flex min-h-14 items-center justify-between gap-3 rounded-xl border px-4 py-2.5 elevation ${rise ? "student-rise" : ""} ${self ? "border-emerald/40 bg-secondary ring-2 ring-emerald/20" : "border-transparent bg-card"}`}
            style={rise ? { animationDelay: `${index * 40}ms` } : undefined}
          >
            <span className="flex min-w-0 items-center gap-3">
              <span
                className={`inline-flex size-9 shrink-0 items-center justify-center rounded-full text-sm font-bold tabular-nums ${medal}`}
              >
                {row.rank === 1 ? (
                  <TrophyIcon className="size-4" aria-hidden />
                ) : (
                  row.rank
                )}
              </span>
              <span className="font-heading text-xl leading-none">
                {row.name}
              </span>
              {self ? (
                <span className="rounded-full bg-emerald px-2 py-0.5 font-sans text-xs font-semibold text-white">
                  You
                </span>
              ) : null}
            </span>
            <span
              className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 font-sans text-sm font-semibold tabular-nums ${row.rank <= 3 ? "bg-gold-soft text-gold-ink" : "text-secondary-foreground"}`}
            >
              <ZapIcon className="size-3.5" aria-hidden />
              {row.xp} XP
            </span>
          </li>
        )
      })}
    </ol>
  )
}
