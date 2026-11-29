"use client"

import Link from "next/link"
import { useParams, useRouter, useSearchParams } from "next/navigation"
import { Suspense, useState } from "react"
import { toast } from "sonner"
import { ChevronDownIcon, ListChecksIcon, MonitorIcon, PrinterIcon } from "lucide-react"

import { Meta } from "@/components/meta"
import { subjectTone } from "@/components/student/bits"
import { Heatmap } from "@/components/teacher/heatmap"
import { EmptyState, ErrorState } from "@/components/teacher/states"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Field, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Switch } from "@/components/ui/switch"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Textarea } from "@/components/ui/textarea"
import { formatDay, randomPin, suggestUsername } from "@/lib/teacher/format"
import {
  activeStudents,
  openSubtopics,
  prerequisitesClosed,
  sessionsLabel,
  subjectTree,
} from "@/lib/teacher/read"
import { studentStrengthSummary } from "@/lib/teacher/student-strengths"
import { useTeacher } from "@/lib/teacher/store"
import type { AgeBand, AttendanceStatus, BoardMode } from "@/lib/teacher/types"

const tabs = ["students", "heatmap", "scheme", "work", "board", "attendance"]
const bands: AgeBand[] = ["A", "B", "C", "D"]

function ClassPage() {
  const params = useParams<{ classId: string }>()
  const search = useSearchParams()
  const router = useRouter()
  const teacher = useTeacher()
  const room = teacher.data.classes.find((item) => item.id === params.classId)
  const tab = tabs.includes(search.get("tab") ?? "") ? search.get("tab")! : "students"

  if (!room || !teacher.canSeeClass(room.id)) {
    return <ErrorState message={room ? "You can only see your own classes." : "This page does not exist any more."} />
  }

  const students = activeStudents(teacher.data, room.id)
  const teachers = room.teacherIds.map((id) => teacher.data.staff.find((item) => item.id === id)?.fullName).join(", ")

  return (
    <div className="flex flex-col gap-4">
      <section className="relative overflow-hidden rounded-2xl border border-border/70 bg-card p-5 elevation">
        <div aria-hidden className="pattern-girih-light absolute inset-0" />
        <div className="relative flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex min-w-0 items-center gap-4">
            <span className="inline-flex size-14 shrink-0 items-center justify-center rounded-2xl bg-emerald-deep font-heading text-lg text-gold">
              {room.name.slice(0, 2)}
            </span>
            <div className="min-w-0">
              <h1 className="font-heading text-[1.75rem] leading-none">{room.name}</h1>
              <Meta className="mt-2" parts={[room.level, room.audience, sessionsLabel(room.sessions), teachers, `${students.length} students`]} />
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" render={<Link href={`/teacher/classes/${room.id}/screen`} />} nativeButton={false}>
              <MonitorIcon data-icon="inline-start" />
              Class screen
            </Button>
            <Button variant="outline" render={<Link href={`/teacher/reports/${room.id}`} />} nativeButton={false}>
              <PrinterIcon data-icon="inline-start" />
              Print reports
            </Button>
          </div>
        </div>
      </section>
      <Tabs
        value={tab}
        onValueChange={(value) => router.replace(`/teacher/classes/${room.id}?tab=${value}`)}
      >
        <TabsList>
          {[
            { value: "students", label: "Students" },
            { value: "heatmap", label: "Progress" },
            { value: "scheme", label: "Scheme of work" },
            { value: "work", label: "Work" },
            { value: "board", label: "Class board" },
            { value: "attendance", label: "Attendance" },
          ].map((item) => (
            <TabsTrigger key={item.value} value={item.value}>
              {item.label}
            </TabsTrigger>
          ))}
        </TabsList>
        <TabsContent value="students"><StudentsTab classId={room.id} /></TabsContent>
        <TabsContent value="heatmap"><HeatmapTab classId={room.id} /></TabsContent>
        <TabsContent value="scheme"><SchemeTab classId={room.id} /></TabsContent>
        <TabsContent value="work"><WorkTab classId={room.id} /></TabsContent>
        <TabsContent value="board"><BoardTab classId={room.id} /></TabsContent>
        <TabsContent value="attendance"><AttendanceTab classId={room.id} /></TabsContent>
      </Tabs>
    </div>
  )
}

