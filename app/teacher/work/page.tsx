"use client"

import Link from "next/link"
import { useState } from "react"
import { toast } from "sonner"

import { ClipboardCheckIcon, ClockIcon, InboxIcon, PlusIcon, RadioIcon } from "lucide-react"

import { EmptyState } from "@/components/teacher/states"
import { DueChip, FilterChips, HandInBar, KindTile, StatTile, StatusBadge } from "@/components/teacher/work-bits"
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
  const [filter, setFilter] = useState<"all" | "mark" | "open" | "past">("all")
  const [now] = useState(() => Date.now())
  const assessments = teacher.data.assessments.filter((item) => item.schoolId === teacher.staff?.schoolId)
  const assessmentItems = assessments.map((item) => ({ label: item.title, value: item.id }))
  const classItems = teacher.allClasses.map((item) => ({ label: item.name, value: item.id }))

  const enriched = rows.map((work) => {
    const assessment = teacher.data.assessments.find((item) => item.id === work.assessmentId)
    const room = teacher.data.classes.find((item) => item.id === work.classId)
    const handed = teacher.data.submissions.filter((item) => item.assignmentId === work.id && item.status !== "Not started").length
    const waiting = teacher.data.submissions.filter((item) => item.assignmentId === work.id && item.status === "Handed in").length
    const whole = activeStudents(teacher.data, work.classId).length === work.studentIds.length
    return { work, assessment, room, handed, waiting, whole }
  })
  const toMark = enriched.reduce((sum, item) => sum + item.waiting, 0)
  const handedAll = enriched.reduce((sum, item) => sum + item.handed, 0)
  const totalAll = enriched.reduce((sum, item) => sum + item.work.studentIds.length, 0)
  const live = enriched.filter((item) => item.work.status === "Open").length
  const past = enriched.filter((item) => item.work.status === "Past due").length
  const shown = enriched.filter((item) =>
    filter === "mark" ? item.waiting > 0 : filter === "open" ? item.work.status === "Open" : filter === "past" ? item.work.status === "Past due" : true,
  )

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-heading text-[1.75rem] leading-none">Work</h1>
          <p className="mt-2 text-sm text-muted-foreground">Everything you have set, with hand-ins and marking at a glance.</p>
        </div>
        <Button className="h-11" onClick={() => setOpen(true)}>
          <PlusIcon data-icon="inline-start" />
          Set work
        </Button>
      </div>
      {rows.length === 0 ? <EmptyState title="No work set yet." action={<Button className="h-11" onClick={() => setOpen(true)}>Set work</Button>} /> : (
        <>
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            <StatTile label="Live now" value={live} tone="bg-cobalt/10 text-cobalt" icon={RadioIcon} />
            <StatTile label="To mark" value={toMark} tone="bg-coral/10 text-coral" icon={ClipboardCheckIcon} />
            <StatTile label="Past due" value={past} tone="bg-saffron-soft text-saffron-ink" icon={ClockIcon} />
            <StatTile
              label="Handed in"
              value={`${totalAll ? Math.round((handedAll / totalAll) * 100) : 0}%`}
              detail={`${handedAll} of ${totalAll}`}
              tone="bg-plum/10 text-plum"
              icon={InboxIcon}
            />
          </div>
          <FilterChips
            value={filter}
            onChange={setFilter}
            options={[
              { value: "all", label: "All", count: enriched.length },
              { value: "mark", label: "To mark", count: enriched.filter((item) => item.waiting > 0).length },
              { value: "open", label: "Open", count: live },
              { value: "past", label: "Past due", count: past },
            ]}
          />
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Work</TableHead>
                <TableHead>Set to</TableHead>
                <TableHead>Due</TableHead>
                <TableHead>Handed in</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">
                  <span className="sr-only">Action</span>
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {shown.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} className="py-8 text-center text-muted-foreground">
                    Nothing here. Try another filter.
                  </TableCell>
                </TableRow>
              ) : null}
              {shown.map(({ work, assessment, room, handed, waiting, whole }) => (
                <TableRow key={work.id}>
                  <TableCell className="min-w-64 whitespace-normal">
                    <div className="flex items-center gap-3">
                      <KindTile kind={assessment?.kind} />
                      <div className="min-w-0">
                        <Link className="font-semibold hover:text-cobalt" href={`/teacher/work/${work.id}`}>
                          {assessment?.title}
                        </Link>
                        <p className="text-xs text-muted-foreground">
                          {assessment?.kind} · opens {formatDay(work.opensAt)}
                        </p>
                      </div>
                    </div>
                  </TableCell>
                  <TableCell>
                    <span className="inline-flex items-center gap-2">
                      <span className="inline-flex size-7 items-center justify-center rounded-lg bg-secondary text-[11px] font-bold text-cobalt">
                        {(room?.name ?? "").slice(0, 2)}
                      </span>
                      <span className="text-sm">{whole ? room?.name : `${work.studentIds.length} students`}</span>
                    </span>
                  </TableCell>
                  <TableCell>
                    <DueChip dueAt={work.dueAt} now={now} closed={work.status === "Closed"} />
                  </TableCell>
                  <TableCell>
                    <HandInBar handed={handed} total={work.studentIds.length} />
                  </TableCell>
                  <TableCell>
                    <span className="inline-flex flex-wrap items-center gap-1.5">
                      <StatusBadge status={work.status} />
                      {waiting ? (
                        <span className="inline-flex rounded-full bg-coral px-2.5 py-1 text-xs font-semibold text-white">{waiting} to mark</span>
                      ) : null}
                    </span>
                  </TableCell>
                  <TableCell className="text-right">
                    {waiting ? (
                      <Button render={<Link href={`/teacher/marking/${work.id}`} />} nativeButton={false}>
                        Mark
                      </Button>
                    ) : (
                      <Button variant="outline" render={<Link href={`/teacher/work/${work.id}`} />} nativeButton={false}>
                        View
                      </Button>
                    )}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </>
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
