"use client"

import Link from "next/link"
import { toast } from "sonner"

import { EmptyState } from "@/components/teacher/states"
import { Button } from "@/components/ui/button"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { formatDay } from "@/lib/teacher/format"
import { useTeacher } from "@/lib/teacher/store"

export default function MarkingPage() {
  const teacher = useTeacher()
  const visible = teacher.data.assignments.filter((item) => teacher.canSeeClass(item.classId))
  const recordings = teacher.data.recordings.filter((item) => teacher.canSeeClass(item.classId))
  const rows = visible
    .map((work) => {
      const waiting = teacher.data.submissions.filter((item) => item.assignmentId === work.id && item.status === "Handed in")
      return { work, waiting }
    })
    .filter((item) => item.waiting.length || teacher.data.assessments.find((entry) => entry.id === item.work.assessmentId)?.kind === "Exam")

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between gap-3">
        <h1 className="font-heading text-[1.75rem] leading-none">Marking</h1>
        <Button className="h-11" onClick={() => {
          const result = teacher.returnAllMarked()
          if (result.ok) toast.success(result.message)
        }}>Return all marked</Button>
      </div>
      <Tabs defaultValue="to-mark">
        <TabsList>
          <TabsTrigger value="to-mark">To mark</TabsTrigger>
          <TabsTrigger value="recordings">Recordings</TabsTrigger>
        </TabsList>
        <TabsContent value="to-mark">
          {rows.length === 0 ? <EmptyState title="Nothing to mark." /> : (
            <div className="overflow-auto rounded-xl border">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Title</TableHead>
                    <TableHead>Class</TableHead>
                    <TableHead>Waiting</TableHead>
                    <TableHead>Oldest handed in</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {rows.map(({ work, waiting }) => (
                    <TableRow key={work.id}>
                      <TableCell><Link className="underline" href={`/teacher/marking/${work.id}`}>{teacher.data.assessments.find((item) => item.id === work.assessmentId)?.title}</Link></TableCell>
                      <TableCell>{teacher.data.classes.find((item) => item.id === work.classId)?.name}</TableCell>
                      <TableCell>{waiting.length}</TableCell>
                      <TableCell>{waiting[0]?.handedInAt ? formatDay(waiting[0].handedInAt) : "—"}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </TabsContent>
        <TabsContent value="recordings">
          {recordings.length === 0 ? <EmptyState title="No recordings waiting." /> : (
            <div className="flex flex-col gap-3">
              {recordings.map((item) => {
                const student = teacher.data.students.find((entry) => entry.id === item.studentId)
                return (
                  <div key={item.id} className="flex flex-col gap-3 rounded-xl border p-3">
                    <div>
                      <p className="font-medium">{student?.displayName}</p>
                      <p className="mt-1 font-sans text-sm text-secondary-foreground">{item.label} · {item.length} · {formatDay(item.handedInAt)} · {item.deleted ? "Deleted" : `${item.daysLeft} days left`}</p>
                    </div>
                    {item.returned ? <p>Returned</p> : (
                      <Button className="h-11 w-fit" onClick={() => {
                        const result = teacher.returnRecording(item.id, 4)
                        if (result.ok) toast.success(result.message)
                      }}>Return to student</Button>
                    )}
                  </div>
                )
              })}
            </div>
          )}
        </TabsContent>
      </Tabs>
    </div>
  )
}
