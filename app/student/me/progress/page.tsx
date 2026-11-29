"use client"

import Link from "next/link"
import { ChevronDownIcon, RotateCcwIcon } from "lucide-react"

import { EightStar, Stars, subjectTone } from "@/components/student/bits"
import { starCount, studentWord } from "@/lib/student/engine"
import { bandFill, bandOfMean } from "@/lib/teacher/format"
import { studentProgress, subjectTree } from "@/lib/teacher/read"
import { useStudent } from "@/lib/student/store"
import type { Band } from "@/lib/teacher/types"

const order: Band[] = ["Mastered", "Secure", "Practising", "Learning", "Not started"]

export default function ProgressPage() {
  const student = useStudent()
  const person = student.data.students.find((item) => item.id === student.session?.studentId)
  if (!person) return null
  const subjects = subjectTree(student.data, person.schoolId).map((subject) => ({
    id: subject.id,
    name: subject.name,
    tiles: subject.topics
      .flatMap((topic) => topic.subtopics)
      .map((item) => {
        const row = studentProgress(student.data, person.id, item.id)
        const band: Band = !row || row.evidenceCount === 0 ? "Not started" : bandOfMean(row.mastery)
        return { id: item.id, name: item.name, band, exempt: Boolean(row?.exempt), review: Boolean(row?.reviewDue) }
      }),
  }))
  const planned = subjects.flatMap((subject) => subject.tiles).filter((tile) => !tile.exempt)
  const count = (band: Band) => planned.filter((tile) => tile.band === band).length
  const strong = count("Mastered") + count("Secure")

  return (
    <div className="flex flex-col gap-7">
      <section className="relative overflow-hidden rounded-2xl border border-border/70 bg-card p-5 elevation">
        <div aria-hidden className="pattern-girih-light absolute inset-0" />
        <EightStar className="absolute -top-10 -right-10 size-36 text-gold/20" />
        <div className="relative flex flex-col gap-4">
          <div>
            <p className="text-sm font-medium text-emerald">Your mastery map</p>
            <p className="font-heading text-3xl leading-tight tabular-nums">
              {strong} of {planned.length} skills strong
            </p>
            <p className="mt-1 text-sm text-muted-foreground">Every tile is a skill. Practise to turn it from gold to deep green.</p>
          </div>
          <div
            className="flex h-3.5 gap-0.5 overflow-hidden rounded-full bg-muted"
            role="img"
            aria-label={order.map((band) => `${studentWord(band)} ${count(band)}`).join(", ")}
          >
            {order
              .filter((band) => band !== "Not started" && count(band) > 0)
              .map((band) => (
                <span key={band} className="h-full" style={{ width: `${(count(band) / Math.max(1, planned.length)) * 100}%`, background: bandFill[band].fill }} />
              ))}
          </div>
          <div className="flex flex-wrap gap-x-4 gap-y-1.5 text-xs text-secondary-foreground">
            {order.map((band) => (
              <span key={band} className="inline-flex items-center gap-1.5 tabular-nums">
                <span className="size-3 rounded-[3px]" style={{ background: bandFill[band].fill, border: `1px solid ${bandFill[band].border ?? bandFill[band].fill}` }} />
                {studentWord(band)} <span className="font-semibold">{count(band)}</span>
              </span>
            ))}
          </div>
        </div>
      </section>

      <div className="flex flex-col gap-3">
        {subjects.map((subject, index) => {
          const inPlan = subject.tiles.filter((tile) => !tile.exempt)
          const good = inPlan.filter((tile) => tile.band === "Mastered" || tile.band === "Secure").length
          return (
            <details key={subject.id} open={index === 0} className="group rounded-2xl border border-border/70 bg-card elevation">
              <summary className="flex cursor-pointer list-none flex-col gap-3 p-4 [&::-webkit-details-marker]:hidden">
                <span className="flex items-center justify-between gap-3">
                  <span className={`rounded-full px-3 py-1 text-sm font-semibold ${subjectTone(subject.name)}`}>{subject.name}</span>
                  <span className="inline-flex items-center gap-2 text-sm text-muted-foreground tabular-nums">
                    {good} of {inPlan.length} strong
                    <ChevronDownIcon className="size-4 transition-transform duration-200 group-open:rotate-180" aria-hidden />
                  </span>
                </span>
                <span className="flex flex-wrap gap-1" aria-hidden>
                  {subject.tiles.map((tile) => (
                    <span
                      key={tile.id}
                      className="size-3.5 rounded-[3px]"
                      style={{
                        background: tile.exempt ? "transparent" : bandFill[tile.band].fill,
                        border: `1px solid ${tile.exempt ? "var(--border)" : (bandFill[tile.band].border ?? bandFill[tile.band].fill)}`,
                      }}
                    />
                  ))}
                </span>
              </summary>
              <div className="grid grid-cols-2 gap-2.5 border-t border-border/60 p-4 sm:grid-cols-3 lg:grid-cols-4">
                {subject.tiles.map((tile) => {
                  const palette = bandFill[tile.band]
                  const quiet = tile.exempt || tile.band === "Not started"
                  return (
                    <Link
                      key={tile.id}
                      href={`/student/subtopics/${tile.id}`}
                      className="student-press relative flex min-h-24 flex-col justify-between gap-3 overflow-hidden rounded-xl p-3 transition-shadow hover:shadow-[0_10px_22px_-10px_rgba(7,70,58,0.55)]"
                      style={{
                        background: tile.exempt ? "#ffffff" : palette.fill,
                        color: tile.exempt ? "var(--muted-foreground)" : palette.ink,
                        border: `1px ${quiet ? "dashed" : "solid"} ${palette.border ?? palette.fill}`,
                      }}
                    >
                      {tile.band === "Mastered" && !tile.exempt ? <EightStar className="absolute -right-5 -bottom-5 size-20 text-gold/30" /> : null}
                      <p className="relative text-sm leading-snug font-semibold">{tile.name}</p>
                      <div className="relative flex items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1 text-xs font-medium">
                          {tile.review && !tile.exempt ? <RotateCcwIcon className="size-3" aria-label="Review due" /> : null}
                          {tile.exempt ? "Not in your plan" : studentWord(tile.band)}
                        </span>
                        {tile.exempt ? null : <Stars count={starCount(tile.band)} dim={tile.review} />}
                      </div>
                    </Link>
                  )
                })}
              </div>
            </details>
          )
        })}
      </div>
    </div>
  )
}
