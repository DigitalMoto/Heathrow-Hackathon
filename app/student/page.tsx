"use client"

import Link from "next/link"
import { useRouter } from "next/navigation"
import { useState, useSyncExternalStore } from "react"
import { CardAction, CardFact, CardTitle, LevelRing, Mosaic, NextCards, Surface } from "@/components/student/bits"
import { Badge } from "@/components/ui/badge"
import { nextUp, xpToNext, type NextCard } from "@/lib/student/engine"
import { useStudent } from "@/lib/student/store"

function subscribeStandalone(onStoreChange: () => void) {
  const media = window.matchMedia("(display-mode: standalone)")
  media.addEventListener("change", onStoreChange)
  return () => media.removeEventListener("change", onStoreChange)
}

function readStandalone() {
  return window.matchMedia("(display-mode: standalone)").matches
}

export default function HomePage() {
  const student = useStudent()
  const router = useRouter()
  const person = student.data.students.find((item) => item.id === student.session?.studentId)
  const [now] = useState(() => Date.now())
  const standalone = useSyncExternalStore(subscribeStandalone, readStandalone, () => false)
  const cards = person ? nextUp(student.data, person) : []
  const ring = xpToNext(student.profile.totalXp)
  const young = person?.ageBand === "A"
  const classmates = student.data.students.filter((item) => item.classId === person?.classId)
  const goal = (student.data.boards.find((item) => item.classId === person?.classId)?.goalPerStudent ?? 100) * Math.max(classmates.length, 1)
  const soFar = classmates.reduce((sum, item) => sum + (student.weekly[item.id] ?? 0), 0)
  const lit = Math.min(36, Math.floor((soFar / Math.max(goal, 1)) * 36))
  const dismissed = student.device.installDismissed
  const showInstall = Boolean(student.session && student.session.count >= 2 && (!dismissed || now - dismissed > 30 * 24 * 60 * 60 * 1000) && !standalone)

  if (!person) return null

  function open(card: NextCard) {
    if (card.kind === "Due work") {
      const work = student.data.assignments.find((item) => item.id === card.key)
      if (!work) return
      const id = student.beginAssignment(work.id)
      router.push(`/student/do/${id}`)
      return
    }
    if (card.action === "Record") {
      router.push(`/student/do/record-${card.subtopicId}`)
      return
    }
    const id = student.beginPractice(card.subtopicId)
    router.push(`/student/do/${id}`)
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_280px]">
      <section className="flex flex-col gap-4">
        {showInstall ? (
          <Surface className="flex flex-col gap-8 p-5">
            <div className="flex flex-col gap-6">
              <CardTitle title="Add Sabaq to your home screen" />
              <CardFact label="How" value="On iPhone, tap Share, then Add to Home Screen. In another browser, open this page in Safari." />
            </div>
            <div className="flex flex-col gap-2">
              <CardAction onClick={() => student.dismissInstall()}>Install</CardAction>
              <CardAction variant="outline" onClick={() => student.dismissInstall()}>Not now</CardAction>
            </div>
          </Surface>
        ) : null}
        <div className="flex items-center gap-2">
          <span className="text-xs text-muted-foreground">Finish three cards today</span>
          <Badge variant="secondary" className="tabular-nums">+20 XP</Badge>
        </div>
        {cards.length === 0 && student.data.assignments.every((work) => !work.studentIds.includes(person.id)) ? (
          <p>Assalamu alaikum, {person.displayName.split(" ")[0]}. Your teacher will set your first work soon.</p>
        ) : (
          <NextCards cards={cards} young={young} onOpen={open} />
        )}
      </section>
      <aside>
        <Surface className="flex flex-col gap-6 p-5">
          <Link href="/student/me" className="student-press flex items-start justify-between gap-3">
            <span className="flex items-center gap-3">
              <LevelRing level={ring.level} into={ring.into} span={ring.span} />
              <span>
                <span className="font-heading block text-[1.75rem] leading-none">Level {ring.level}</span>
                <span className="mt-2 block text-sm text-secondary-foreground tabular-nums">{ring.left} XP to level {ring.level + 1}</span>
              </span>
            </span>
          </Link>
          <div className="flex flex-col gap-2 border-t border-border/70 pt-5">
            <CardFact label="Streak" value={<span className="tabular-nums">{person.streak}w</span>} status={`${student.profile.grace} grace left`} />
            <div className="flex gap-1">
              {Array.from({ length: 8 }, (_, index) => {
                const litWeek = index >= 8 - Math.min(8, person.streak)
                const paused = student.profile.grace < 2 && index === 2
                return <span key={index} className={`size-6 ${litWeek && !paused ? "bg-accent" : "bg-muted"}`} />
              })}
            </div>
            <p className="text-sm text-secondary-foreground">Best {person.streak + 2}w</p>
          </div>
          <Link href="/student/boards" className="student-press flex flex-col gap-3 border-t border-border/70 pt-5">
            <CardFact label="Class goal" value={<span className="tabular-nums">{soFar} of {goal.toLocaleString("en-GB")} XP</span>} status={`${Math.min(100, Math.round((soFar / Math.max(goal, 1)) * 100))}%`} />
            <Mosaic lit={lit} compact />
          </Link>
        </Surface>
      </aside>
    </div>
  )
}
