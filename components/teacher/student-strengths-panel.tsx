"use client"

import { StudentAdaptivePlan } from "@/components/teacher/student-adaptive-plan"
import { Meta, Pill } from "@/components/meta"
import { EmptyState } from "@/components/teacher/states"
import {
  classStrengthSpread,
  studentStrengthProfile,
  topicBandStyle,
  type TopicStrengthRow,
} from "@/lib/teacher/student-strengths"
import type { Data } from "@/lib/teacher/types"
import { bandFill } from "@/lib/teacher/format"

function StrengthBar({ row }: { row: TopicStrengthRow }) {
  const style = topicBandStyle(row.band)
  return (
    <div className="flex flex-col gap-1.5 rounded-xl border border-border/70 bg-card p-3">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="text-sm font-medium leading-snug">{row.topicName}</p>
          <p className="text-xs text-muted-foreground">{row.subjectName}</p>
        </div>
        <Meta
          parts={[
            row.band,
            row.struggling ? "Struggling" : null,
            `${row.mastery}%`,
          ]}
        />
      </div>
      <div
        className="h-2 overflow-hidden rounded-full bg-muted"
        role="progressbar"
        aria-valuenow={row.mastery}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label={`${row.topicName} mastery`}
      >
        <div
          className="h-full rounded-full"
          style={{
            width: `${Math.max(row.mastery, 4)}%`,
            backgroundColor: style.fill,
            boxShadow: style.border ? `inset 0 0 0 1px ${style.border}` : undefined,
          }}
        />
      </div>
    </div>
  )
}

function SubjectRow({
  name,
  mastery,
  band,
  struggling,
}: {
  name: string
  mastery: number
  band: keyof typeof bandFill
  struggling: boolean
}) {
  const style = bandFill[band]
  return (
    <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg px-2 py-2">
      <span className="text-sm font-medium">{name}</span>
      <div className="flex flex-wrap items-center gap-2">
        {struggling ? <Pill tone="accent">Struggling</Pill> : null}
        <span
          className="rounded-full px-2 py-0.5 text-xs font-semibold tabular-nums"
          style={{ backgroundColor: style.fill, color: style.ink }}
        >
          {band} · {mastery}%
        </span>
      </div>
    </div>
  )
}

export function StudentStrengthsPanel({
  data,
  studentId,
  schoolId,
  classId,
}: {
  data: Data
  studentId: string
  schoolId: string
  classId: string
}) {
  const profile = studentStrengthProfile(data, studentId, schoolId)
  const spread = classStrengthSpread(data, classId, schoolId)
  const hasEvidence = profile.subjects.some((item) => item.band !== "Not started")

  if (!hasEvidence) {
    return (
      <EmptyState title="No results yet. Set work or mark recitation to see where this student is strong." />
    )
  }

  const student = data.students.find((item) => item.id === studentId)

  return (
    <div className="flex flex-col gap-6">
      {student ? <StudentAdaptivePlan data={data} student={student} /> : null}
      <div className="rounded-xl border border-border/70 bg-secondary/40 p-4">
        <p className="text-sm text-muted-foreground">At a glance</p>
        <p className="mt-1 font-heading text-xl leading-snug">
          {profile.strongestLabel
            ? `Strong in ${profile.strongestLabel.split(" · ")[0]}`
            : "Building across subjects"}
          {profile.weakestLabel && profile.weakestLabel !== profile.strongestLabel ? (
            <span className="text-muted-foreground">
              {" "}
              · Still building {profile.weakestLabel.split(" · ")[0]}
            </span>
          ) : null}
        </p>
        {profile.strongestLabel ? (
          <p className="mt-2 text-sm text-muted-foreground">
            Best topic: <span className="text-foreground">{profile.strongestLabel}</span>
            {profile.weakestLabel ? (
              <>
                {" "}
                · Gap: <span className="text-foreground">{profile.weakestLabel}</span>
              </>
            ) : null}
          </p>
        ) : null}
      </div>

      <section className="flex flex-col gap-3">
        <h2 className="text-sm font-medium">By subject</h2>
        <div className="flex flex-col gap-1 rounded-xl border p-2">
          {profile.subjects
            .filter((item) => item.band !== "Not started")
            .sort((a, b) => b.mastery - a.mastery)
            .map((item) => (
              <SubjectRow
                key={item.subjectId}
                name={item.name}
                mastery={item.mastery}
                band={item.band}
                struggling={item.struggling}
              />
            ))}
        </div>
      </section>

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="flex flex-col gap-3">
          <h2 className="text-sm font-medium">Strong topics</h2>
          {profile.strong.length === 0 ? (
            <p className="text-sm text-muted-foreground">No secure topics yet — keep practising.</p>
          ) : (
            profile.strong.slice(0, 6).map((row) => <StrengthBar key={row.topicId} row={row} />)
          )}
        </section>
        <section className="flex flex-col gap-3">
          <h2 className="text-sm font-medium">Still building</h2>
          {profile.gaps.length === 0 && profile.developing.length === 0 ? (
            <p className="text-sm text-muted-foreground">Nothing flagged as a gap right now.</p>
          ) : (
            [...profile.gaps, ...profile.developing]
              .slice(0, 6)
              .map((row) => <StrengthBar key={row.topicId} row={row} />)
          )}
        </section>
      </div>

      {spread.length ? (
        <section className="flex flex-col gap-3">
          <h2 className="text-sm font-medium">How your class differs</h2>
          <p className="text-sm text-muted-foreground">
            Some students shine in one subject while others are ahead elsewhere — useful when grouping support.
          </p>
          <ul className="flex flex-col gap-2 text-sm">
            {spread.map((item) => (
              <li
                key={item.subjectName}
                className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border/60 px-3 py-2"
              >
                <span className="font-medium">{item.subjectName}</span>
                <span className="text-muted-foreground">
                  Top: {item.top.displayName} ({item.top.mastery}%) · spread {item.spread} pts
                </span>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </div>
  )
}