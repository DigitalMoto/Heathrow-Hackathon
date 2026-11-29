import { BookOpenIcon, GraduationCapIcon, SearchIcon, TargetIcon } from "lucide-react"

import { formatDay } from "@/lib/teacher/format"
import type { AssessmentKind, AssignmentStatus } from "@/lib/teacher/types"

const DAY = 24 * 60 * 60 * 1000

export const kindStyle: Record<AssessmentKind, { tone: string; icon: React.ComponentType<{ className?: string }> }> = {
  Homework: { tone: "bg-cobalt/10 text-cobalt", icon: BookOpenIcon },
  Exam: { tone: "bg-coral/10 text-coral", icon: GraduationCapIcon },
  Practice: { tone: "bg-turquoise/15 text-[#0b6f67]", icon: TargetIcon },
  Diagnostic: { tone: "bg-plum/10 text-plum", icon: SearchIcon },
}

function styleOf(kind?: AssessmentKind) {
  return (kind && kindStyle[kind]) || kindStyle.Homework
}

export function KindTile({ kind }: { kind?: AssessmentKind }) {
  const style = styleOf(kind)
  const Icon = style.icon
  return (
    <span className={`inline-flex size-10 shrink-0 items-center justify-center rounded-xl ${style.tone}`}>
      <Icon className="size-5" aria-hidden />
    </span>
  )
}

export function KindBadge({ kind }: { kind?: AssessmentKind }) {
  return <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${styleOf(kind).tone}`}>{kind ?? "Work"}</span>
}

const statusTone: Record<AssignmentStatus, string> = {
  Upcoming: "bg-plum/10 text-plum",
  Open: "bg-cobalt/10 text-cobalt",
  "Past due": "bg-coral/10 text-coral",
  Closed: "bg-muted text-secondary-foreground",
}

export function StatusBadge({ status }: { status: AssignmentStatus }) {
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ${statusTone[status] ?? statusTone.Closed}`}>
      <span className="size-1.5 rounded-full bg-current" aria-hidden />
      {status}
    </span>
  )
}

export function DueChip({ dueAt, now, closed }: { dueAt: string; now: number; closed?: boolean }) {
  const due = new Date(dueAt).getTime()
  const overdue = !closed && due < now
  const soon = !closed && !overdue && due - now < 3 * DAY
  return (
    <span
      className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold tabular-nums ${overdue ? "bg-coral/10 text-coral" : soon ? "bg-saffron-soft text-saffron-ink" : "bg-muted text-secondary-foreground"}`}
    >
      {formatDay(dueAt)}
    </span>
  )
}

export function HandInBar({ handed, total }: { handed: number; total: number }) {
  const pct = total ? Math.round((handed / total) * 100) : 0
  return (
    <div className="flex items-center gap-2.5">
      <div className="h-2 w-24 overflow-hidden rounded-full bg-muted" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-label="Handed in">
        <div className="h-full rounded-full bg-turquoise" style={{ width: `${pct}%` }} />
      </div>
      <span className="text-xs font-semibold text-secondary-foreground tabular-nums">
        {handed}/{total}
      </span>
    </div>
  )
}

export function StatTile({
  label,
  value,
  detail,
  tone,
  icon: Icon,
}: {
  label: string
  value: React.ReactNode
  detail?: string
  tone: string
  icon: React.ComponentType<{ className?: string }>
}) {
  return (
    <div className="flex items-center gap-4 rounded-2xl border border-border/70 bg-card p-4 elevation">
      <span className={`inline-flex size-11 shrink-0 items-center justify-center rounded-xl ${tone}`}>
        <Icon className="size-5" />
      </span>
      <div className="min-w-0">
        <p className="font-heading text-2xl leading-none tabular-nums">{value}</p>
        <p className="mt-1 truncate text-sm text-muted-foreground">
          {label}
          {detail ? <span className="text-xs"> · {detail}</span> : null}
        </p>
      </div>
    </div>
  )
}

export function FilterChips<T extends string>({
  options,
  value,
  onChange,
}: {
  options: { value: T; label: string; count: number }[]
  value: T
  onChange: (value: T) => void
}) {
  return (
    <div className="flex flex-wrap gap-2" role="group" aria-label="Filter">
      {options.map((option) => {
        const active = option.value === value
        return (
          <button
            key={option.value}
            type="button"
            aria-pressed={active}
            onClick={() => onChange(option.value)}
            className={`inline-flex h-9 items-center gap-2 rounded-full border px-3.5 text-sm font-semibold transition-colors ${active ? "border-cobalt bg-cobalt text-white" : "border-border bg-card text-secondary-foreground hover:border-cobalt/40 hover:text-cobalt"}`}
          >
            {option.label}
            <span className={`rounded-full px-1.5 py-0.5 text-[11px] tabular-nums ${active ? "bg-white/20" : "bg-muted"}`}>{option.count}</span>
          </button>
        )
      })}
    </div>
  )
}
