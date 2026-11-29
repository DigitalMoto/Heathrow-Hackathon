"use client"

import { Meta } from "@/components/meta"
import { adaptivePlanSummary, formatAdjustmentLine } from "@/lib/learning/adaptive-syllabus"
import type { Data, Student } from "@/lib/teacher/types"

export function StudentAdaptivePlan({
  data,
  student,
}: {
  data: Data
  student: Student
}) {
  const summary = adaptivePlanSummary(data, student)

  return (
    <section className="flex flex-col gap-3 rounded-xl border border-emerald/25 bg-emerald/[0.04] p-4">
      <div>
        <h2 className="text-sm font-medium">How Sabaq adjusted the plan</h2>
        <p className="mt-1 text-sm text-muted-foreground">{summary.detail}</p>
        <p className="mt-2 text-sm font-medium text-foreground">{summary.headline}</p>
      </div>
      {summary.plan.weakSubjects.length ? (
        <Meta parts={summary.plan.weakSubjects.map((name) => `Weaker: ${name}`)} />
      ) : null}
      {summary.adjustments.length === 0 ? (
        <p className="text-sm text-muted-foreground">
          No automatic syllabus changes yet. After an exam or homework, Sabaq can open extra topics and
          prioritise practice where results are low.
        </p>
      ) : (
        <ul className="flex flex-col gap-2 text-sm">
          {summary.adjustments.slice(0, 8).map((item) => (
            <li key={item.id} className="rounded-lg border border-border/60 bg-card px-3 py-2">
              <p className="font-medium">{formatAdjustmentLine(item)}</p>
              <p className="mt-0.5 text-muted-foreground">{item.reason}</p>
            </li>
          ))}
        </ul>
      )}
      {summary.plan.nextFocus.length ? (
        <p className="text-xs text-muted-foreground">
          Next up includes: {summary.plan.nextFocus.join(", ")}
        </p>
      ) : null}
    </section>
  )
}