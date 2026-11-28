"use client"

import { useParams } from "next/navigation"
import { useEffect, useRef, useState } from "react"
import { toast } from "sonner"

import { ErrorState, EmptyState } from "@/components/teacher/states"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Switch } from "@/components/ui/switch"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { buildNextUp } from "@/lib/learning/next-up"
import { formatDay, initials, ratingWord } from "@/lib/teacher/format"
import { staffName, studentProgress, subjectTree } from "@/lib/teacher/read"
import { useTeacher } from "@/lib/teacher/store"

export default function StudentPage() {
  const params = useParams<{ studentId: string }>()
  const teacher = useTeacher()
  const student = teacher.data.students.find((item) => item.id === params.studentId)
  const [studentWords, setStudentWords] = useState(false)
  const [note, setNote] = useState("Listen for the nasal sound")
  const subtopicId = "sub-idgham"
  const viewed = useRef(false)

  useEffect(() => {
    if (viewed.current || !student || !teacher.canSeeStudent(student.id)) return
    viewed.current = true
    teacher.auditView(student.id)
  }, [student, teacher])

  if (!student) return <ErrorState message="This page does not exist any more." />
  if (!teacher.canSeeStudent(student.id)) return <ErrorState message="You can only see students in your classes." />

  const room = teacher.data.classes.find((item) => item.id === student.classId)
  const tree = subjectTree(teacher.data, student.schoolId)
  const progress = teacher.data.progress.filter((item) => item.studentId === student.id)
  const focus = teacher.data.focus.filter((item) => item.studentId === student.id || (item.scope === "class" && item.classId === student.classId))
  const work = teacher.data.assignments.filter((item) => item.studentIds.includes(student.id))
  const marks = teacher.data.recitation.filter((item) => item.studentId === student.id)
  const plan = teacher.data.hifzPlans.find((item) => item.studentId === student.id)

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center gap-3">
        <Avatar className="size-11"><AvatarFallback>{initials(student.displayName)}</AvatarFallback></Avatar>
        <div>
          <h1 className="text-xl font-medium">{student.displayName}</h1>
          <p className="text-sm text-muted-foreground">
            {room?.name} · Band {student.ageBand} · {room?.level} · Streak {student.streak} · {student.status}
            {student.lastActive ? ` · Last active ${formatDay(student.lastActive)}` : ""}
          </p>
        </div>
      </div>
      <Tabs defaultValue="curriculum">
        <TabsList>
          {["Curriculum", "Next up", "Focus points", "Work", "Recitation", "Placement"].map((label) => (
            <TabsTrigger key={label} value={label.toLowerCase().replace(" ", "-")}>{label}</TabsTrigger>
          ))}
        </TabsList>
        <TabsContent value="curriculum">
          {progress.length === 0 ? <EmptyState title="No results yet. Set work or mark a recitation to start." /> : (
            <div className="flex flex-col gap-2">
              {tree.map((subject) => (
                <div key={subject.id} className="flex flex-col gap-1">
                  <h2 className="text-sm font-medium">{subject.name}</h2>
                  {subject.topics.flatMap((topic) => topic.subtopics).map((item) => {
                    const row = studentProgress(teacher.data, student.id, item.id)
                    const exception = teacher.data.exceptions.find((entry) => entry.studentId === student.id && entry.subtopicId === item.id)
                    return (
                      <div key={item.id} className="flex flex-wrap items-center gap-2 text-sm">
                        <span>{item.name}</span>
                        <span>{row ? `${Math.round(row.mastery)}` : "Not started"}</span>
                        {row?.struggling ? <Badge>Struggling</Badge> : null}
                        {row?.reviewDue ? <Badge>Review due</Badge> : null}
                        {row?.exempt ? <Badge>Exempt</Badge> : null}
                        {exception ? <Badge>{exception.mode === "open" ? "Open for this student" : "Locked for this student"}</Badge> : null}
                        <Button variant="outline" className="h-11" onClick={() => teacher.setException(student.id, item.id, "open")}>Open for this student</Button>
                        <Button variant="outline" className="h-11" onClick={() => teacher.setException(student.id, item.id, "lock")}>Lock for this student</Button>
                        <Button variant="ghost" className="h-11" onClick={() => teacher.setException(student.id, item.id, "follow")}>Follow class scheme</Button>
                      </div>
                    )
                  })}
                </div>
              ))}
            </div>
          )}
        </TabsContent>
        <TabsContent value="next-up">
          <label className="mb-3 flex items-center gap-2 text-sm">
            <Switch checked={studentWords} onCheckedChange={setStudentWords} />
            Show student words
          </label>
          <div className="flex flex-col gap-2 text-sm">
            {buildNextUp(teacher.data, student.id, {
              staff: !studentWords,
            }).map((card) => (
              <div key={card.key} className="border-b pb-2">
                <p className="font-medium">
                  {card.title ?? card.subtopicName ?? card.kind}
                  {!studentWords ? (
                    <span className="text-muted-foreground font-normal">
                      {" "}
                      · {Math.round(card.priority)}
                    </span>
                  ) : null}
                </p>
                <p className="text-muted-foreground">{card.why}</p>
              </div>
            ))}
          </div>
        </TabsContent>
        <TabsContent value="focus-points">
          <FieldGroup>
            <Field>
              <FieldLabel htmlFor="focus-note">Note</FieldLabel>
              <Input id="focus-note" className="h-11" maxLength={140} value={note} onChange={(event) => setNote(event.target.value)} />
            </Field>
            <Button className="h-11 w-fit" onClick={() => {
              const result = teacher.addFocus({ scope: "student", classId: student.classId, studentId: student.id, subtopicId, pinned: true, note })
              if (!result.ok) toast.error(result.error)
              else toast.success("Focus point added")
            }}>Add focus point</Button>
          </FieldGroup>
          <div className="mt-4 flex flex-col gap-2">
            {focus.map((item) => (
              <div key={item.id} className="flex flex-wrap items-center gap-2 border p-3 text-sm">
                <span>{teacher.data.subtopics.find((entry) => entry.id === item.subtopicId)?.name}</span>
                <Badge>{item.kind}</Badge>
                <span>{staffName(teacher.data, item.madeBy)}</span>
                <span>{formatDay(item.openedAt)}</span>
                <span>{item.status}</span>
                {item.pinned ? <Badge>Pinned</Badge> : null}
                <Button variant="outline" className="h-11" onClick={() => teacher.updateFocus(item.id, { pinned: !item.pinned })}>{item.pinned ? "Unpin" : "Pin"}</Button>
                <Button variant="outline" className="h-11" onClick={() => teacher.updateFocus(item.id, { status: "Resolved" })}>Resolve</Button>
                <Button variant="outline" className="h-11" onClick={() => teacher.updateFocus(item.id, { status: "Removed" })}>Remove</Button>
                {item.scope === "class" ? <Button variant="outline" className="h-11" onClick={() => teacher.updateFocus(item.id, { status: "Resolved", pauseUntil: "14 days" })}>Taught again</Button> : null}
              </div>
            ))}
          </div>
        </TabsContent>
        <TabsContent value="work">
          <div className="flex flex-col gap-2 text-sm">
            {work.map((item) => {
              const submission = teacher.data.submissions.find((entry) => entry.assignmentId === item.id && entry.studentId === student.id)
              const title = teacher.data.assessments.find((entry) => entry.id === item.assessmentId)?.title
              return <p key={item.id}>{title} · {submission?.status ?? "Not started"}{submission?.late ? " · Late" : ""}</p>
            })}
          </div>
        </TabsContent>
        <TabsContent value="recitation">
          <div className="flex flex-col gap-2 text-sm">
            {marks.length === 0 ? <p>No hifz marks yet.</p> : null}
            {marks.map((item) => (
              <p key={item.id}>{formatDay(item.at)} · {item.part} · {item.portion} · {ratingWord(item.rating)} · {item.source}</p>
            ))}
            {plan ? <p>Plan: {plan.unit}, new lesson {plan.newLessonSize}, recent {plan.recentWindow}, old {plan.oldCycle}.</p> : null}
          </div>
        </TabsContent>
        <TabsContent value="placement">
          <div className="flex flex-col gap-3">
            {tree.map((subject) => (
              <div key={subject.id} className="flex flex-wrap items-center gap-2">
                <span className="w-28 text-sm">{subject.name}</span>
                {(["Beginner", "Some knowledge", "Confident"] as const).map((level) => (
                  <Button key={level} variant="outline" className="h-11" onClick={() => {
                    const result = teacher.setPlacement(student.id, subject.id, level)
                    if (!result.ok) toast.error(`${student.displayName} already has results in ${subject.name}, so placement is closed.`)
                    else toast.success(result.message)
                  }}>{level}</Button>
                ))}
              </div>
            ))}
          </div>
        </TabsContent>
      </Tabs>
    </div>
  )
}
