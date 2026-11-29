"use client"

import Link from "next/link"
import { useState } from "react"
import { toast } from "sonner"

import { Meta, Pill } from "@/components/meta"
import { EmptyState } from "@/components/teacher/states"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field"
import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { formatDay } from "@/lib/teacher/format"
import { activeStudents } from "@/lib/teacher/read"
import { useTeacher } from "@/lib/teacher/store"

export default function WorkListPage() {
  const teacher = useTeacher()
  const rows = teacher.data.assignments.filter((item) => teacher.canSeeClass(item.classId))
  const [open, setOpen] = useState(false)
  const [assessmentId, setAssessmentId] = useState(teacher.data.assessments[0]?.id ?? "")
  const [classId, setClassId] = useState(teacher.selectedClassId ?? teacher.myClasses[0]?.id ?? "")
  const [chosen, setChosen] = useState<string[]>([])
  const assessments = teacher.data.assessments.filter((item) => item.schoolId === teacher.staff?.schoolId)
  const assessmentItems = assessments.map((item) => ({ label: item.title, value: item.id }))
  const classItems = teacher.allClasses.map((item) => ({ label: item.name, value: item.id }))

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between gap-3">
        <h1 className="font-heading text-[1.75rem] leading-none">Set work</h1>
        <Button className="h-11" onClick={() => setOpen(true)}>Set work</Button>
      </div>
      {rows.length === 0 ? <EmptyState title="No work set yet." action={<Button className="h-11" onClick={() => setOpen(true)}>Set work</Button>} /> : (
        <div className="overflow-auto rounded-xl border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Title</TableHead>
                <TableHead>Kind</TableHead>
                <TableHead>Set to</TableHead>
                <TableHead>Opens</TableHead>
                <TableHead>Due</TableHead>
                <TableHead>Handed in</TableHead>
                <TableHead>Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((work) => {
                const assessment = teacher.data.assessments.find((item) => item.id === work.assessmentId)
                const room = teacher.data.classes.find((item) => item.id === work.classId)
                const handed = teacher.data.submissions.filter((item) => item.assignmentId === work.id && item.status !== "Not started").length
                const waiting = teacher.data.submissions.filter((item) => item.assignmentId === work.id && item.status === "Handed in").length
                const whole = activeStudents(teacher.data, work.classId).length === work.studentIds.length
                return (
                  <TableRow key={work.id}>
                    <TableCell><Link className="underline" href={`/teacher/work/${work.id}`}>{assessment?.title}</Link></TableCell>
                    <TableCell>{assessment?.kind}</TableCell>
                    <TableCell>{whole ? room?.name : `${work.studentIds.length} students`}</TableCell>
                    <TableCell>{formatDay(work.opensAt)}</TableCell>
                    <TableCell>{formatDay(work.dueAt)}</TableCell>
                    <TableCell>{handed} of {work.studentIds.length}</TableCell>
                    <TableCell>
                      <span className="inline-flex flex-wrap items-center gap-1">
                        <Pill>{work.status}</Pill>
                        {waiting ? <Pill tone="accent">{waiting} to mark</Pill> : null}
                      </span>
                    </TableCell>
                  </TableRow>
                )
              })}
            </TableBody>
          </Table>
        </div>
      )}
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>Set work</DialogTitle></DialogHeader>
          <FieldGroup>
            <Field>
              <FieldLabel>Assessment</FieldLabel>
              <Select items={assessmentItems} value={assessmentId} onValueChange={(value) => value && setAssessmentId(value)}>
                <SelectTrigger className="h-11 w-full"><SelectValue /></SelectTrigger>
                <SelectContent><SelectGroup>{assessmentItems.map((item) => <SelectItem key={item.value} value={item.value}>{item.label}</SelectItem>)}</SelectGroup></SelectContent>
              </Select>
            </Field>
            <Field>
              <FieldLabel>Class</FieldLabel>
              <Select items={classItems} value={classId} onValueChange={(value) => value && setClassId(value)}>
                <SelectTrigger className="h-11 w-full"><SelectValue /></SelectTrigger>
                <SelectContent><SelectGroup>{classItems.map((item) => <SelectItem key={item.value} value={item.value}>{item.label}</SelectItem>)}</SelectGroup></SelectContent>
              </Select>
            </Field>
            <div className="flex flex-col gap-2">
              {activeStudents(teacher.data, classId).map((student) => (
                <label key={student.id} className="flex items-center gap-2 text-sm">
                  <Checkbox checked={chosen.includes(student.id)} onCheckedChange={(checked) => setChosen(checked ? [...chosen, student.id] : chosen.filter((id) => id !== student.id))} />
                  {student.displayName}
                </label>
              ))}
            </div>
          </FieldGroup>
          <DialogFooter>
            <Button className="h-11" onClick={() => {
              const students = chosen.length ? chosen : activeStudents(teacher.data, classId).map((item) => item.id)
              const result = teacher.setWork({
                assessmentId,
                classId,
                studentIds: students,
                opensAt: new Date().toISOString(),
                dueAt: new Date(Date.now() + 2 * 86400000).toISOString(),
                note: "",
                openSubtopics: false,
              })
              if (!result.ok) toast.error(result.error)
              else {
                toast.success(result.message)
                setOpen(false)
              }
            }}>Set work</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
