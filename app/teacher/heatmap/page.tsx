"use client"

import { useRouter } from "next/navigation"
import { useState } from "react"
import { ChevronLeftIcon, RotateCcwIcon } from "lucide-react"

import { HeatLegend } from "@/components/teacher/heatmap"
import { Button } from "@/components/ui/button"
import { bandFill, bandOfMean } from "@/lib/teacher/format"
import { activeStudents, classMean, reteachCount, subjectTree } from "@/lib/teacher/read"
import { useTeacher } from "@/lib/teacher/store"

export default function ClassesHeatmapPage() {
  const teacher = useTeacher()
  const router = useRouter()
  const [subjectId, setSubjectId] = useState<string | null>(null)
  const tree = subjectTree(teacher.data, teacher.staff?.schoolId ?? "")
  const subject = tree.find((item) => item.id === subjectId)
  const columns = subjectId
    ? (subject?.topics ?? []).map((topic) => ({
        id: topic.id,
        label: topic.name,
        subtopicIds: topic.subtopics.map((item) => item.id),
      }))
    : tree.map((item) => ({
        id: item.id,
        label: item.name,
        subtopicIds: item.topics.flatMap((topic) => topic.subtopics.map((sub) => sub.id)),
      }))

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-heading text-[1.75rem] leading-none">Progress tracker</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Average mastery for each class{subject ? ` in ${subject.name}, by topic` : ", by subject"}. Select a cell to open that class.
            {subject ? "" : " Select a subject to see its topics."}
          </p>
        </div>
        {subject ? (
          <Button variant="outline" onClick={() => setSubjectId(null)}>
            <ChevronLeftIcon data-icon="inline-start" />
            All subjects
          </Button>
        ) : null}
      </div>
      <HeatLegend extras={false} />
      <div className="overflow-hidden rounded-2xl border border-border/70 bg-card elevation">
        <div className="max-w-full overflow-auto">
          <div className="grid w-max gap-1.5 p-4" style={{ gridTemplateColumns: `170px repeat(${columns.length}, 104px)` }}>
            <div />
            {columns.map((column) => (
              <button
                key={column.id}
                type="button"
                title={subject ? "Back to all subjects" : `See topics in ${column.label}`}
                className="flex h-12 items-end justify-center rounded-lg px-1.5 pb-1.5 text-center text-xs leading-tight font-semibold text-secondary-foreground transition-colors hover:bg-secondary hover:text-emerald"
                onClick={() => setSubjectId(subjectId ? null : column.id)}
              >
                <span className="line-clamp-2">{column.label}</span>
              </button>
            ))}
            {teacher.allClasses.map((room) => {
              const students = activeStudents(teacher.data, room.id)
              return (
                <div key={room.id} className="contents">
                  <div className="flex min-w-0 items-center gap-2.5 pr-2">
                    <span className="inline-flex size-9 shrink-0 items-center justify-center rounded-lg bg-secondary text-xs font-bold text-emerald">
                      {room.name.slice(0, 2)}
                    </span>
                    <span className="min-w-0">
                      <span className="block truncate text-sm font-semibold">{room.name}</span>
                      <span className="block text-xs text-muted-foreground tabular-nums">
                        {students.length} {students.length === 1 ? "student" : "students"}
                      </span>
                    </span>
                  </div>
                  {columns.map((column) => {
                    if (!students.length) {
                      return (
                        <div key={column.id} className="flex h-14 items-center justify-center rounded-lg border border-dashed border-border text-[11px] text-muted-foreground">
                          No students
                        </div>
                      )
                    }
                    const mean = classMean(teacher.data, room.id, column.subtopicIds)
                    const reteach = column.subtopicIds.filter((id) => reteachCount(teacher.data, room.id, id).open).length
                    const band = mean == null ? "Not started" : bandOfMean(mean)
                    return (
                      <button
                        key={column.id}
                        type="button"
                        className="relative h-14 rounded-lg text-sm font-bold tabular-nums outline-none transition-[scale,box-shadow] duration-150 ease-out hover:z-10 hover:scale-105 hover:shadow-[0_8px_18px_-6px_rgba(7,70,58,0.5)] focus-visible:z-10 focus-visible:ring-3 focus-visible:ring-gold/60"
                        style={{
                          background: bandFill[band].fill,
                          color: bandFill[band].ink,
                          border: `1px solid ${bandFill[band].border ?? bandFill[band].fill}`,
                        }}
                        title={`${room.name}, ${column.label}: mean ${mean ?? 0}, ${band}${reteach > 0 ? `, ${reteach} to reteach` : ""}`}
                        onClick={() => router.push(`/teacher/classes/${room.id}?tab=heatmap`)}
                      >
                        {mean ?? ""}
                        {reteach > 0 ? (
                          <span className="absolute -top-1.5 -right-1.5 inline-flex items-center gap-0.5 rounded-full bg-ruby px-1.5 py-0.5 text-[10px] font-semibold text-white ring-2 ring-card">
                            <RotateCcwIcon className="size-2.5" aria-hidden />
                            {reteach}
                            <span className="sr-only">Reteach?</span>
                          </span>
                        ) : null}
                      </button>
                    )
                  })}
                </div>
              )
            })}
          </div>
        </div>
      </div>
    </div>
  )
}
