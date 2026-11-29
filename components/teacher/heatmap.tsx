"use client"

import Link from "next/link"
import { useMemo, useState } from "react"
import { toast } from "sonner"
import { ArrowDownAZIcon, ArrowDownWideNarrowIcon, CheckIcon, FlameIcon, RotateCcwIcon } from "lucide-react"

import { Button } from "@/components/ui/button"
import { classSyllabusProposals } from "@/lib/learning/adaptive-syllabus"
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet"
import { bandFill, formatDay } from "@/lib/teacher/format"
import {
  cellBand,
  classMean,
  hasContent,
  reteachCount,
  subtopicPath,
} from "@/lib/teacher/read"
import { useTeacher } from "@/lib/teacher/store"
import type { Band } from "@/lib/teacher/types"

type Column = { id: string; label: string; subtopicIds: string[]; drill?: string }

const bands: Band[] = ["Not started", "Learning", "Practising", "Secure", "Mastered"]

const HATCH = "repeating-linear-gradient(45deg, #ffffff, #ffffff 4px, #d8d0bd 4px, #d8d0bd 5px)"

const avatarTones = [
  "bg-emerald/10 text-emerald",
  "bg-lapis/10 text-lapis",
  "bg-gold-soft text-gold-ink",
  "bg-turquoise/15 text-[#0b6f67]",
  "bg-ruby/10 text-ruby",
]

function initials(name: string) {
  const parts = name.trim().split(/\s+/)
  return `${parts[0]?.[0] ?? ""}${parts[1]?.[0] ?? ""}`.toUpperCase()
}

/** Colour key for the band scale, plus the extra marks used on the heatmaps. */
export function HeatLegend({ extras = true }: { extras?: boolean }) {
  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-secondary-foreground">
      {bands.map((band) => (
        <span key={band} className="inline-flex items-center gap-1.5">
          <span
            className="inline-block size-3.5 rounded-[4px]"
            style={{ background: bandFill[band].fill, border: `1px solid ${bandFill[band].border ?? bandFill[band].fill}` }}
          />
          {band}
        </span>
      ))}
      <span className="inline-flex items-center gap-1.5">
        <span className="inline-flex items-center rounded-full bg-ruby px-1 py-0.5 text-white">
          <RotateCcwIcon className="size-2.5" aria-hidden />
        </span>
        Reteach?
      </span>
      {extras ? (
        <>
          <span className="inline-flex items-center gap-1.5">
            <span className="inline-block size-2.5 rounded-full bg-ruby ring-2 ring-ruby/20" />
            Struggling
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="inline-block size-3.5 rounded-[4px] border border-border" style={{ background: HATCH }} />
            No content yet
          </span>
        </>
      ) : null}
    </div>
  )
}

