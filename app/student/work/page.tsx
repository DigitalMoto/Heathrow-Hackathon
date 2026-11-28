"use client"

import { useRouter } from "next/navigation"
import { useState } from "react"
import { CalendarIcon } from "lucide-react"

import { CardAction, CardFact, CardTitle, Stars, Surface } from "@/components/student/bits"
import { Badge } from "@/components/ui/badge"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { formatDay, formatWhen, todayIso } from "@/lib/teacher/format"
import { starCount, studentWord, weekdayName } from "@/lib/student/engine"
import { bandOfMean } from "@/lib/teacher/format"
import { studentProgress, subtopicPath } from "@/lib/teacher/read"
import { useStudent } from "@/lib/student/store"
import type { Assignment, Assessment } from "@/lib/teacher/types"

const days = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"] as const

function weekEnd(now: number) {
  const date = new Date(now)
  const day = date.getDay()
  const add = day === 0 ? 0 : 7 - day
  date.setDate(date.getDate() + add)
  date.setHours(23, 59, 59, 999)
  return date.getTime()
}

export default function WorkPage() {
  const student = useStudent()
  const router = useRouter()
  const person = student.data.students.find((item) => item.id === student.session?.studentId)
  const [tab, setTab] = useState("todo")
  const [now] = useState(() => Date.now())
  if (!person) return null
  const studentId = person.id
  const mine = student.data.assignments.filter((work) => work.studentIds.includes(studentId))
  const end = weekEnd(now)

  function open(work: Assignment) {
    const id = student.beginAssignment(work.id)
    router.push(`/student/do/${id}`)
  }

  function row(work: Assignment, assessment: Assessment) {
    const submission = student.data.submissions.find((item) => item.assignmentId === work.id && item.studentId === studentId)
    const subtopicId = student.data.questions.find((item) => item.id === assessment.questionIds[0])?.subtopicIds[0]
    const path = subtopicId ? subtopicPath(student.data, subtopicId) : null
    const progress = subtopicId ? studentProgress(student.data, studentId, subtopicId) : undefined
    const band = progress && progress.evidenceCount > 0 ? bandOfMean(progress.mastery) : "Not started"
    const late = new Date(work.dueAt).getTime() < now
    const paper = assessment.paper
    const closed = work.status === "Closed" || new Date(work.opensAt).getTime() > now
    const subject = path?.subject?.name
    const topic = path?.topic?.name
    const note = [
      assessment.kind,
      paper ? "On paper" : null,
      paper && closed ? `Opens ${formatDay(work.opensAt)}` : null,
    ].filter(Boolean).join(" · ")
    const status = late ? "Late" : band !== "Not started" ? studentWord(band) : undefined
    return (
      <Surface key={work.id} className="flex flex-col gap-8 p-5">
        <div className="flex flex-col gap-6">
          <CardTitle title={assessment.title} trailing={<Stars count={starCount(band)} />} />
          <div className="flex flex-col gap-3">
            {subject || topic || note ? (
              <div className="flex flex-col items-start gap-1.5">
                {subject ? <Badge variant="secondary" className="bg-accent/10 text-accent">{subject}</Badge> : null}
                {topic ? <p className="text-sm text-secondary-foreground">{topic}</p> : null}
                {note ? <p className="text-sm text-secondary-foreground">{note}</p> : null}
              </div>
            ) : null}
            <CardFact label={late ? "Was due" : "Due"} value={formatWhen(work.dueAt)} status={status} />
          </div>
        </div>
        {paper ? null : submission && submission.status !== "Not started" ? (
          <CardAction variant="outline" onClick={() => router.push(`/student/do/${submission.id}/result`)}>See result</CardAction>
        ) : (
          <CardAction disabled={closed} onClick={() => open(work)}>
            {submission?.items.some((item) => item.answer) ? "Carry on" : "Start"}
          </CardAction>
        )}
      </Surface>
    )
  }

  const withAssessment = mine.flatMap((work) => {
    const assessment = student.data.assessments.find((item) => item.id === work.assessmentId)
    return assessment ? [{ work, assessment }] : []
  })
  const openWork = withAssessment.filter(({ work, assessment }) => {
    const submission = student.data.submissions.find((item) => item.assignmentId === work.id && item.studentId === studentId)
    return !submission || submission.status === "Not started" || assessment.paper
  })
  const late = openWork.filter(({ work, assessment }) => !assessment.paper && new Date(work.dueAt).getTime() < now)
  const due = openWork.filter(({ work, assessment }) => !assessment.paper && new Date(work.dueAt).getTime() >= now && new Date(work.dueAt).getTime() <= end)
  const later = openWork.filter(({ work, assessment }) => assessment.paper || new Date(work.dueAt).getTime() > end)
  const done = withAssessment.filter(({ work, assessment }) => {
    const submission = student.data.submissions.find((item) => item.assignmentId === work.id && item.studentId === studentId)
    return submission && submission.status !== "Not started" && !assessment.paper
  })

  const agenda = Array.from({ length: 7 }, (_, index) => {
    const date = new Date()
    const mondayOffset = (date.getDay() + 6) % 7
    date.setDate(date.getDate() - mondayOffset + index)
    const iso = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/London", year: "numeric", month: "2-digit", day: "2-digit" }).format(date)
    const label = weekdayName(`${iso}T12:00:00Z`)
    const items = withAssessment.filter(({ work }) => formatDay(work.dueAt) === formatDay(`${iso}T12:00:00Z`) || student.plans.some((plan) => plan.assignmentId === work.id && plan.day === days[index]))
    return { iso, label, items, day: days[index] }
  })

  return (
    <Tabs value={tab} onValueChange={setTab}>
      <TabsList>
        <TabsTrigger value="todo">To do</TabsTrigger>
        <TabsTrigger value="done">Done</TabsTrigger>
        <TabsTrigger value="agenda">Agenda</TabsTrigger>
      </TabsList>
      <TabsContent value="todo" className="flex flex-col gap-4 pt-4 text-base">
        {openWork.length === 0 ? <p>Nothing to do. Have a look at your curriculum.</p> : null}
        {late.length ? <Group title="Late">{late.map(({ work, assessment }) => row(work, assessment))}</Group> : null}
        {due.length ? <Group title="Due this week">{due.map(({ work, assessment }) => row(work, assessment))}</Group> : null}
        {later.length ? <Group title="Later">{later.map(({ work, assessment }) => row(work, assessment))}</Group> : null}
      </TabsContent>
      <TabsContent value="done" className="flex flex-col gap-3 pt-4 text-base">
        {done.length === 0 ? <p>Nothing handed in yet.</p> : <div className="flex flex-col gap-3">{done.map(({ work, assessment }) => {
          const submission = student.data.submissions.find((item) => item.assignmentId === work.id && item.studentId === studentId)
          const subtopicId = student.data.questions.find((item) => item.id === assessment.questionIds[0])?.subtopicIds[0]
          const path = subtopicId ? subtopicPath(student.data, subtopicId) : null
          return (
            <Surface key={work.id} className="flex flex-col gap-8 p-5">
              <div className="flex flex-col gap-6">
                <CardTitle title={assessment.title} />
                <div className="flex flex-col gap-3">
                  {path?.subject?.name ? (
                    <div className="flex flex-col items-start gap-1.5">
                      <Badge variant="secondary" className="bg-accent/10 text-accent">{path.subject.name}</Badge>
                      {path.topic?.name ? <p className="text-sm text-secondary-foreground">{path.topic.name}</p> : null}
                    </div>
                  ) : null}
                  <CardFact
                    label="Handed in"
                    value={formatWhen(work.dueAt)}
                    status={submission?.status === "Returned" ? "Returned" : "Waiting for your teacher"}
                  />
                </div>
              </div>
              {submission ? <CardAction href={`/student/do/${submission.id}/result`} variant="outline">See result</CardAction> : null}
            </Surface>
          )
        })}</div>}
      </TabsContent>
      <TabsContent value="agenda" className="flex flex-col gap-4 pt-4 text-base">
        <p className="inline-flex items-center gap-1.5 text-sm text-muted-foreground">
          <CalendarIcon className="size-4" aria-hidden />
          Today is {formatDay(todayIso())}.
        </p>
        {agenda.map((day) => (
          <section key={day.iso} className="flex flex-col gap-2">
            <h2 className="font-medium">{day.label}</h2>
            {day.items.length === 0 ? <p className="text-sm text-muted-foreground">Clear</p> : <div className="flex flex-col gap-3">{day.items.map(({ work, assessment }) => (
                <Surface key={work.id} className="flex items-center justify-between gap-4 p-5">
                <div className="min-w-0">
                  <p className="font-sans text-[11px] font-medium uppercase text-muted-foreground">Plan</p>
                  <p className="mt-1 font-sans text-2xl leading-none">{assessment.title}</p>
                </div>
                <Select
                  items={days.map((name) => ({ label: name, value: name }))}
                  value={student.plans.find((plan) => plan.assignmentId === work.id)?.day ?? day.day}
                  onValueChange={(value) => value && student.planWork(work.id, value)}
                >
                  <SelectTrigger className="h-12 w-28"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {days.map((name) => <SelectItem key={name} value={name}>{name}</SelectItem>)}
                  </SelectContent>
                </Select>
              </Surface>
            ))}</div>}
          </section>
        ))}
      </TabsContent>
    </Tabs>
  )
}

function Group({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="flex flex-col gap-2">
      <h2 className="text-sm text-muted-foreground">{title}</h2>
      <div className="flex flex-col gap-3">{children}</div>
    </section>
  )
}
