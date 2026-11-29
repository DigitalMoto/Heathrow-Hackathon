"use client"

import { AwardIcon, LockIcon } from "lucide-react"

import { EightStar } from "@/components/student/bits"
import { useStudent } from "@/lib/student/store"

const ladders = [
  { id: "istiqamah", name: "Istiqamah", steps: [2, 4, 8] },
  { id: "star-collector", name: "Star collector", steps: [5, 15, 30] },
  { id: "topic-master", name: "Topic master", steps: [1, 3, 6] },
  { id: "homework-hero", name: "Homework hero", steps: [5, 15, 40] },
  { id: "bounce-back", name: "Bounce back", steps: [1, 3, 5] },
  { id: "careful-reciter", name: "Careful reciter", steps: [3, 10, 20] },
  { id: "hifz-steps", name: "Hifz steps", steps: [1, 5, 15] },
  { id: "murajaah", name: "Murajaah", steps: [4, 12, 24] },
  { id: "team-player", name: "Team player", steps: [1, 3, 6] },
  { id: "kind-helper", name: "Kind helper", steps: [1, 5, 10] },
]

const tiers = ["Not yet", "Bronze", "Silver", "Gold"] as const

const medal: Record<(typeof tiers)[number], string> = {
  "Not yet": "bg-muted text-muted-foreground",
  Bronze: "bg-gradient-to-br from-[#efc29a] to-[#b46e35] text-[#3f2210] shadow-[0_3px_10px_-2px_rgba(180,110,53,0.55)]",
  Silver: "bg-gradient-to-br from-[#f1f4f7] to-[#a9b3bd] text-[#2f3a44] shadow-[0_3px_10px_-2px_rgba(120,135,150,0.55)]",
  Gold: "bg-gradient-to-br from-[#f6d978] to-[#c9921a] text-[#4a3200] shadow-[0_3px_12px_-2px_rgba(217,165,33,0.7)]",
}

export default function AchievementsPage() {
  const student = useStudent()
  const person = student.data.students.find((item) => item.id === student.session?.studentId)
  if (!person) return null
  const handed = student.data.submissions.filter((item) => item.studentId === person.id && item.assignmentId !== "practice" && item.status !== "Not started").length
  const stars = student.data.progress.filter((item) => item.studentId === person.id && item.mastery >= 70).length
  const counts: Record<string, number> = {
    istiqamah: person.streak,
    "star-collector": stars,
    "topic-master": Math.floor(stars / 3),
    "homework-hero": handed,
    "bounce-back": 0,
    "careful-reciter": student.data.recordings.filter((item) => item.studentId === person.id).length,
    "hifz-steps": 0,
    murajaah: 0,
    "team-player": Math.floor((student.weekly[person.id] ?? 0) / 100),
    "kind-helper": 0,
  }
  const singles = [
    { name: "Bismillah", have: handed > 0 },
    { name: "First star", have: stars > 0 },
    { name: "Fresh as new", have: false },
    { name: "Welcome back", have: person.streak > 0 },
  ]
  const rows = ladders.map((ladder) => {
    const value = counts[ladder.id] ?? 0
    const rung = ladder.steps.filter((step) => value >= step).length
    return { ...ladder, value, rung, tier: tiers[rung] }
  })
  const earned = rows.filter((row) => row.rung > 0).length + singles.filter((item) => item.have).length

  return (
    <div className="flex max-w-2xl flex-col gap-6">
      <section className="relative overflow-hidden rounded-2xl bg-emerald-deep p-5 text-white elevation">
        <div aria-hidden className="pattern-girih absolute inset-0" />
        <EightStar className="absolute -right-8 -bottom-10 size-36 text-gold/25" />
        <div className="relative flex items-center gap-4">
          <span className="inline-flex size-14 items-center justify-center rounded-2xl bg-gold text-emerald-deep">
            <AwardIcon className="size-7" aria-hidden />
          </span>
          <div>
            <p className="font-heading text-2xl leading-tight">
              {earned} of {rows.length + singles.length} earned
            </p>
            <p className="text-sm text-white/80">Every rung is a step of istiqamah. Keep going!</p>
          </div>
        </div>
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="font-heading text-xl text-emerald-deep">Ladders</h2>
        <div className="grid gap-3 sm:grid-cols-2">
          {rows.map((row) => {
            const next = row.steps[row.rung]
            const from = row.rung === 0 ? 0 : row.steps[row.rung - 1]
            const pct = next === undefined ? 100 : Math.round(((row.value - from) / Math.max(1, next - from)) * 100)
            return (
              <article key={row.id} className="student-press flex items-center gap-4 rounded-xl bg-card p-4 elevation">
                <span className={`inline-flex size-14 shrink-0 items-center justify-center rounded-full ${medal[row.tier]}`}>
                  {row.rung === 0 ? <LockIcon className="size-5" aria-hidden /> : <EightStar className="size-7 opacity-90" />}
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex items-baseline justify-between gap-2">
                    <p className="truncate font-heading text-lg leading-tight">{row.name}</p>
                    <span className={`shrink-0 text-xs font-semibold ${row.rung === 0 ? "text-muted-foreground" : "text-gold-ink"}`}>{row.tier}</span>
                  </div>
                  <div className="mt-2 h-2 overflow-hidden rounded-full bg-muted" role="progressbar" aria-valuenow={Math.max(0, Math.min(100, pct))} aria-valuemin={0} aria-valuemax={100} aria-label={`${row.name} progress`}>
                    <div className="h-full rounded-full bg-gradient-to-r from-emerald to-turquoise transition-[width] duration-700" style={{ width: `${Math.max(4, Math.min(100, pct))}%` }} />
                  </div>
                  <p className="mt-1.5 text-xs text-muted-foreground tabular-nums">
                    {next === undefined ? "Top rung reached. MashaAllah!" : `${row.value} of ${next} to ${tiers[row.rung + 1]}`}
                  </p>
                </div>
              </article>
            )
          })}
        </div>
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="font-heading text-xl text-emerald-deep">Badges</h2>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {singles.map((item) => (
            <article key={item.name} className={`flex flex-col items-center gap-2 rounded-xl p-4 text-center elevation ${item.have ? "bg-card" : "bg-card/60"}`}>
              <span className={`inline-flex size-14 items-center justify-center rounded-full ${item.have ? medal.Gold : medal["Not yet"]}`}>
                {item.have ? <EightStar className="size-7" /> : <LockIcon className="size-5" aria-hidden />}
              </span>
              <p className={`font-heading text-base leading-tight ${item.have ? "" : "text-muted-foreground"}`}>{item.name}</p>
              <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${item.have ? "bg-gold-soft text-gold-ink" : "bg-muted text-muted-foreground"}`}>
                {item.have ? "Earned" : "Not yet"}
              </span>
            </article>
          ))}
        </div>
      </section>
    </div>
  )
}
