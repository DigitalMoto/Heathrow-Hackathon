"use client"

import { useParams, useSearchParams } from "next/navigation"
import { useEffect, useRef, useState } from "react"
import { toast } from "sonner"

import { Pill } from "@/components/meta"
import { LessonCustomisationPicker } from "@/components/teacher/lesson-customisation-picker"
import { ErrorState, EmptyState } from "@/components/teacher/states"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Switch } from "@/components/ui/switch"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import {
  sanitiseAdaptationIds,
  sanitisePreferenceIds,
  type LessonAdaptationId,
  type LessonPreferenceId,
} from "@/lib/learning/lesson-customisation"
import { formatDay, ratingWord } from "@/lib/teacher/format"
import { StudentStrengthsPanel } from "@/components/teacher/student-strengths-panel"
import { studentStrengthSummary } from "@/lib/teacher/student-strengths"
import { staffName, studentProgress, subjectTree } from "@/lib/teacher/read"
import { useTeacher } from "@/lib/teacher/store"

export default function StudentPage() {
  const params = useParams<{ studentId: string }>()
  const search = useSearchParams()
  const teacher = useTeacher()
  const tabFromUrl = search.get("tab")
  const student = teacher.data.students.find((item) => item.id === params.studentId)
  const [studentWords, setStudentWords] = useState(false)
  const [note, setNote] = useState("Listen for the nasal sound")
  const subtopicId = "sub-idgham"
  const viewed = useRef(false)
  const [learningPreferences, setLearningPreferences] = useState<LessonPreferenceId[]>([])
  const [learningNeeds, setLearningNeeds] = useState<LessonAdaptationId[]>([])

  useEffect(() => {
    if (viewed.current || !student || !teacher.canSeeStudent(student.id)) return
    viewed.current = true
    teacher.auditView(student.id)
  }, [student, teacher])

  useEffect(() => {
    if (!student) return
    setLearningPreferences(sanitisePreferenceIds(student.learningPreferences))
    setLearningNeeds(sanitiseAdaptationIds(student.learningNeeds))
  }, [student])

  if (!student) return <ErrorState message="This page does not exist any more." />
  if (!teacher.canSeeStudent(student.id)) return <ErrorState message="You can only see students in your classes." />

  const room = teacher.data.classes.find((item) => item.id === student.classId)
  const tree = subjectTree(teacher.data, student.schoolId)
  const progress = teacher.data.progress.filter((item) => item.studentId === student.id)
  const focus = teacher.data.focus.filter((item) => item.studentId === student.id || (item.scope === "class" && item.classId === student.classId))
  const work = teacher.data.assignments.filter((item) => item.studentIds.includes(student.id))
  const marks = teacher.data.recitation.filter((item) => item.studentId === student.id)
  const plan = teacher.data.hifzPlans.find((item) => item.studentId === student.id)
  const strengthHint = studentStrengthSummary(teacher.data, student.id, student.schoolId)
  const defaultTab =
    tabFromUrl && ["strengths", "curriculum", "learning", "next-up", "focus-points", "work", "recitation", "placement"].includes(tabFromUrl)
      ? tabFromUrl
      : "strengths"

  return (
    <div className="flex flex-col gap-4">
      <div>
        <h1 className="font-heading text-[1.75rem] leading-none">{student.displayName}</h1>
        <p className="mt-1 font-sans text-sm text-muted-foreground">
          {[room?.name, `Band ${student.ageBand}`, room?.level, `Streak ${student.streak}`, student.status, student.lastActive ? `Last active ${formatDay(student.lastActive)}` : null].filter(Boolean).join(" · ")}
        </p>
        {strengthHint.strongIn ? (
          <p className="mt-2 text-sm text-muted-foreground">
            Strong in <span className="font-medium text-foreground">{strengthHint.strongIn}</span>
            {strengthHint.needsWork && strengthHint.needsWork !== strengthHint.strongIn ? (
              <>
                {" "}
                · needs more time on{" "}
                <span className="font-medium text-foreground">{strengthHint.needsWork}</span>
              </>
            ) : null}
          </p>
        ) : null}
      </div>
      <Tabs defaultValue={defaultTab}>
        <TabsList>
          {["Strengths", "Curriculum", "Learning", "Next up", "Focus points", "Work", "Recitation", "Placement"].map((label) => (
            <TabsTrigger key={label} value={label.toLowerCase().replace(" ", "-")}>{label}</TabsTrigger>
          ))}
        </TabsList>
        <TabsContent value="strengths">
          <StudentStrengthsPanel
            data={teacher.data}
            studentId={student.id}
            schoolId={student.schoolId}
            classId={student.classId}
          />
        </TabsContent>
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
                        <span className="font-medium">{item.name}</span>
                        {row ? <span className="tabular-nums">{Math.round(row.mastery)}</span> : <Pill>Not started</Pill>}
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
        <TabsContent value="learning">
          <p className="mb-4 text-sm text-muted-foreground">
            Lesson formats and adaptations for {student.displayName}. These combine with settings on each syllabus
            subtopic when they open lessons.
          </p>
          <LessonCustomisationPicker
            preferences={learningPreferences}
            adaptations={learningNeeds}
            onPreferencesChange={setLearningPreferences}
            onAdaptationsChange={setLearningNeeds}
          />
          <Button
            className="mt-4 h-11 w-fit"
            onClick={() => {
              const result = teacher.saveLearningProfile(student.id, {
                learningPreferences,
                learningNeeds,
              })
              if (!result.ok) toast.error(result.error)
              else toast.success("Learning profile saved")
            }}
          >
            Save learning profile
          </Button>
        </TabsContent>
        <TabsContent value="next-up">
          <label className="mb-3 flex items-center gap-2 text-sm">
            <Switch checked={studentWords} onCheckedChange={setStudentWords} />
            Show student words
          </label>
          <div className="flex flex-col gap-2 text-sm">
            {focus.filter((item) => item.status === "Open").map((item) => (
              <p key={item.id}>
                {studentWords
                  ? `${staffName(teacher.data, item.madeBy)} picked ${teacher.data.subtopics.find((entry) => entry.id === item.subtopicId)?.name} for you: ${item.note || "Your teacher would like you to practise this."}`
                  : `Focus point, ${item.kind.toLowerCase()}: ${teacher.data.subtopics.find((entry) => entry.id === item.subtopicId)?.name}. ${item.note}`}
              </p>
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
              <div key={item.id} className="flex flex-col gap-3 rounded-xl border p-3">
                <div>
                  <p className="font-medium">{teacher.data.subtopics.find((entry) => entry.id === item.subtopicId)?.name}</p>
                  <p className="mt-1 font-sans text-sm text-secondary-foreground">{item.kind} · {staffName(teacher.data, item.madeBy)} · {formatDay(item.openedAt)} · {item.status}{item.pinned ? " · Pinned" : ""}</p>
                </div>
                <Button variant="outline" className="h-11" onClick={() => teacher.updateFocus(item.id, { pinned: !item.pinned })}>{item.pinned ? "Unpin" : "Pin"}</Button>
                <Button variant="outline" className="h-11" onClick={() => teacher.updateFocus(item.id, { status: "Resolved" })}>Resolve</Button>
                <Button variant="outline" className="h-11" onClick={() => teacher.updateFocus(item.id, { status: "Removed" })}>Remove</Button>
                {item.scope === "class" ? <Button variant="outline" className="h-11" onClick={() => teacher.updateFocus(item.id, { status: "Resolved", pauseUntil: "14 days" })}>Taught again</Button> : null}
              </div>
            ))}
          </div>
        </TabsContent>
        <TabsContent value="work">
          <div className="flex flex-col gap-3">
            {work.map((item) => {
              const submission = teacher.data.submissions.find((entry) => entry.assignmentId === item.id && entry.studentId === student.id)
              const title = teacher.data.assessments.find((entry) => entry.id === item.assessmentId)?.title
              return (
                <div key={item.id}>
                  <p className="font-medium">{title}</p>
                  <p className="mt-1 font-sans text-sm text-secondary-foreground">{submission?.status ?? "Not started"}{submission?.late ? " · Late" : ""}</p>
                </div>
              )
            })}
          </div>
        </TabsContent>
        <TabsContent value="recitation">
          <div className="flex flex-col gap-3">
            {marks.length === 0 ? (
              <div className="flex max-w-lg flex-col gap-2 rounded-xl bg-card p-6 elevation">
                <h2 className="font-heading text-2xl leading-none">No marks yet</h2>
              </div>
            ) : null}
            {marks.map((item) => (
              <div key={item.id} className="flex flex-col gap-1 rounded-xl bg-card p-5 elevation">
                <p className="font-heading text-2xl leading-none">{item.portion}</p>
                <p className="mt-1 font-sans text-sm text-secondary-foreground">{item.part}</p>
                <p className="mt-1 font-sans text-sm text-secondary-foreground">{formatDay(item.at)} · {ratingWord(item.rating)} · {item.source}</p>
              </div>
            ))}
            {plan ? <p className="font-sans text-sm text-secondary-foreground">{plan.unit} · new lesson {plan.newLessonSize} · recent {plan.recentWindow} · old {plan.oldCycle}</p> : null}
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