function StudentsTab({ classId }: { classId: string }) {
  const teacher = useTeacher()
  const students = activeStudents(teacher.data, classId)
  const [open, setOpen] = useState(false)
  const router = useRouter()
  const [card, setCard] = useState<{ code: string; username: string; pin: string } | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [form, setForm] = useState({ displayName: "", username: "", ageBand: "C" as AgeBand, pin: "" })
  const school = teacher.data.schools.find((item) => item.id === teacher.staff?.schoolId)

  return (
    <div className="flex flex-col gap-3">
      <Button className="h-11 w-fit" onClick={() => setOpen(true)}>Add student</Button>
      {students.length === 0 ? <EmptyState title="No students in this class yet." action={<Button className="h-11" onClick={() => setOpen(true)}>Add student</Button>} /> : (
        <div className="overflow-auto rounded-xl border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Student</TableHead>
                <TableHead>Strong in</TableHead>
                <TableHead>Needs work</TableHead>
                <TableHead>Username</TableHead>
                <TableHead>Age band</TableHead>
                <TableHead>Last active</TableHead>
                <TableHead>Status</TableHead>
                <TableHead />
              </TableRow>
            </TableHeader>
            <TableBody>
              {students.map((student) => {
                const strengths = studentStrengthSummary(teacher.data, student.id, student.schoolId)
                return (
                <TableRow key={student.id}>
                  <TableCell>
                    <Link className="font-medium underline" href={`/teacher/students/${student.id}?tab=strengths`}>
                      {student.displayName}
                    </Link>
                  </TableCell>
                  <TableCell>{strengths.strongIn ?? "—"}</TableCell>
                  <TableCell>{strengths.needsWork && strengths.needsWork !== strengths.strongIn ? strengths.needsWork : "—"}</TableCell>
                  <TableCell>{student.username}</TableCell>
                  <TableCell>{student.ageBand}</TableCell>
                  <TableCell>{student.lastActive ? formatDay(student.lastActive) : "—"}</TableCell>
                  <TableCell>{student.status === "Locked out" ? "Locked out" : "Active"}</TableCell>
                  <TableCell>
                    <DropdownMenu>
                      <DropdownMenuTrigger render={<Button variant="outline" className="h-11" />}>Menu</DropdownMenuTrigger>
                      <DropdownMenuContent>
                        <DropdownMenuGroup>
                          <DropdownMenuItem onClick={() => {
                            const pin = randomPin()
                            const result = teacher.resetPin(student.id, pin)
                            if (result.ok && result.pin) setCard({ code: school?.code ?? "", username: student.username, pin: result.pin })
                          }}>Reset PIN</DropdownMenuItem>
                          <DropdownMenuItem onClick={() => toast("Edit the display name from the student page.")}>Edit</DropdownMenuItem>
                          <DropdownMenuItem onClick={() => { teacher.auditView(student.id); router.push(`/teacher/students/${student.id}?tab=strengths`) }}>Strengths profile</DropdownMenuItem>
                          <DropdownMenuItem onClick={() => { teacher.auditView(student.id); router.push(`/teacher/students/${student.id}`) }}>Full student page</DropdownMenuItem>
                          {teacher.staff?.role === "SchoolAdmin" ? (
                            <DropdownMenuItem onClick={() => {
                              const next = teacher.allClasses.find((item) => item.id !== classId)
                              if (next) {
                                teacher.moveStudent(student.id, next.id)
                                toast.success(`Moved to ${next.name}. Progress stays.`)
                              }
                            }}>Move to class</DropdownMenuItem>
                          ) : null}
                          {teacher.staff?.role === "SchoolAdmin" ? (
                            <DropdownMenuItem onClick={() => { teacher.archiveStudent(student.id); toast.success("Archived") }}>Archive</DropdownMenuItem>
                          ) : null}
                        </DropdownMenuGroup>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </TableCell>
                </TableRow>
              )})}
            </TableBody>
          </Table>
        </div>
      )}
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>Add student</DialogTitle></DialogHeader>
          <FieldGroup>
            <Field data-invalid={error ? true : undefined}>
              <FieldLabel htmlFor="display-name">Display name</FieldLabel>
              <Input id="display-name" className="h-11" value={form.displayName} onChange={(event) => {
                const displayName = event.target.value
                setForm({ ...form, displayName, username: suggestUsername(displayName) })
              }} />
            </Field>
            <Field>
              <FieldLabel htmlFor="username">Username</FieldLabel>
              <Input id="username" className="h-11" value={form.username} onChange={(event) => setForm({ ...form, username: event.target.value })} />
            </Field>
            <Field>
              <FieldLabel>Age band</FieldLabel>
              <Select items={bands.map((item) => ({ label: item, value: item }))} value={form.ageBand} onValueChange={(value) => value && setForm({ ...form, ageBand: value as AgeBand })}>
                <SelectTrigger className="h-11 w-full"><SelectValue /></SelectTrigger>
                <SelectContent><SelectGroup>{bands.map((item) => <SelectItem key={item} value={item}>{item}</SelectItem>)}</SelectGroup></SelectContent>
              </Select>
            </Field>
            <Field>
              <FieldLabel htmlFor="pin">PIN</FieldLabel>
              <div className="flex gap-2">
                <Input id="pin" className="h-11" value={form.pin} onChange={(event) => setForm({ ...form, pin: event.target.value })} />
                <Button type="button" variant="outline" className="h-11" onClick={() => setForm({ ...form, pin: randomPin() })}>Make a PIN</Button>
              </div>
              {error ? <FieldError>{error}</FieldError> : null}
            </Field>
          </FieldGroup>
          <DialogFooter>
            <Button className="h-11" onClick={() => {
              const result = teacher.addStudent({ classId, ...form })
              if (!result.ok) {
                setError(result.error)
                return
              }
              setError(null)
              setOpen(false)
              setCard({ code: result.code ?? "", username: result.username ?? "", pin: result.pin ?? "" })
            }}>Add student</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      <Dialog open={!!card} onOpenChange={(value) => !value && setCard(null)}>
        <DialogContent>
          <DialogHeader><DialogTitle>Sign-in card</DialogTitle></DialogHeader>
          <div className="flex flex-col gap-2 text-lg">
            <p>School code {card?.code}</p>
            <p>Username {card?.username}</p>
            <p>PIN {card?.pin}</p>
          </div>
          <p className="text-sm">You will not see this PIN again. Print the card or write it down now.</p>
          <DialogFooter>
            <Button variant="outline" className="h-11" onClick={() => window.print()}>Print sign-in card</Button>
            <Button className="h-11" onClick={() => setCard(null)}>Done</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}

function HeatmapTab({ classId }: { classId: string }) {
  const teacher = useTeacher()
  const [level, setLevel] = useState<{ kind: "subjects" } | { kind: "subject"; id: string } | { kind: "topic"; id: string }>({ kind: "subjects" })
  const tree = subjectTree(teacher.data, teacher.staff?.schoolId ?? "")
  const columns =
    level.kind === "subjects"
      ? tree.map((subject) => ({
          id: subject.id,
          label: subject.name,
          drill: subject.id,
          subtopicIds: subject.topics.flatMap((topic) => topic.subtopics.map((item) => item.id)),
        }))
      : level.kind === "subject"
        ? (tree.find((subject) => subject.id === level.id)?.topics ?? []).map((topic) => ({
            id: topic.id,
            label: topic.name,
            drill: topic.id,
            subtopicIds: topic.subtopics.map((item) => item.id),
          }))
        : (tree.flatMap((subject) => subject.topics).find((topic) => topic.id === level.id)?.subtopics ?? [])
            .filter((item) => teacher.data.scheme.some((row) => row.classId === classId && row.subtopicId === item.id && row.open))
            .map((item) => ({ id: item.id, label: item.name, subtopicIds: [item.id] }))

  const subjectName = tree.find((subject) => subject.id === (level.kind === "subject" ? level.id : tree.find((entry) => entry.topics.some((topic) => topic.id === (level.kind === "topic" ? level.id : "")))?.id))?.name
  const topicName = tree.flatMap((subject) => subject.topics).find((topic) => topic.id === (level.kind === "topic" ? level.id : ""))?.name

  return (
    <Heatmap
      classId={classId}
      columns={columns}
      onDrill={(id) => {
        if (!id) return
        if (level.kind === "subjects") setLevel({ kind: "subject", id })
        else if (level.kind === "subject") setLevel({ kind: "topic", id })
      }}
      breadcrumb={
        <div className="flex gap-2 text-sm">
          <button type="button" className="underline" onClick={() => setLevel({ kind: "subjects" })}>All subjects</button>
          {level.kind !== "subjects" ? <span>/ {subjectName}</span> : null}
          {level.kind === "topic" ? <span>/ {topicName}</span> : null}
        </div>
      }
    />
  )
}

function SchemeTab({ classId }: { classId: string }) {
  const teacher = useTeacher()
  const tree = subjectTree(teacher.data, teacher.staff?.schoolId ?? "")
  const [openOnly, setOpenOnly] = useState(false)
  const [confirm, setConfirm] = useState<{ subtopicId: string; name: string; also: string[]; closing: boolean } | null>(null)
  const openCount = openSubtopics(teacher.data, classId).length
  const room = teacher.data.classes.find((item) => item.id === classId)
  const isOpen = (subtopicId: string) =>
    teacher.data.scheme.some((row) => row.classId === classId && row.subtopicId === subtopicId && row.open)
  const total = tree.reduce((sum, subject) => sum + subject.topics.reduce((count, topic) => count + topic.subtopics.length, 0), 0)
  const pct = total ? Math.round((openCount / total) * 100) : 0

  return (
    <div className="flex flex-col gap-4">
      <section className="flex flex-col gap-4 rounded-2xl border border-border/70 bg-card p-5 elevation">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-4">
            <span className="inline-flex size-12 shrink-0 items-center justify-center rounded-xl bg-emerald/10 text-emerald">
              <ListChecksIcon className="size-6" aria-hidden />
            </span>
            <div>
              <p className="font-heading text-xl leading-tight tabular-nums">
                {openCount} of {total} subtopics open
              </p>
              <p className="text-sm text-muted-foreground">
                Students in {room?.name} only practise subtopics that are open. Closing one keeps their results.
              </p>
            </div>
          </div>
          <label className="flex w-fit shrink-0 items-center gap-2.5 rounded-full border border-border bg-background px-3.5 py-2 text-sm font-medium">
            <Switch checked={openOnly} onCheckedChange={setOpenOnly} />
            Show open only
          </label>
        </div>
        <div className="h-2 overflow-hidden rounded-full bg-muted" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-label="Subtopics open">
          <div className="h-full rounded-full bg-gradient-to-r from-emerald to-turquoise" style={{ width: `${Math.max(pct, openCount ? 2 : 0)}%` }} />
        </div>
      </section>
      {openCount === 0 ? (
        <p className="rounded-xl border border-dashed border-gold/60 bg-gold-soft/60 px-4 py-3 text-sm text-gold-ink">
          Nothing is open for Class {room?.name} yet. Open the topics you are teaching so students can practise them.
        </p>
      ) : null}
      {tree.map((subject, index) => {
        const subtopics = subject.topics.flatMap((topic) => topic.subtopics)
        const opened = subtopics.filter((item) => isOpen(item.id)).length
        if (openOnly && opened === 0) return null
        return (
          <details key={subject.id} open={opened > 0 || index === 0} className="group rounded-2xl border border-border/70 bg-card elevation">
            <summary className="flex cursor-pointer list-none flex-wrap items-center justify-between gap-3 p-4 [&::-webkit-details-marker]:hidden">
              <span className="flex items-center gap-3">
                <span className={`rounded-full px-3 py-1 text-sm font-semibold ${subjectTone(subject.name)}`}>{subject.name}</span>
                <span className="text-sm text-muted-foreground">
                  {subject.topics.length} {subject.topics.length === 1 ? "topic" : "topics"}
                </span>
              </span>
              <span className="flex items-center gap-3">
                <span className="hidden h-2 w-28 overflow-hidden rounded-full bg-muted sm:block" aria-hidden>
                  <span className="block h-full rounded-full bg-emerald" style={{ width: `${subtopics.length ? (opened / subtopics.length) * 100 : 0}%` }} />
                </span>
                <span className="text-sm font-semibold tabular-nums">
                  {opened} of {subtopics.length} open
                </span>
                <ChevronDownIcon className="size-4 text-muted-foreground transition-transform duration-200 group-open:rotate-180" aria-hidden />
              </span>
            </summary>
            <div className="flex flex-col gap-3 border-t border-border/60 p-4">
              {subject.topics.map((topic) => {
                const shown = topic.subtopics.filter((item) => !openOnly || isOpen(item.id))
                if (!shown.length) return null
                const topicOpen = topic.subtopics.filter((item) => isOpen(item.id)).length
                const allOpen = topicOpen === topic.subtopics.length
                return (
                  <div key={topic.id} className="overflow-hidden rounded-xl border border-border/70">
                    <div className="flex items-center justify-between gap-3 bg-secondary/60 px-4 py-3">
                      <div className="min-w-0">
                        <p className="truncate text-base font-semibold text-emerald-deep">{topic.name}</p>
                        <p className="text-xs text-muted-foreground tabular-nums">
                          {topicOpen} of {topic.subtopics.length} open
                        </p>
                      </div>
                      <Button
                        variant={allOpen ? "secondary" : "outline"}
                        className="shrink-0"
                        disabled={allOpen}
                        onClick={() => {
                          topic.subtopics.forEach((item) => teacher.saveSubtopicOpen(classId, item.id, true))
                          toast.success(`Opened ${topic.name}`)
                        }}
                      >
                        {allOpen ? "All open" : "Open all"}
                      </Button>
                    </div>
                    <ul className="divide-y divide-border/50">
                      {shown.map((item) => {
                        const row = teacher.data.scheme.find((entry) => entry.classId === classId && entry.subtopicId === item.id)
                        const exceptions = teacher.data.exceptions.filter((entry) => entry.subtopicId === item.id && studentsInClass(teacher, classId, entry.studentId))
                        const on = Boolean(row?.open)
                        return (
                          <li key={item.id} className={`grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 px-4 py-2.5 ${on ? "bg-emerald/[0.04]" : ""}`}>
                            <span className={`size-2.5 rounded-full ${on ? "bg-emerald ring-3 ring-emerald/15" : "bg-border"}`} aria-hidden />
                            <div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1">
                              <span className={`text-sm ${on ? "font-semibold text-foreground" : "text-secondary-foreground"}`}>{item.name}</span>
                              {item.arabicName ? (
                                <span lang="ar" dir="rtl" className="font-arabic text-base text-emerald">
                                  {item.arabicName}
                                </span>
                              ) : null}
                              {on && row?.openedAt ? <span className="text-xs text-muted-foreground">Opened {formatDay(row.openedAt)}</span> : null}
                              {exceptions.length ? (
                                <span className="rounded-full bg-gold-soft px-2 py-0.5 text-xs font-semibold text-gold-ink">Exceptions ({exceptions.length})</span>
                              ) : null}
                            </div>
                            <div className="flex items-center gap-2.5">
                              <span className={`hidden w-12 text-right text-xs font-semibold sm:inline ${on ? "text-emerald" : "text-muted-foreground"}`}>
                                {on ? "Open" : "Closed"}
                              </span>
                              <Switch
                                aria-label={`${item.name}: ${on ? "open" : "closed"} for Class ${room?.name ?? ""}`}
                                checked={on}
                                onCheckedChange={(checked) => {
                                  if (!checked) {
                                    setConfirm({ subtopicId: item.id, name: item.name, also: [], closing: true })
                                    return
                                  }
                                  const closed = prerequisitesClosed(teacher.data, classId, item)
                                  if (closed.length) {
                                    setConfirm({ subtopicId: item.id, name: item.name, also: closed, closing: false })
                                    return
                                  }
                                  teacher.saveSubtopicOpen(classId, item.id, true)
                                }}
                              />
                            </div>
                          </li>
                        )
                      })}
                    </ul>
                  </div>
                )
              })}
            </div>
          </details>
        )
      })}
      <Dialog open={!!confirm} onOpenChange={(value) => !value && setConfirm(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{confirm?.closing ? `Close ${confirm.name}` : `${confirm?.name} needs a prerequisite`}</DialogTitle>
          </DialogHeader>
          <p className="text-sm">
            {confirm?.closing
              ? `Close ${confirm.name} for Class ${room?.name}? Students will stop getting new practice on it. Their results so far stay.`
              : `${confirm?.name} needs a subtopic which is not open. Open both?`}
          </p>
          <DialogFooter>
            {confirm?.closing ? (
              <Button className="h-11" onClick={() => {
                teacher.saveSubtopicOpen(classId, confirm.subtopicId, false)
                setConfirm(null)
              }}>Close {confirm.name}</Button>
            ) : (
              <>
                <Button variant="outline" className="h-11" onClick={() => {
                  if (!confirm) return
                  teacher.saveSubtopicOpen(classId, confirm.subtopicId, true)
                  setConfirm(null)
                }}>Open {confirm?.name} only</Button>
                <Button className="h-11" onClick={() => {
                  if (!confirm) return
                  teacher.saveSubtopicOpen(classId, confirm.subtopicId, true, confirm.also)
                  setConfirm(null)
                }}>Open both</Button>
              </>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}

function studentsInClass(teacher: ReturnType<typeof useTeacher>, classId: string, studentId: string) {
  return teacher.data.students.some((item) => item.id === studentId && item.classId === classId)
}

function WorkTab({ classId }: { classId: string }) {
  const teacher = useTeacher()
  const rows = teacher.data.assignments.filter((item) => item.classId === classId)
  if (!rows.length) {
    return <EmptyState title="No work set yet." action={<Button className="h-11" render={<Link href="/teacher/work" />} nativeButton={false}>Set work</Button>} />
  }
  return (
    <div className="overflow-auto rounded-xl border">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Title</TableHead>
            <TableHead>Kind</TableHead>
            <TableHead>Due</TableHead>
            <TableHead>Handed in</TableHead>
            <TableHead>Status</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {rows.map((work) => {
            const assessment = teacher.data.assessments.find((item) => item.id === work.assessmentId)
            const handed = teacher.data.submissions.filter((item) => item.assignmentId === work.id && item.status !== "Not started").length
            return (
              <TableRow key={work.id}>
                <TableCell><Link className="underline" href={`/teacher/work/${work.id}`}>{assessment?.title}</Link></TableCell>
                <TableCell>{assessment?.kind}</TableCell>
                <TableCell>{formatDay(work.dueAt)}</TableCell>
                <TableCell>{handed} of {work.studentIds.length}</TableCell>
                <TableCell>{work.status}</TableCell>
              </TableRow>
            )
          })}
        </TableBody>
      </Table>
    </div>
  )
}

function BoardTab({ classId }: { classId: string }) {
  const teacher = useTeacher()
  const board = teacher.data.boards.find((item) => item.classId === classId)
  const students = activeStudents(teacher.data, classId)
  const hasYoung = students.some((item) => item.ageBand === "A")
  const mode = board?.mode ?? (hasYoung ? "Goal only" : "Kind")
  const [reason, setReason] = useState("")
  if (!board) return null
  const modes: BoardMode[] = ["Goal only", "Kind", "Full"]
  const rows = [...students].sort((a, b) => (board.weeklyXp[b.id] ?? 0) - (board.weeklyXp[a.id] ?? 0))

  return (
    <div className="grid gap-6 lg:grid-cols-[280px_1fr]">
      <div className="flex flex-col gap-4">
        <Field>
          <FieldLabel>Mode</FieldLabel>
          <Select items={modes.map((item) => ({ label: item, value: item }))} value={mode} onValueChange={(value) => value && teacher.saveBoard(classId, { mode: value as BoardMode })}>
            <SelectTrigger className="h-11 w-full"><SelectValue /></SelectTrigger>
            <SelectContent><SelectGroup>{modes.map((item) => <SelectItem key={item} value={item}>{item}</SelectItem>)}</SelectGroup></SelectContent>
          </Select>
        </Field>
        <label className="flex items-center gap-2 text-sm">
          <Checkbox checked={board.tiers} onCheckedChange={(checked) => teacher.saveBoard(classId, { tiers: !!checked })} />
          Show tiers instead of ranks
        </label>
        <Field>
          <FieldLabel htmlFor="line">Board line</FieldLabel>
          <Input id="line" className="h-11" maxLength={80} value={board.line} onChange={(event) => teacher.saveBoard(classId, { line: event.target.value })} />
        </Field>
        <Field>
          <FieldLabel htmlFor="goal">Class goal per student</FieldLabel>
          <Input id="goal" className="h-11" type="number" value={board.goalPerStudent} onChange={(event) => teacher.saveBoard(classId, { goalPerStudent: Number(event.target.value) })} />
        </Field>
        <Field>
          <FieldLabel htmlFor="reset">Reset this week</FieldLabel>
          <Textarea id="reset" value={reason} onChange={(event) => setReason(event.target.value)} placeholder="Reason" />
          <Button className="h-11" onClick={() => {
            const result = teacher.resetWeek(classId, reason)
            if (!result.ok) toast.error(result.error)
            else toast.success(result.message)
          }}>Reset this week</Button>
        </Field>
        <Button variant="outline" className="h-11" onClick={() => window.open(`/teacher/classes/${classId}/screen`, "_blank")}>Start class screen</Button>
      </div>
      <div className="flex flex-col gap-2">
        {rows.every((student) => !(board.weeklyXp[student.id] ?? 0)) ? <p className="text-sm">Nobody has earned XP this week yet.</p> : null}
        {rows.map((student, index) => (
          <div key={student.id} className="flex items-center justify-between gap-2 rounded-lg border px-3 py-2 text-sm">
            <span>{board.tiers ? (index < 3 ? "Leading" : index < 8 ? "Rising" : "Starting") : index + 1}. {student.displayName}</span>
            <span>{board.weeklyXp[student.id] ?? 0} XP</span>
            {board.hiddenStudentIds.includes(student.id) ? <Badge>Hidden</Badge> : null}
            {board.awayStudentIds.includes(student.id) ? <Badge>Away</Badge> : null}
            <Button variant="outline" className="h-11" onClick={() => {
              const result = teacher.helperAward(classId, student.id)
              if (!result.ok) toast.error(result.error)
              else toast.success(result.message)
            }}>Helper award</Button>
            <Button variant="ghost" className="h-11" onClick={() => teacher.saveBoard(classId, { hiddenStudentIds: board.hiddenStudentIds.includes(student.id) ? board.hiddenStudentIds.filter((id) => id !== student.id) : [...board.hiddenStudentIds, student.id] })}>Hide from boards</Button>
          </div>
        ))}
      </div>
    </div>
  )
}

function AttendanceTab({ classId }: { classId: string }) {
  const teacher = useTeacher()
  const room = teacher.data.classes.find((item) => item.id === classId)
  const students = activeStudents(teacher.data, classId)
  const session = room?.sessions[0]
  const [marks, setMarks] = useState<Record<string, AttendanceStatus>>({})
  if (!session) return <p className="text-sm">This class has no class sessions. Ask your head to add them.</p>
  return (
    <div className="flex flex-col gap-3">
      <p className="text-sm">{session.weekday} {session.start} to {session.end}</p>
      <Button variant="outline" className="h-11 w-fit" onClick={() => setMarks(Object.fromEntries(students.map((student) => [student.id, "Present"])))}>Mark all present</Button>
      {students.map((student) => (
        <div key={student.id} className="flex flex-wrap items-center gap-2">
          <span className="w-32 text-sm">{student.displayName}</span>
          {(["Present", "Absent", "Excused"] as AttendanceStatus[]).map((status) => (
            <Button key={status} variant={marks[student.id] === status ? "default" : "outline"} className="h-11" onClick={() => setMarks({ ...marks, [student.id]: status })}>{status}</Button>
          ))}
        </div>
      ))}
      <Button className="h-11 w-fit" onClick={() => {
        const result = teacher.saveAttendance(classId, new Date().toISOString().slice(0, 10), `${session.weekday} ${session.start}`, students.map((student) => ({ studentId: student.id, status: marks[student.id] ?? "Present" })))
        if (result.ok) toast.success(result.message)
      }}>Save</Button>
    </div>
  )
}

export default function Page() {
  return (
    <Suspense>
      <ClassPage />
    </Suspense>
  )
}