export function Heatmap({
  classId,
  columns,
  breadcrumb,
  onDrill,
}: {
  classId: string
  columns: Column[]
  breadcrumb: React.ReactNode
  onDrill: (id: string | null) => void
}) {
  const teacher = useTeacher()
  const students = teacher.data.students.filter(
    (item) => item.classId === classId && item.status !== "Archived",
  )
  const [sort, setSort] = useState<"name" | "low">("name")
  const [strugglingOnly, setStrugglingOnly] = useState(false)
  const [trace, setTrace] = useState<{ studentId: string; column: Column } | null>(null)
  const [appliedProposalIds, setAppliedProposalIds] = useState<Set<string>>(() => new Set())

  const proposals = useMemo(() => {
    if (!strugglingOnly || !teacher.staff?.schoolId) return []
    return classSyllabusProposals(teacher.data, classId, teacher.staff.schoolId, columns).filter(
      (item) => !appliedProposalIds.has(item.subtopicId),
    )
  }, [appliedProposalIds, classId, columns, strugglingOnly, teacher.data, teacher.staff?.schoolId])

  const ordered = [...students].sort((a, b) => {
    if (sort === "name") return a.displayName.localeCompare(b.displayName)
    const left = cellBand(teacher.data, a.id, columns.flatMap((column) => column.subtopicIds)).mastery ?? 101
    const right = cellBand(teacher.data, b.id, columns.flatMap((column) => column.subtopicIds)).mastery ?? 101
    return left - right
  })
  const visible = strugglingOnly
    ? ordered.filter((student) =>
        columns.some((column) => cellBand(teacher.data, student.id, column.subtopicIds).struggling),
      )
    : ordered

  if (!students.length) return <p className="text-sm">Add students to see their progress.</p>
  if (!columns.length) return <p className="text-sm">Nothing is open here yet. Open subtopics in the Scheme tab.</p>

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center gap-2">
        {breadcrumb}
        <div className="ms-auto flex flex-wrap gap-2">
          <Button variant="outline" className="h-10" onClick={() => setSort(sort === "name" ? "low" : "name")}>
            {sort === "name" ? <ArrowDownAZIcon data-icon="inline-start" /> : <ArrowDownWideNarrowIcon data-icon="inline-start" />}
            {sort === "name" ? "Sort: Name" : "Sort: Lowest first"}
          </Button>
          <Button
            variant={strugglingOnly ? "default" : "outline"}
            className="h-10"
            aria-pressed={strugglingOnly}
            onClick={() => setStrugglingOnly((value) => !value)}
          >
            <FlameIcon data-icon="inline-start" />
            {strugglingOnly ? "Showing struggling" : "Show struggling only"}
          </Button>
        </div>
      </div>
      {strugglingOnly && proposals.length ? (
        <div className="flex flex-col gap-3 rounded-xl border border-emerald/30 bg-emerald/[0.06] p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="min-w-0 text-sm">
            <p className="font-medium">Sabaq suggests opening extra topics</p>
            <p className="mt-1 text-muted-foreground">
              {proposals
                .map((item) => `${item.subtopicName} (${item.subjectName})`)
                .slice(0, 4)
                .join(" · ")}
              {proposals.length > 4 ? ` · +${proposals.length - 4} more` : ""}
            </p>
          </div>
          <Button
            type="button"
            className="h-11 shrink-0"
            onClick={() => {
              const ids = proposals.map((item) => item.subtopicId)
              const result = teacher.saveSubtopicOpen(classId, ids[0], true, ids.slice(1))
              if (!result.ok) {
                toast.error(result.error)
                return
              }
              setAppliedProposalIds((prev) => new Set([...prev, ...ids]))
              toast.success(result.message ?? "Suggested topics are now open in the scheme.")
            }}
          >
            <CheckIcon data-icon="inline-start" />
            Use Sabaq&apos;s suggestion
          </Button>
        </div>
      ) : null}
      <HeatLegend />
      <div className="overflow-hidden rounded-2xl border border-border/70 bg-card elevation">
        <div className="max-w-full overflow-auto">
          <div
            className="grid w-max gap-1 p-3"
            style={{ gridTemplateColumns: `200px repeat(${columns.length}, 48px)` }}
          >
            <div className="sticky top-0 left-0 z-30 bg-card" />
            {columns.map((column) => {
              const count = column.subtopicIds.length === 1 ? reteachCount(teacher.data, classId, column.subtopicIds[0]) : null
              const nested = column.subtopicIds.filter((id) => reteachCount(teacher.data, classId, id).open).length
              const reteach = count?.open ? "" : !count && nested > 0 ? String(nested) : null
              return (
                <button
                  key={column.id}
                  type="button"
                  title={column.label}
                  className={`group sticky top-0 z-20 flex h-44 flex-col items-center justify-end gap-1.5 rounded-t-lg bg-card pb-1.5 ${column.drill ? "hover:bg-secondary" : "cursor-default"}`}
                  onClick={() => column.drill && onDrill(column.drill)}
                >
                  <span className="max-h-36 rotate-180 truncate text-[11px] font-semibold text-secondary-foreground [writing-mode:vertical-rl] group-hover:text-emerald">
                    {column.label}
                  </span>
                  {reteach !== null ? (
                    <span className="inline-flex items-center gap-0.5 rounded-full bg-ruby px-1.5 py-0.5 text-[10px] font-semibold text-white">
                      <RotateCcwIcon className="size-2.5" aria-hidden />
                      {reteach}
                      <span className="sr-only">Reteach?</span>
                    </span>
                  ) : null}
                </button>
              )
            })}
            <div className="sticky left-0 z-10 flex items-center gap-2.5 rounded-lg bg-secondary px-2.5 text-xs font-semibold text-emerald">
              <span className="inline-flex size-8 items-center justify-center rounded-full bg-emerald text-[11px] font-bold text-white">All</span>
              Class average
            </div>
            {columns.map((column) => {
              const mean = classMean(teacher.data, classId, column.subtopicIds)
              return (
                <Cell
                  key={`class-${column.id}`}
                  band={mean == null ? "Not started" : mean >= 90 ? "Mastered" : mean >= 70 ? "Secure" : mean >= 40 ? "Practising" : "Learning"}
                  mastery={mean}
                  label={`Class average, ${column.label}${mean == null ? "" : `, ${mean}`}`}
                  emphasis
                />
              )
            })}
            <div className="col-span-full h-1" aria-hidden />
            {visible.map((student, index) => (
              <div key={student.id} className="contents">
                <div className="sticky left-0 z-10 flex min-w-0 items-center gap-2.5 bg-card pr-2 text-sm">
                  <span className={`inline-flex size-8 shrink-0 items-center justify-center rounded-full text-[11px] font-bold ${avatarTones[index % avatarTones.length]}`}>
                    {initials(student.displayName)}
                  </span>
                  <span className="truncate">{student.displayName}</span>
                </div>
                {columns.map((column) => {
                  const cell = cellBand(teacher.data, student.id, column.subtopicIds)
                  const missing = column.subtopicIds.every((id) => !hasContent(teacher.data, id))
                  return (
                    <Cell
                      key={`${student.id}-${column.id}`}
                      band={cell.band}
                      mastery={cell.mastery}
                      struggling={cell.struggling}
                      hatch={missing}
                      exempt={cell.exempt}
                      label={`${student.displayName}, ${column.label}, ${cell.band}${cell.mastery == null ? "" : `, ${cell.mastery}`}${cell.struggling ? ", struggling" : ""}`}
                      onOpen={() => setTrace({ studentId: student.id, column })}
                    />
                  )
                })}
              </div>
            ))}
          </div>
        </div>
      </div>
      <Sheet open={!!trace} onOpenChange={(open) => !open && setTrace(null)}>
        <SheetContent className="w-[480px] sm:max-w-[480px]">
          <SheetHeader>
            <SheetTitle>Why this number?</SheetTitle>
          </SheetHeader>
          {trace ? <Trace classId={classId} studentId={trace.studentId} column={trace.column} /> : null}
        </SheetContent>
      </Sheet>
    </div>
  )
}

