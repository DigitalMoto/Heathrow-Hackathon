"use client"

import Link from "next/link"
import { useState } from "react"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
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

  if (!students.length) return <p className="text-sm">Add students to see the heatmap.</p>
  if (!columns.length) return <p className="text-sm">Nothing is open here yet. Open subtopics in the Scheme tab.</p>

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center gap-2">
        {breadcrumb}
        <Button variant="outline" className="h-11" onClick={() => setSort(sort === "name" ? "low" : "name")}>
          {sort === "name" ? "Sort: Name" : "Sort: Lowest first"}
        </Button>
        <Button variant="outline" className="h-11" onClick={() => setStrugglingOnly((value) => !value)}>
          {strugglingOnly ? "Showing struggling" : "Show struggling only"}
        </Button>
      </div>
      <div className="flex flex-wrap gap-2 text-xs">
        {(["Not started", "Learning", "Practising", "Secure", "Mastered"] as Band[]).map((band) => (
          <span key={band} className="inline-flex items-center gap-1">
            <span className="inline-block size-4 rounded-sm border" style={{ background: bandFill[band].fill, borderColor: bandFill[band].border ?? bandFill[band].fill }} />
            {band}
          </span>
        ))}
      </div>
      <div className="max-w-full overflow-auto rounded-xl border">
        <div
          className="grid w-max gap-0.5 p-2"
          style={{ gridTemplateColumns: `160px repeat(${columns.length}, 44px)` }}
        >
          <div className="sticky left-0 z-10 bg-background" />
          {columns.map((column) => {
            const count = column.subtopicIds.length === 1 ? reteachCount(teacher.data, classId, column.subtopicIds[0]) : null
            const nested = column.subtopicIds.filter((id) => reteachCount(teacher.data, classId, id).open).length
            return (
              <button
                key={column.id}
                type="button"
                className="sticky top-0 z-10 flex h-16 flex-col items-center justify-end bg-background text-[10px]"
                onClick={() => column.drill && onDrill(column.drill)}
              >
                <span className="max-w-11 truncate">{column.label}</span>
                {count?.open ? <Badge>Reteach?</Badge> : null}
                {!count && nested > 0 ? <Badge>Reteach? {nested}</Badge> : null}
              </button>
            )
          })}
          <div className="sticky left-0 bg-background text-xs">Class</div>
          {columns.map((column) => {
            const mean = classMean(teacher.data, classId, column.subtopicIds)
            return <Cell key={`class-${column.id}`} band={mean == null ? "Not started" : mean >= 90 ? "Mastered" : mean >= 70 ? "Secure" : mean >= 40 ? "Practising" : "Learning"} mastery={mean} />
          })}
          {visible.map((student) => (
            <div key={student.id} className="contents">
              <div className="sticky left-0 flex items-center bg-background text-xs">{student.displayName}</div>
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
                    label={`${student.displayName}, ${column.label}, ${cell.band}${cell.mastery == null ? "" : `, ${cell.mastery}`}`}
                    onOpen={() => setTrace({ studentId: student.id, column })}
                  />
                )
              })}
            </div>
          ))}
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
  onOpen,
}: {
  band: Band
  mastery: number | null
  struggling?: boolean
  hatch?: boolean
  exempt?: boolean
  label?: string
  onOpen?: () => void
}) {
  const palette = bandFill[band]
  return (
    <button
      type="button"
      className="relative size-11 rounded-md text-xs"
      style={{
        background: hatch
          ? "repeating-linear-gradient(45deg, #ffffff, #ffffff 4px, #c3c2b7 4px, #c3c2b7 5px)"
          : exempt
            ? "#ffffff"
            : palette.fill,
        color: palette.ink,
        border: exempt ? "1px dashed #898781" : `1px solid ${palette.border ?? palette.fill}`,
      }}
      title={label}
      onClick={onOpen}
    >
      {mastery == null || band === "Not started" || hatch || exempt ? "" : mastery}
      {struggling ? (
        <span className="absolute top-0.5 right-0.5 size-0 border-x-[7px] border-t-[14px] border-x-transparent border-t-[#0b0b0b]" />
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
          Open curriculum
        </Button>
        <Button variant="outline" className="h-11" render={<Link href={`/teacher/work?class=${classId}&student=${studentId}`} />} nativeButton={false}>
          Set work for {student?.displayName}
        </Button>
      </div>
    </div>
  )
}
