"use client"

import Link from "next/link"
import { useParams } from "next/navigation"
import { useState } from "react"
import { toast } from "sonner"

import { ErrorState } from "@/components/teacher/states"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Switch } from "@/components/ui/switch"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { formatDay } from "@/lib/teacher/format"
import { useTeacher } from "@/lib/teacher/store"

export default function WorkDetailPage() {
  const params = useParams<{ assignmentId: string }>()
  const teacher = useTeacher()
  const work = teacher.data.assignments.find((item) => item.id === params.assignmentId)
  const [due, setDue] = useState(work?.dueAt.slice(0, 16) ?? "")
  const [paper, setPaper] = useState<Record<string, { absent: boolean; marks: Record<string, number> }>>({})
  if (!work || !teacher.canSeeClass(work.classId)) return <ErrorState message="You can only see your own classes." />
  const assessment = teacher.data.assessments.find((item) => item.id === work.assessmentId)
  const submissions = teacher.data.submissions.filter((item) => item.assignmentId === work.id)
  const started = submissions.some((item) => item.status !== "Not started")

  return (
    <div className="flex flex-col gap-4">
      <h1 className="font-heading text-[1.75rem] leading-none">{assessment?.title}</h1>
      <div className="flex flex-wrap gap-2">
        <Input className="h-11 w-56" type="datetime-local" value={due} onChange={(event) => setDue(event.target.value)} />
        <Button variant="outline" className="h-11" onClick={() => {
          const result = teacher.changeDue(work.id, new Date(due).toISOString())
          if (result.ok) toast.success(result.message)
        }}>Change due date</Button>
        <Button variant="outline" className="h-11" onClick={() => {
          const result = teacher.closeWork(work.id)
          if (result.ok) toast.success(result.message)
        }}>Close</Button>
        <Button variant="outline" className="h-11" disabled={started} onClick={() => {
          const result = teacher.removeWork(work.id)
          if (!result.ok) toast.error(result.error)
        }}>Remove</Button>
        <Button className="h-11" render={<Link href={`/teacher/marking/${work.id}`} />} nativeButton={false}>Mark</Button>
      </div>
      <div className="overflow-auto rounded-xl border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Student</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Handed in</TableHead>
              <TableHead>Late</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {work.studentIds.map((studentId) => {
              const student = teacher.data.students.find((item) => item.id === studentId)
              const submission = submissions.find((item) => item.studentId === studentId)
              return (
                <TableRow key={studentId}>
                  <TableCell>{student?.displayName}</TableCell>
                  <TableCell>{submission?.status ?? "Not started"}</TableCell>
                  <TableCell>{submission?.handedInAt ? formatDay(submission.handedInAt) : "—"}</TableCell>
                  <TableCell>{submission?.late ? "Late" : ""}</TableCell>
                </TableRow>
              )
            })}
          </TableBody>
        </Table>
      </div>
      {assessment?.paper ? (
        <div className="flex flex-col gap-3">
          <h2 className="text-sm font-medium">Enter paper results</h2>
          {work.studentIds.map((studentId) => {
            const student = teacher.data.students.find((item) => item.id === studentId)
            const row = paper[studentId] ?? { absent: false, marks: {} }
            return (
              <div key={studentId} className="flex flex-wrap items-center gap-2">
                <span className="w-28 text-sm">{student?.displayName}</span>
                <label className="flex items-center gap-2 text-sm">
                  <Switch checked={row.absent} onCheckedChange={(absent) => setPaper({ ...paper, [studentId]: { ...row, absent } })} />
                  Absent
                </label>
                {assessment.paperSubtopics?.map((item) => (
                  <Input
                    key={item.subtopicId}
                    className="h-11 w-20"
                    type="number"
                    placeholder={String(item.max)}
                    onChange={(event) => {
                      const marks = Number(event.target.value)
                      if (marks > item.max) toast.error(`Marks cannot be more than ${item.max}.`)
                      setPaper({ ...paper, [studentId]: { ...row, marks: { ...row.marks, [item.subtopicId]: marks } } })
                    }}
                  />
                ))}
              </div>
            )
          })}
          <Button className="h-11 w-fit" onClick={() => {
            const result = teacher.savePaperResults(work.id, work.studentIds.map((studentId) => ({ studentId, ...(paper[studentId] ?? { absent: false, marks: {} }) })))
            if (result.ok) toast.success(result.message)
          }}>Save and return</Button>
        </div>
      ) : null}
    </div>
  )
}