function Cell({
  band,
  mastery,
  struggling,
  hatch,
  exempt,
  label,
  emphasis,
  onOpen,
}: {
  band: Band
  mastery: number | null
  struggling?: boolean
  hatch?: boolean
  exempt?: boolean
  label?: string
  emphasis?: boolean
  onOpen?: () => void
}) {
  const palette = bandFill[band]
  return (
    <button
      type="button"
      className={`relative size-12 rounded-lg text-xs font-semibold tabular-nums outline-none transition-[scale,box-shadow] duration-150 ease-out focus-visible:z-10 focus-visible:ring-3 focus-visible:ring-gold/60 ${onOpen ? "hover:z-10 hover:scale-110 hover:shadow-[0_8px_18px_-6px_rgba(7,70,58,0.5)]" : "cursor-default"} ${emphasis ? "ring-2 ring-emerald/15" : ""}`}
      style={{
        background: hatch ? HATCH : exempt ? "#ffffff" : palette.fill,
        color: palette.ink,
        border: exempt ? "1px dashed #8a958f" : `1px solid ${palette.border ?? palette.fill}`,
      }}
      title={label}
      aria-label={label}
      onClick={onOpen}
    >
      {mastery == null || band === "Not started" || hatch || exempt ? "" : mastery}
      {struggling ? (
        <span className="absolute -top-1 -right-1 size-3 rounded-full bg-ruby ring-2 ring-card" aria-hidden />
      ) : null}
    </button>
  )
}

function Trace({
  classId,
  studentId,
  column,
}: {
  classId: string
  studentId: string
  column: { label: string; subtopicIds: string[] }
}) {
  const teacher = useTeacher()
  const student = teacher.data.students.find((item) => item.id === studentId)
  const subtopicId = column.subtopicIds[0]
  const row = teacher.data.progress.find(
    (item) => item.studentId === studentId && item.subtopicId === subtopicId,
  )
  const path = subtopicPath(teacher.data, subtopicId)
  return (
    <div className="flex flex-col gap-4 px-4 text-sm">
      <p>
        {student?.displayName}. {path.subject?.name} / {path.topic?.name} / {path.subtopic?.name}
      </p>
      <p>
        {row ? `${row.mastery >= 70 ? "Secure" : row.mastery >= 40 ? "Practising" : "Learning"}, ${Math.round(row.mastery)}` : "Not started"}
        {row?.struggling ? ". Struggling" : ""}
      </p>
      {row ? (
        <div className="flex flex-col gap-2">
          {row.evidence.slice(0, 8).map((item) => (
            <p key={item.id} className={item.voided ? "line-through" : undefined}>
              {formatDay(item.date)} {item.title} {item.score}. Mastery {item.before} to {item.after}.
              {item.late ? " Late." : ""} {item.voided ? item.voidReason : ""}
            </p>
          ))}
        </div>
      ) : null}
      <div className="flex flex-wrap gap-2">
        <Button className="h-11" render={<Link href={`/teacher/students/${studentId}`} />} nativeButton={false}>
          View student
        </Button>
        <Button variant="outline" className="h-11" render={<Link href={`/teacher/work?class=${classId}&student=${studentId}`} />} nativeButton={false}>
          Set work for {student?.displayName}
        </Button>
      </div>
    </div>
  )
}
