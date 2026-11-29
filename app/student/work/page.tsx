"use client"

import { useRouter } from "next/navigation"
import { useState } from "react"
import {
  AlarmClockIcon,
  CalendarDaysIcon,
  CalendarRangeIcon,
  CircleCheckIcon,
  ClockIcon,
  FileTextIcon,
  ListTodoIcon,
  MoonStarIcon,
} from "lucide-react"

import { CardAction, DueBlock, dueState, EightStar, Stars, subjectTone } from "@/components/student/bits"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { adaptivePlan } from "@/lib/learning/outcomes"
import { bandOfMean, formatDay } from "@/lib/teacher/format"
import { starCount, studentWord, weekdayName } from "@/lib/student/engine"
import { studentProgress, subtopicPath } from "@/lib/teacher/read"
import { useStudent } from "@/lib/student/store"
import type { Assignment, Assessment } from "@/lib/teacher/types"

const days = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"] as const

const triggerClass =
  "h-10! flex-1 rounded-full! px-4 text-sm! font-semibold text-secondary-foreground data-active:bg-cobalt! data-active:text-white!"

export default function WorkPage() {
  const student = useStudent()
  const router = useRouter()
  const person = student.data.students.find((item) => item.id === student.session?.studentId)
  const [tab, setTab] = useState("todo")
  const [now] = useState(() => Date.now())
  if (!person) return null
  const studentId = person.id
  // The Oak homework import can create two assignments with the same id. Lookups by id always
  // return the first, so show each id once rather than a duplicate card.
  const mine = student.data.assignments.filter(
    (work, position, all) => work.studentIds.includes(studentId) && all.findIndex((item) => item.id === work.id) === position,
  )
  // Rolling seven days, so on a Sunday the next week's work still counts as this week (matches the Work badge).
  const end = now + 7 * 24 * 60 * 60 * 1000

  async function open(work: Assignment) {
    const id = await student.beginAssignment(work.id)
    router.push(`/student/do/${id}`)
  }

  function where(assessment: Assessment) {
    const subtopicId = student.data.questions.find((item) => item.id === assessment.questionIds[0])?.subtopicIds[0]
    const path = subtopicId ? subtopicPath(student.data, subtopicId) : null
    return { subtopicId, subject: path?.subject?.name, topic: path?.topic?.name }
  }

  function submissionOf(work: Assignment) {
    return student.data.submissions.find((item) => item.assignmentId === work.id && item.studentId === studentId)
  }

  function card(work: Assignment, assessment: Assessment) {
    const submission = submissionOf(work)
    const { subtopicId, subject, topic } = where(assessment)
    const progress = subtopicId ? studentProgress(student.data, studentId, subtopicId) : undefined
    const band = progress && progress.evidenceCount > 0 ? bandOfMean(progress.mastery) : "Not started"
    const paper = assessment.paper
    const closed = work.status === "Closed" || new Date(work.opensAt).getTime() > now
    const due = dueState(work.dueAt, now)
    const started = Boolean(submission?.items.some((item) => item.answer))
    return (
      <article
        key={work.id}
        className={`student-rise relative flex flex-col gap-5 overflow-hidden rounded-2xl border bg-card p-5 ps-6 elevation ${due.tone === "late" ? "border-coral/30" : "border-border/70"}`}
      >
        <span aria-hidden className={`absolute inset-y-0 left-0 w-1.5 ${due.tone === "late" ? "bg-coral" : due.tone === "soon" ? "bg-saffron" : "bg-cobalt"}`} />
        <div className="flex items-start justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1.5">
            {subject ? <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${subjectTone(subject)}`}>{subject}</span> : null}
            <span className="rounded-full bg-muted px-2.5 py-1 text-xs font-semibold text-secondary-foreground">{assessment.kind}</span>
            {paper ? (
              <span className="inline-flex items-center gap-1 rounded-full bg-saffron-soft px-2.5 py-1 text-xs font-semibold text-saffron-ink">
                <FileTextIcon className="size-3" aria-hidden />
                On paper
              </span>
            ) : null}
            {started ? <span className="rounded-full bg-plum/10 px-2.5 py-1 text-xs font-semibold text-plum">In progress</span> : null}
          </div>
          <Stars count={starCount(band)} />
        </div>
        <div>
          <h3 className="font-heading text-2xl leading-tight">{assessment.title}</h3>
          {topic ? <p className="mt-1 text-sm text-secondary-foreground">{topic}</p> : null}
        </div>
        <DueBlock dueAt={work.dueAt} now={now} />
        {band !== "Not started" || (paper && closed) ? (
          <div className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
            {band !== "Not started" ? <span>{studentWord(band)}</span> : null}
            {paper && closed ? <span>Opens {formatDay(work.opensAt)}</span> : null}
          </div>
        ) : null}
        {submission && submission.status === "Returned" ? (
          <CardAction variant="outline" onClick={() => router.push(`/student/do/${submission.id}/result`)}>
            See result
          </CardAction>
        ) : paper ? null : submission && submission.status !== "Not started" ? (
          <CardAction variant="outline" onClick={() => router.push(`/student/do/${submission.id}/result`)}>
            See result
          </CardAction>
        ) : (
          <CardAction disabled={closed} onClick={() => open(work)}>
            {started ? "Carry on" : "Start"}
          </CardAction>
        )}
      </article>
    )
  }

  const withAssessment = mine.flatMap((work) => {
    const assessment = student.data.assessments.find((item) => item.id === work.assessmentId)
    return assessment ? [{ work, assessment }] : []
  })
  const openWork = withAssessment.filter(({ work }) => {
    const submission = submissionOf(work)
    if (submission?.status === "Returned") return false
    if (!submission || submission.status === "Not started") return true
    return submission.status === "Handed in"
  })
  const late = openWork.filter(({ work, assessment }) => !assessment.paper && new Date(work.dueAt).getTime() < now)
  const due = openWork.filter(({ work, assessment }) => !assessment.paper && new Date(work.dueAt).getTime() >= now && new Date(work.dueAt).getTime() <= end)
  const later = openWork.filter(({ work, assessment }) => assessment.paper || new Date(work.dueAt).getTime() > end)
  const done = withAssessment.filter(({ work }) => {
    const submission = submissionOf(work)
    return submission && submission.status !== "Not started"
  })

  const isoOf = (date: Date) =>
    new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/London", year: "numeric", month: "2-digit", day: "2-digit" }).format(date)
  const todayIso = isoOf(new Date(now))
  const agenda = Array.from({ length: 7 }, (_, index) => {
    const date = new Date(now)
    const mondayOffset = (date.getDay() + 6) % 7
    date.setDate(date.getDate() - mondayOffset + index)
    const iso = isoOf(date)
    const label = weekdayName(`${iso}T12:00:00Z`)
    const items = withAssessment.filter(
      ({ work }) =>
        formatDay(work.dueAt) === formatDay(`${iso}T12:00:00Z`) ||
        student.plans.some((plan) => plan.assignmentId === work.id && plan.day === days[index]),
    )
    return { iso, label, items, day: days[index], today: iso === todayIso, date: Number(iso.slice(8, 10)) }
  })

  const headline = late.length
    ? "Let's catch up"
    : due.length
      ? `${due.length} ${due.length === 1 ? "task" : "tasks"} this week`
      : "All caught up!"
  const adapted = adaptivePlan(student.data, studentId, person.schoolId, person.classId)
  const subline = late.length
    ? "Late work still counts. Start with the oldest one."
    : due.length
      ? "Bismillah. A little each day keeps your streak shining."
      : adapted.weakSubjects.length
        ? adapted.detail
        : "MashaAllah. Try the Learn tab for extra practice."

  return (
    <div className="flex flex-col gap-5">
      <section className="relative overflow-hidden rounded-2xl bg-cobalt-deep p-5 text-white elevation">
        <div aria-hidden className="pattern-girih absolute inset-0" />
        <EightStar className="absolute -top-10 -right-10 size-36 text-white/10" />
        <div className="relative flex flex-col gap-4">
          <div>
            <p className="font-heading text-2xl leading-tight">{headline}</p>
            <p className="mt-1 text-sm text-white/80">{subline}</p>
          </div>
          <div className="grid grid-cols-3 gap-2">
            <Counter label="Late" value={late.length} tone="bg-coral text-white" onClick={() => setTab("todo")} />
            <Counter label="This week" value={due.length} tone="bg-saffron text-cobalt-deep" onClick={() => setTab("todo")} />
            <Counter label="Done" value={done.length} tone="bg-white/15 text-white ring-1 ring-white/25" onClick={() => setTab("done")} />
          </div>
        </div>
      </section>

      <Tabs value={tab} onValueChange={setTab}>
        <TabsList className="h-12! w-full rounded-full! bg-card! p-1! elevation sm:w-fit">
          <TabsTrigger value="todo" className={triggerClass}>
            <ListTodoIcon data-icon="inline-start" />
            To do
            <span className="rounded-full bg-black/10 px-1.5 text-[11px] tabular-nums">{openWork.length}</span>
          </TabsTrigger>
          <TabsTrigger value="done" className={triggerClass}>
            <CircleCheckIcon data-icon="inline-start" />
            Done
            <span className="rounded-full bg-black/10 px-1.5 text-[11px] tabular-nums">{done.length}</span>
          </TabsTrigger>
          <TabsTrigger value="agenda" className={triggerClass}>
            <CalendarRangeIcon data-icon="inline-start" />
            My week
          </TabsTrigger>
        </TabsList>

        <TabsContent value="todo" className="flex flex-col gap-6 pt-4 text-base">
          {openWork.length === 0 ? (
            <Empty icon={<EightStar className="size-10 text-saffron" />} title="Nothing to do right now" text="Try the Learn tab for extra practice." />
          ) : null}
          {late.length ? (
            <Group title="Late" count={late.length} icon={AlarmClockIcon} tone="bg-coral/10 text-coral">
              {late.map(({ work, assessment }) => card(work, assessment))}
            </Group>
          ) : null}
          {due.length ? (
            <Group title="Due this week" count={due.length} icon={ClockIcon} tone="bg-saffron-soft text-saffron-ink">
              {due.map(({ work, assessment }) => card(work, assessment))}
            </Group>
          ) : null}
          {later.length ? (
            <Group title="Later" count={later.length} icon={CalendarDaysIcon} tone="bg-plum/10 text-plum">
              {later.map(({ work, assessment }) => card(work, assessment))}
            </Group>
          ) : null}
        </TabsContent>

        <TabsContent value="done" className="flex flex-col gap-4 pt-4 text-base">
          {done.length === 0 ? (
            <Empty icon={<CircleCheckIcon className="size-10 text-cobalt" />} title="Nothing handed in yet" text="Finished work shows up here with your results." />
          ) : (
            <div className="grid gap-3 lg:grid-cols-2">
              {done.map(({ work, assessment }) => {
                const submission = submissionOf(work)
                const { subject, topic } = where(assessment)
                const returned = submission?.status === "Returned"
                return (
                  <article key={work.id} className="student-rise flex flex-col gap-4 rounded-2xl border border-border/70 bg-card p-5 elevation">
                    <div className="flex items-start gap-3">
                      <span className={`inline-flex size-11 shrink-0 items-center justify-center rounded-full ${returned ? "bg-saffron text-cobalt-deep" : "bg-cobalt text-white"}`}>
                        {returned ? <EightStar className="size-6" /> : <CircleCheckIcon className="size-6" aria-hidden />}
                      </span>
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5">
                          {subject ? <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${subjectTone(subject)}`}>{subject}</span> : null}
                          {topic ? <span className="text-xs text-muted-foreground">{topic}</span> : null}
                        </div>
                        <h3 className="mt-1.5 font-heading text-xl leading-tight">{assessment.title}</h3>
                      </div>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className={`rounded-full px-3 py-1.5 text-sm font-semibold ${returned ? "bg-cobalt/10 text-cobalt" : "bg-saffron-soft text-saffron-ink"}`}>
                        {returned ? "Returned" : "Waiting for your teacher"}
                      </span>
                    </div>
                    <DueBlock dueAt={work.dueAt} now={now} done />
                    {submission ? (
                      <CardAction href={`/student/do/${submission.id}/result`} variant="outline">
                        See result
                      </CardAction>
                    ) : null}
                  </article>
                )
              })}
            </div>
          )}
        </TabsContent>

        <TabsContent value="agenda" className="flex flex-col gap-4 pt-4 text-base">
          <div className="grid grid-cols-7 gap-1.5 rounded-2xl border border-border/70 bg-card p-2 elevation">
            {agenda.map((day) => (
              <div
                key={day.iso}
                className={`flex flex-col items-center gap-1 rounded-xl py-2 ${day.today ? "bg-cobalt text-white" : ""}`}
              >
                <span className={`text-[11px] font-semibold uppercase ${day.today ? "text-white/85" : "text-muted-foreground"}`}>{day.day}</span>
                <span className="font-heading text-lg leading-none tabular-nums">{day.date}</span>
                <span className="flex h-1.5 gap-0.5" aria-hidden>
                  {day.items.slice(0, 3).map(({ work }) => (
                    <span key={work.id} className={`size-1.5 rounded-full ${day.today ? "bg-saffron" : "bg-cobalt"}`} />
                  ))}
                </span>
              </div>
            ))}
          </div>
          <ol className="flex flex-col gap-3">
            {agenda.map((day) => (
              <li key={day.iso} className="grid grid-cols-[3.25rem_minmax(0,1fr)] gap-3">
                <div className={`flex h-14 flex-col items-center justify-center rounded-xl ${day.today ? "bg-cobalt text-white" : "bg-card text-foreground elevation"}`}>
                  <span className={`text-[10px] font-semibold uppercase ${day.today ? "text-white/85" : "text-muted-foreground"}`}>{day.day}</span>
                  <span className="font-heading text-lg leading-none tabular-nums">{day.date}</span>
                </div>
                <div className="flex min-w-0 flex-col gap-2">
                  <p className="flex items-center gap-2 pt-1 text-sm font-semibold">
                    {day.label}
                    {day.today ? <span className="rounded-full bg-saffron-soft px-2 py-0.5 text-[11px] font-semibold text-saffron-ink">Today</span> : null}
                  </p>
                  {day.items.length === 0 ? (
                    <p className="inline-flex items-center gap-1.5 text-sm text-muted-foreground">
                      <MoonStarIcon className="size-4 text-saffron" aria-hidden />
                      Free day
                    </p>
                  ) : (
                    day.items.map(({ work, assessment }) => {
                      const { subject } = where(assessment)
                      return (
                        <div key={work.id} className="flex items-center justify-between gap-3 rounded-xl border border-border/70 bg-card p-3 elevation">
                          <div className="flex min-w-0 items-center gap-3">
                            <span className={`inline-flex size-9 shrink-0 items-center justify-center rounded-lg ${subject ? subjectTone(subject) : "bg-cobalt/10 text-cobalt"}`}>
                              <ListTodoIcon className="size-4" aria-hidden />
                            </span>
                            <div className="min-w-0">
                              <p className="truncate font-semibold">{assessment.title}</p>
                              <p className="text-xs text-muted-foreground">{subject ?? assessment.kind}</p>
                            </div>
                          </div>
                          <Select
                            items={days.map((name) => ({ label: name, value: name }))}
                            value={student.plans.find((plan) => plan.assignmentId === work.id)?.day ?? day.day}
                            onValueChange={(value) => value && student.planWork(work.id, value)}
                          >
                            <SelectTrigger className="h-10 w-24 shrink-0" aria-label={`Plan ${assessment.title} for`}>
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              {days.map((name) => (
                                <SelectItem key={name} value={name}>
                                  {name}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </div>
                      )
                    })
                  )}
                </div>
              </li>
            ))}
          </ol>
        </TabsContent>
      </Tabs>
    </div>
  )
}

function Counter({ label, value, tone, onClick }: { label: string; value: number; tone: string; onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} className={`student-press flex flex-col items-start rounded-xl px-3 py-2.5 text-left ${tone}`}>
      <span className="font-heading text-2xl leading-none tabular-nums">{value}</span>
      <span className="mt-1 text-xs font-semibold opacity-90">{label}</span>
    </button>
  )
}

function Group({
  title,
  count,
  icon: Icon,
  tone,
  children,
}: {
  title: string
  count: number
  icon: React.ComponentType<{ className?: string }>
  tone: string
  children: React.ReactNode
}) {
  return (
    <section className="flex flex-col gap-3">
      <h2 className="flex items-center gap-2 text-base! font-semibold">
        <span className={`inline-flex size-8 items-center justify-center rounded-lg ${tone}`}>
          <Icon className="size-4" />
        </span>
        {title}
        <span className="rounded-full bg-muted px-2 py-0.5 text-xs text-secondary-foreground tabular-nums">{count}</span>
      </h2>
      <div className="grid gap-3 lg:grid-cols-2">{children}</div>
    </section>
  )
}

function Empty({ icon, title, text }: { icon: React.ReactNode; title: string; text: string }) {
  return (
    <div className="flex flex-col items-center gap-2 rounded-2xl border border-dashed border-border bg-card/70 px-6 py-10 text-center">
      {icon}
      <p className="font-heading text-xl">{title}</p>
      <p className="max-w-xs text-sm text-muted-foreground">{text}</p>
    </div>
  )
}
