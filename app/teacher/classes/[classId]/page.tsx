"use client"

import Link from "next/link"
import { useParams, useRouter, useSearchParams } from "next/navigation"
import { Suspense, useState } from "react"
import { toast } from "sonner"

import { Heatmap } from "@/components/teacher/heatmap"
import { EmptyState, ErrorState } from "@/components/teacher/states"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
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
import { formatDay, initials, randomPin, suggestUsername } from "@/lib/teacher/format"
import {
  activeStudents,
  openSubtopics,
  prerequisitesClosed,
  sessionsLabel,
  subjectTree,
} from "@/lib/teacher/read"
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
      <div className="flex flex-col gap-1">
        <h1 className="text-xl font-medium">{room.name}</h1>
        <p className="text-sm text-muted-foreground">
          {room.level} · {room.audience} · {sessionsLabel(room.sessions)} · {teachers}
        </p>
        <Button variant="outline" className="h-11 w-fit" render={<Link href={`/teacher/reports/${room.id}`} />} nativeButton={false}>Print reports</Button>
      </div>
      <Tabs
        value={tab}
        onValueChange={(value) => router.replace(`/teacher/classes/${room.id}?tab=${value}`)}
      >
        <TabsList>
          {["Students", "Heatmap", "Scheme", "Work", "Board", "Attendance"].map((label) => (
            <TabsTrigger key={label} value={label.toLowerCase()}>
              {label}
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
      <p className="text-xs text-muted-foreground">{students.length} students</p>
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
        <div className="overflow-auto border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Student</TableHead>
                <TableHead>Username</TableHead>
                <TableHead>Age band</TableHead>
                <TableHead>Last active</TableHead>
                <TableHead>Status</TableHead>
                <TableHead />
              </TableRow>
            </TableHeader>
            <TableBody>
              {students.map((student) => (
                <TableRow key={student.id}>
                  <TableCell>
                    <span className="flex items-center gap-2">
                      <Avatar><AvatarFallback>{initials(student.displayName)}</AvatarFallback></Avatar>
                      {student.displayName}
                    </span>
                  </TableCell>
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
                          <DropdownMenuItem onClick={() => { teacher.auditView(student.id); router.push(`/teacher/students/${student.id}`) }}>Open curriculum</DropdownMenuItem>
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
              ))}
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

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center gap-3">
        <Switch checked={openOnly} onCheckedChange={setOpenOnly} />
        <span className="text-sm">Show open only</span>
      </div>
      {openCount === 0 ? <p className="text-sm">Nothing is open for Class {room?.name} yet. Open the subtopics you are teaching this term.</p> : null}
      {tree.map((subject) => (
        <div key={subject.id} className="flex flex-col gap-2">
          <h2 className="text-sm font-medium">{subject.name}</h2>
          {subject.topics.map((topic) => (
            <div key={topic.id} className="flex flex-col gap-2 border p-3">
              <div className="flex items-center justify-between gap-2">
                <p className="text-sm">{topic.name}</p>
                <Button variant="outline" className="h-11" onClick={() => {
                  topic.subtopics.forEach((item) => teacher.saveSubtopicOpen(classId, item.id, true))
                  toast.success(`Opened ${topic.name}`)
                }}>Open all</Button>
              </div>
              {topic.subtopics
                .filter((item) => item.madrasahFit !== "exclude")
                .filter((item) => !openOnly || teacher.data.scheme.some((row) => row.classId === classId && row.subtopicId === item.id && row.open))
                .map((item) => {
                  const row = teacher.data.scheme.find((entry) => entry.classId === classId && entry.subtopicId === item.id)
                  const exceptions = teacher.data.exceptions.filter((entry) => entry.subtopicId === item.id && studentsInClass(teacher, classId, entry.studentId))
                  return (
                    <div key={item.id} className="flex flex-wrap items-center gap-3">
                      <span className="text-sm">
                        {item.name}
                        {item.madrasahFit === "optional" ? " (optional RE)" : ""}
                      </span>
                      {item.arabicName ? <span lang="ar" dir="rtl" className="font-arabic">{item.arabicName}</span> : null}
                      <Switch
                        checked={!!row?.open}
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
                      <span className="text-xs text-muted-foreground">{row?.open ? "Open" : "Closed"}{row?.openedAt ? ` ${formatDay(row.openedAt)}` : ""}</span>
                      {exceptions.length ? <Badge>Exceptions ({exceptions.length})</Badge> : null}
                    </div>
                  )
                })}
            </div>
          ))}
        </div>
      ))}
      <Dialog open={!!confirm} onOpenChange={(value) => !value && setConfirm(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{confirm?.closing ? `Close ${confirm.name}` : `${confirm?.name} needs a prerequisite`}</DialogTitle>
          </DialogHeader>
          <p className="text-sm">
            {confirm?.closing
              ? `Close ${confirm.name} for Class ${room?.name}? ${confirm.name} will not be offered as a New card. Results so far stay.`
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
    <div className="overflow-auto border">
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
          <div key={student.id} className="flex items-center justify-between gap-2 border px-3 py-2 text-sm">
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
