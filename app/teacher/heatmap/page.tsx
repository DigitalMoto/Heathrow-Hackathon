"use client"

import { useRouter } from "next/navigation"
import { useState } from "react"

import { Badge } from "@/components/ui/badge"
import { bandFill, bandOfMean } from "@/lib/teacher/format"
import { activeStudents, classMean, reteachCount, subjectTree } from "@/lib/teacher/read"
import { useTeacher } from "@/lib/teacher/store"

export default function ClassesHeatmapPage() {
  const teacher = useTeacher()
  const router = useRouter()
  const [subjectId, setSubjectId] = useState<string | null>(null)
  const tree = subjectTree(teacher.data, teacher.staff?.schoolId ?? "")
  const columns = subjectId
    ? (tree.find((item) => item.id === subjectId)?.topics ?? []).map((topic) => ({
        id: topic.id,
        label: topic.name,
        subtopicIds: topic.subtopics.map((item) => item.id),
      }))
    : tree.map((subject) => ({
        id: subject.id,
        label: subject.name,
        subtopicIds: subject.topics.flatMap((topic) => topic.subtopics.map((item) => item.id)),
      }))

  return (
    <div className="flex flex-col gap-4">
      <h1 className="font-heading text-[1.75rem] leading-none">Heatmap</h1>
      <div className="max-w-full overflow-auto rounded-xl border">
        <div className="grid w-max gap-0.5 p-2" style={{ gridTemplateColumns: `140px repeat(${columns.length}, 72px)` }}>
          <div />
          {columns.map((column) => (
            <button key={column.id} type="button" className="h-11 text-xs" onClick={() => setSubjectId(subjectId ? null : column.id)}>
              {column.label}
            </button>
          ))}
          {teacher.allClasses.map((room) => {
            const students = activeStudents(teacher.data, room.id)
            return (
              <div key={room.id} className="contents">
                <div className="text-sm">{room.name}</div>
                {columns.map((column) => {
                  if (!students.length) return <div key={column.id} className="text-xs">No students</div>
                  const mean = classMean(teacher.data, room.id, column.subtopicIds)
                  const reteach = column.subtopicIds.filter((id) => reteachCount(teacher.data, room.id, id).open).length
                  const band = mean == null ? "Not started" : bandOfMean(mean)
                  return (
                    <button
                      key={column.id}
                      type="button"
                      className="relative h-11 text-xs"
                      style={{ background: bandFill[band].fill, color: bandFill[band].ink }}
                      title={`${room.name}, ${column.label}: mean ${mean ?? 0}, ${band}`}
                      onClick={() => router.push(`/teacher/classes/${room.id}?tab=heatmap`)}
                    >
                      {mean ?? ""}
                      {reteach > 0 ? <Badge className="absolute -top-1 right-0">Reteach? {reteach}</Badge> : null}
                    </button>
                  )
                })}
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}
