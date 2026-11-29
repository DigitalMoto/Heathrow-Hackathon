"use client"

import Link from "next/link"
import { useState } from "react"
import {
  ArrowRightIcon,
  BookOpenIcon,
  CircleCheckIcon,
  ClipboardCheckIcon,
  ClipboardListIcon,
  ClockIcon,
  GraduationCapIcon,
  LayoutGridIcon,
  LibraryIcon,
  MicIcon,
  MonitorIcon,
  PlusIcon,
  SparklesIcon,
  TargetIcon,
  UsersIcon,
} from "lucide-react"

import { DashboardStudentPerformance } from "@/components/teacher/dashboard-student-performance"
import { EightStar, Mosaic } from "@/components/student/bits"
import { Button } from "@/components/ui/button"
import { Switch } from "@/components/ui/switch"
import { workHandInSummary } from "@/lib/learning/work-progress"
import { formatDay } from "@/lib/teacher/format"
import { subtopicPath } from "@/lib/teacher/read"
import { useTeacher } from "@/lib/teacher/store"
import type { Assessment, Assignment } from "@/lib/teacher/types"

const DAY = 24 * 60 * 60 * 1000

const tones = {
  ruby: { bar: "bg-ruby", icon: "bg-ruby/10 text-ruby", text: "text-ruby" },
  lapis: { bar: "bg-lapis", icon: "bg-lapis/10 text-lapis", text: "text-lapis" },
  gold: { bar: "bg-gold", icon: "bg-gold-soft text-gold-ink", text: "text-gold-ink" },
  emerald: { bar: "bg-emerald", icon: "bg-emerald/10 text-emerald", text: "text-emerald" },
  turquoise: { bar: "bg-turquoise", icon: "bg-turquoise/15 text-[#0b6f67]", text: "text-[#0b6f67]" },
} as const

function plural(count: number, word: string) {
  return `${count} ${word}${count === 1 ? "" : "s"}`
}

function joinList(items: string[]) {
  if (items.length <= 1) return items.join("")
  return `${items.slice(0, -1).join(", ")} and ${items[items.length - 1]}`
}

export default function DashboardPage() {
  const teacher = useTeacher()
  const [allClasses, setAllClasses] = useState(false)
  const [now] = useState(() => Date.now())
  const staff = teacher.staff
  const rooms = staff?.role === "SchoolAdmin" && allClasses ? teacher.allClasses : teacher.myClasses
  const classIds = new Set(rooms.map((item) => item.id))
  const assignments = teacher.data.assignments.filter((item) => classIds.has(item.classId))
  const waiting = teacher.data.submissions.filter(
    (item) => item.status === "Handed in" && assignments.some((work) => work.id === item.assignmentId),
  )
  const recordings = teacher.data.recordings.filter((item) => classIds.has(item.classId) && !item.returned && !item.deleted)
  const focus = teacher.data.focus
    .filter((item) => item.status === "Open" && classIds.has(item.classId))
    .sort((a, b) => Number(b.pinned) - Number(a.pinned))
  const staffNotes = teacher.data.notifications.filter((item) => item.staffId === staff?.id && !item.read)
  const dueThisWeek = assignments.filter((work) => {
    const due = new Date(work.dueAt).getTime()
    return due >= now && due <= now + 7 * DAY
  })
  const dueWeekHanded = dueThisWeek.reduce((sum, work) => sum + workHandInSummary(teacher.data, work, teacher.data.assessments.find((item) => item.id === work.assessmentId)).count, 0)
  const dueWeekTotal = dueThisWeek.reduce((sum, work) => sum + work.studentIds.length, 0)

  const titleOf = (assessmentId: string) => teacher.data.assessments.find((item) => item.id === assessmentId)?.title ?? "Work"
  const assessmentOf = (assessmentId: string) => teacher.data.assessments.find((item) => item.id === assessmentId)
  const exams = assignments.filter((work) => assessmentOf(work.assessmentId)?.kind === "Exam")
  const homework = assignments.filter((work) => assessmentOf(work.assessmentId)?.kind === "Homework")
  const roomName = (classId: string) => teacher.data.classes.find((item) => item.id === classId)?.name
  const toMark = assignments
    .map((work) => ({ work, count: waiting.filter((item) => item.assignmentId === work.id).length }))
    .filter((item) => item.count > 0)
  const todo = [
    waiting.length ? `${plural(waiting.length, "piece")} of work to mark` : null,
    recordings.length ? `${plural(recordings.length, "recording")} to listen to` : null,
    focus.length ? `${plural(focus.length, "focus point")} to review` : null,
  ].filter((item): item is string => Boolean(item))
  const summary = todo.length
    ? `You have ${joinList(todo)}.`
    : "You're all caught up. Set new work to keep your classes moving."
  const today = new Intl.DateTimeFormat("en-GB", { weekday: "long", day: "numeric", month: "long" }).format(now)
  const markHref = toMark[0] ? `/teacher/marking/${toMark[0].work.id}` : "/teacher/marking"

  return (
    <div className="flex flex-col gap-6">
      <section className="relative overflow-hidden rounded-2xl bg-emerald-deep text-white elevation">
        <div aria-hidden className="pattern-girih absolute inset-0" />
        <div aria-hidden className="absolute inset-0 bg-[radial-gradient(90%_120%_at_100%_0%,rgba(217,165,33,0.32),transparent_55%)]" />
        <EightStar className="absolute -top-14 -right-12 size-56 text-gold/20" />
        <div className="relative flex flex-col gap-5 p-6 lg:flex-row lg:items-end lg:justify-between">
          <div className="flex max-w-2xl flex-col gap-2">
            <p className="text-sm font-medium text-gold-soft">{today}</p>
            <h1 className="font-heading text-3xl leading-tight text-white">Assalamu alaikum{staff?.fullName ? `, ${staff.fullName}` : ""}</h1>
            <p className="text-base text-white/85">{summary}</p>
          </div>
          <div className="flex flex-col items-start gap-3 lg:items-end">
            {staff?.role === "SchoolAdmin" ? (
              <label className="flex items-center gap-2 text-sm text-white/85">
                <Switch checked={allClasses} onCheckedChange={setAllClasses} />
                All classes
              </label>
            ) : null}
            <div className="flex flex-wrap gap-2">
              <Button className="h-11 bg-none bg-gold text-emerald-deep shadow-[0_6px_16px_-6px_rgba(217,165,33,0.8)] hover:bg-[#e6b43a]" render={<Link href="/teacher/work" />} nativeButton={false}>
                <PlusIcon data-icon="inline-start" />
                Set work
              </Button>
              <Button variant="outline" className="h-11 border-white/30 bg-white/10 text-white hover:bg-white/20 hover:text-white" render={<Link href={markHref} />} nativeButton={false}>
                <ClipboardCheckIcon data-icon="inline-start" />
                Start marking
              </Button>
            </div>
          </div>
        </div>
      </section>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <ActionTile
          href={waiting.length ? markHref : "/teacher/work"}
          icon={waiting.length ? ClipboardCheckIcon : CircleCheckIcon}
          tone={waiting.length ? "ruby" : "emerald"}
          count={waiting.length}
          label="To mark"
          detail={waiting.length ? `Across ${plural(toMark.length, "piece")} of work` : "All marked. Well done."}
          cta={waiting.length ? "Start marking" : "Set new work"}
        />
        <ActionTile
          href="/teacher/recitation"
          icon={MicIcon}
          tone={recordings.length ? "lapis" : "emerald"}
          count={recordings.length}
          label="Recitations waiting"
          detail={recordings.length ? `Oldest is deleted in ${recordings[0]?.daysLeft} days` : "No recordings waiting."}
          cta={recordings.length ? "Listen now" : "Open recitation"}
        />
        <ActionTile
          href={focus[0] ? `/teacher/classes/${focus[0].classId}?tab=heatmap` : "/teacher/heatmap"}
          icon={TargetIcon}
          tone={focus.length ? "gold" : "emerald"}
          count={focus.length}
          label="Focus points"
          detail={focus.length ? "Topics the class may need to revisit" : "No topics flagged for reteaching."}
          cta={focus.length ? "Review class progress" : "Open progress tracker"}
        />
        <ActionTile
          href="/teacher/work"
          icon={ClockIcon}
          tone={dueThisWeek.length ? "turquoise" : "emerald"}
          count={dueThisWeek.length}
          label="Due this week"
          detail={dueThisWeek.length ? `${dueWeekHanded} of ${dueWeekTotal} handed in` : "No work due this week."}
          cta="See all work"
        />
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <Panel title="Needs your attention" className="lg:col-span-2">
          {toMark.length === 0 && focus.length === 0 && staffNotes.length === 0 && exams.length === 0 ? (
            <div className="flex flex-col items-center gap-3 rounded-xl bg-secondary/60 px-6 py-8 text-center">
              <EightStar className="size-10 text-gold" />
              <p className="font-heading text-xl">Nothing needs you right now</p>
              <p className="max-w-sm text-sm text-muted-foreground">Marking and reteach suggestions appear here as students hand in work.</p>
              <Button render={<Link href="/teacher/work" />} nativeButton={false}>
                <PlusIcon data-icon="inline-start" />
                Set work
              </Button>
            </div>
          ) : (
            <ul className="flex flex-col divide-y divide-border/60">
              {staffNotes.slice(0, 2).map((item) => (
                <li key={item.id} className="flex items-center justify-between gap-4 py-3 first:pt-0 last:pb-0">
                  <div className="flex min-w-0 items-center gap-3">
                    <span className={`inline-flex size-10 shrink-0 items-center justify-center rounded-xl ${tones.emerald.icon}`}>
                      <SparklesIcon className="size-5" aria-hidden />
                    </span>
                    <div className="min-w-0">
                      <p className="text-sm font-medium">{item.text}</p>
                    </div>
                  </div>
                  <Button variant="outline" className="shrink-0" render={<Link href={item.href} />} nativeButton={false}>
                    Open
                  </Button>
                </li>
              ))}
              {exams.slice(0, 1).map((work) => {
                const assessment = assessmentOf(work.assessmentId)
                const summary = workHandInSummary(teacher.data, work, assessment)
                return (
                  <li key={work.id} className="flex items-center justify-between gap-4 py-3 first:pt-0 last:pb-0">
                    <div className="flex min-w-0 items-center gap-3">
                      <span className={`inline-flex size-10 shrink-0 items-center justify-center rounded-xl ${tones.lapis.icon}`}>
                        <GraduationCapIcon className="size-5" aria-hidden />
                      </span>
                      <div className="min-w-0">
                        <p className="truncate font-semibold">{titleOf(work.assessmentId)}</p>
                        <p className="text-sm text-muted-foreground">
                          {roomName(work.classId)} · {summary.count} of {summary.total} {assessment?.paper ? "results recorded" : "handed in"}
                        </p>
                      </div>
                    </div>
                    <Button variant="outline" className="shrink-0" render={<Link href={`/teacher/work/${work.id}`} />} nativeButton={false}>
                      View exam
                    </Button>
                  </li>
                )
              })}
              {toMark.slice(0, 4).map((item) => (
                <li key={item.work.id} className="flex items-center justify-between gap-4 py-3 first:pt-0 last:pb-0">
                  <div className="flex min-w-0 items-center gap-3">
                    <span className={`inline-flex size-10 shrink-0 items-center justify-center rounded-xl ${tones.ruby.icon}`}>
                      <ClipboardCheckIcon className="size-5" aria-hidden />
                    </span>
                    <div className="min-w-0">
                      <p className="truncate font-semibold">{titleOf(item.work.assessmentId)}</p>
                      <p className="text-sm text-muted-foreground">
                        {roomName(item.work.classId)} · {plural(item.count, "submission")} to mark
                      </p>
                    </div>
                  </div>
                  <Button className="shrink-0" render={<Link href={`/teacher/marking/${item.work.id}`} />} nativeButton={false}>
                    Mark now
                  </Button>
                </li>
              ))}
              {focus.slice(0, 3).map((item) => {
                const path = subtopicPath(teacher.data, item.subtopicId)
                return (
                  <li key={item.id} className="flex items-center justify-between gap-4 py-3 first:pt-0 last:pb-0">
                    <div className="flex min-w-0 items-center gap-3">
                      <span className={`inline-flex size-10 shrink-0 items-center justify-center rounded-xl ${tones.gold.icon}`}>
                        <TargetIcon className="size-5" aria-hidden />
                      </span>
                      <div className="min-w-0">
                        <p className="truncate font-semibold">{path.subtopic?.name}</p>
                        <p className="text-sm text-muted-foreground">
                          {item.kind === "Class" ? "Reteach?" : item.kind} · {roomName(item.classId)}
                        </p>
                      </div>
                    </div>
                    <Button variant="outline" className="shrink-0" render={<Link href={`/teacher/classes/${item.classId}?tab=heatmap`} />} nativeButton={false}>
                      See progress
                    </Button>
                  </li>
                )
              })}
            </ul>
          )}
          {toMark.length > 4 || focus.length > 3 ? (
            <div className="flex flex-wrap gap-2 border-t border-border/60 pt-3">
              {toMark.length > 4 ? (
                <Button variant="ghost" render={<Link href="/teacher/marking" />} nativeButton={false}>
                  See all {toMark.length} pieces to mark
                  <ArrowRightIcon data-icon="inline-end" />
                </Button>
              ) : null}
              {focus.length > 3 ? (
                <Button variant="ghost" render={<Link href="/teacher/heatmap" />} nativeButton={false}>
                  See all {focus.length} focus points
                  <ArrowRightIcon data-icon="inline-end" />
                </Button>
              ) : null}
            </div>
          ) : null}
        </Panel>

        <Panel title="Quick actions">
          <div className="grid grid-cols-2 gap-2">
            {[
              { href: "/teacher/work", label: "Set work", icon: PlusIcon, tone: tones.emerald.icon },
              { href: "/teacher/assessments", label: "Assessments", icon: ClipboardListIcon, tone: tones.lapis.icon },
              { href: "/teacher/questions", label: "Question bank", icon: LibraryIcon, tone: tones.gold.icon },
              { href: "/teacher/lessons", label: "Lessons", icon: BookOpenIcon, tone: tones.turquoise.icon },
              { href: "/teacher/heatmap", label: "Progress tracker", icon: LayoutGridIcon, tone: tones.ruby.icon },
              { href: "/teacher/classes", label: "Classes", icon: UsersIcon, tone: tones.emerald.icon },
            ].map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="group flex flex-col items-start gap-2.5 rounded-xl border border-border/70 bg-card p-3 transition-[translate,box-shadow,border-color] duration-200 hover:-translate-y-0.5 hover:border-emerald/30 hover:shadow-[0_10px_22px_-12px_rgba(7,70,58,0.45)]"
              >
                <span className={`inline-flex size-9 items-center justify-center rounded-lg ${item.tone}`}>
                  <item.icon className="size-[18px]" aria-hidden />
                </span>
                <span className="text-sm font-semibold group-hover:text-emerald">{item.label}</span>
              </Link>
            ))}
          </div>
        </Panel>
      </div>

      <Panel
        title="Work set"
        action={
          <Button variant="outline" render={<Link href="/teacher/work" />} nativeButton={false}>
            <PlusIcon data-icon="inline-start" />
            New work
          </Button>
        }
      >
        {assignments.length === 0 ? (
          <p className="text-sm text-muted-foreground">No work set yet. Set a quiz or recitation for a class to see hand-ins here.</p>
        ) : (
          <div className="flex flex-col gap-6">
            {exams.length ? (
              <WorkGroup title="Exams" icon={GraduationCapIcon} work={exams} now={now} titleOf={titleOf} roomName={roomName} assessmentOf={assessmentOf} data={teacher.data} />
            ) : null}
            {homework.length ? (
              <WorkGroup title="Homework" icon={BookOpenIcon} work={homework} now={now} titleOf={titleOf} roomName={roomName} assessmentOf={assessmentOf} data={teacher.data} />
            ) : null}
          </div>
        )}
      </Panel>

      <Panel
        title="How your students are doing"
        action={
          rooms.length === 1 ? (
            <Button
              variant="outline"
              render={<Link href={`/teacher/classes/${rooms[0].id}?tab=students`} />}
              nativeButton={false}
            >
              Class roster
            </Button>
          ) : (
            <Button variant="outline" render={<Link href="/teacher/classes" />} nativeButton={false}>
              All classes
            </Button>
          )
        }
      >
        <DashboardStudentPerformance
          data={teacher.data}
          rooms={rooms}
          schoolId={staff?.schoolId ?? ""}
        />
      </Panel>

      <Panel title="Class goals this week">
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {rooms.map((room) => {
            const board = teacher.data.boards.find((item) => item.classId === room.id)
            const students = activeStudentsSafe(teacher, room.id)
            const target = (board?.goalPerStudent ?? 100) * Math.max(students.length, 1)
            const earned = Object.values(board?.weeklyXp ?? {}).reduce((sum, value) => sum + value, 0)
            const filled = Math.min(36, Math.round((earned / Math.max(target, 1)) * 36))
            const pct = Math.min(100, Math.round((earned / Math.max(target, 1)) * 100))
            return (
              <div key={room.id} className="flex flex-col gap-4 rounded-xl border border-border/70 p-4">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="font-heading text-xl leading-tight">{room.name}</p>
                    <p className="text-sm text-muted-foreground">{plural(students.length, "student")}</p>
                  </div>
                  <span className="rounded-full bg-gold-soft px-2.5 py-1 text-xs font-semibold text-gold-ink tabular-nums">{pct}%</span>
                </div>
                <div className="flex items-end justify-between gap-4">
                  <Mosaic lit={filled} compact />
                  <p className="text-right text-sm text-secondary-foreground tabular-nums">
                    <span className="block font-heading text-2xl text-foreground">{earned}</span>
                    of {target} XP
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <Button variant="outline" className="flex-1" render={<Link href={`/teacher/classes/${room.id}`} />} nativeButton={false}>
                    <UsersIcon data-icon="inline-start" />
                    Open class
                  </Button>
                  <Button variant="secondary" className="flex-1" render={<Link href={`/teacher/classes/${room.id}/screen`} />} nativeButton={false}>
                    <MonitorIcon data-icon="inline-start" />
                    Class screen
                  </Button>
                </div>
              </div>
            )
          })}
        </div>
      </Panel>
    </div>
  )
}

function ActionTile({
  href,
  icon: Icon,
  tone,
  count,
  label,
  detail,
  cta,
}: {
  href: string
  icon: React.ComponentType<{ className?: string }>
  tone: keyof typeof tones
  count: number
  label: string
  detail: string
  cta: string
}) {
  const palette = tones[tone]
  return (
    <Link
      href={href}
      className="group relative flex flex-col gap-4 overflow-hidden rounded-2xl border border-border/70 bg-card p-5 elevation transition-[translate,box-shadow] duration-200 hover:-translate-y-0.5 hover:shadow-[0_16px_32px_-16px_rgba(7,70,58,0.5)]"
    >
      <span aria-hidden className={`absolute inset-x-0 top-0 h-1 ${palette.bar}`} />
      <div className="flex items-start justify-between gap-3">
        <span className={`inline-flex size-11 items-center justify-center rounded-xl ${palette.icon}`}>
          <Icon className="size-5" />
        </span>
        <span className="font-heading text-4xl leading-none tabular-nums">{count}</span>
      </div>
      <div>
        <p className="font-semibold">{label}</p>
        <p className="mt-0.5 text-sm text-muted-foreground">{detail}</p>
      </div>
      <span className={`mt-auto inline-flex items-center gap-1.5 text-sm font-semibold ${palette.text}`}>
        {cta}
        <ArrowRightIcon className="size-4 transition-transform duration-200 group-hover:translate-x-0.5" aria-hidden />
      </span>
    </Link>
  )
}

function Panel({
  title,
  action,
  className,
  children,
}: {
  title: string
  action?: React.ReactNode
  className?: string
  children: React.ReactNode
}) {
  return (
    <section className={`flex flex-col gap-4 rounded-2xl border border-border/70 bg-card p-5 elevation ${className ?? ""}`}>
      <div className="flex items-center justify-between gap-3">
        <h2 className="font-heading text-lg">{title}</h2>
        {action}
      </div>
      {children}
    </section>
  )
}

function activeStudentsSafe(teacher: ReturnType<typeof useTeacher>, classId: string) {
  return teacher.data.students.filter((item) => item.classId === classId && item.status !== "Archived")
}

function WorkGroup({
  title,
  icon: Icon,
  work,
  now,
  titleOf,
  roomName,
  assessmentOf,
  data,
}: {
  title: string
  icon: React.ComponentType<{ className?: string }>
  work: Assignment[]
  now: number
  titleOf: (id: string) => string
  roomName: (classId: string) => string | undefined
  assessmentOf: (id: string) => Assessment | undefined
  data: ReturnType<typeof useTeacher>["data"]
}) {
  return (
    <div className="flex flex-col gap-3">
      <h3 className="flex items-center gap-2 text-sm font-semibold text-secondary-foreground">
        <Icon className="size-4 text-emerald" aria-hidden />
        {title}
      </h3>
      <ul className="grid gap-3 md:grid-cols-2">
        {work.map((item) => {
          const assessment = assessmentOf(item.assessmentId)
          const summary = workHandInSummary(data, item, assessment)
          const due = new Date(item.dueAt).getTime()
          const overdue = due < now
          const soon = !overdue && due - now < 7 * DAY
          const pct = summary.total ? Math.round((summary.count / summary.total) * 100) : 0
          return (
            <li key={item.id}>
              <Link
                href={`/teacher/work/${item.id}`}
                className="group flex flex-col gap-3 rounded-xl border border-border/70 p-4 transition-[translate,box-shadow,border-color] duration-200 hover:-translate-y-0.5 hover:border-emerald/30 hover:shadow-[0_10px_22px_-12px_rgba(7,70,58,0.45)]"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="truncate font-semibold group-hover:text-emerald">{titleOf(item.assessmentId)}</p>
                    <p className="text-sm text-muted-foreground">
                      {roomName(item.classId)}
                      {assessment?.paper ? " · On paper" : ""}
                    </p>
                  </div>
                  <span
                    className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-semibold ${item.status === "Closed" ? "bg-muted text-secondary-foreground" : overdue ? "bg-ruby/10 text-ruby" : soon ? "bg-gold-soft text-gold-ink" : "bg-muted text-secondary-foreground"}`}
                  >
                    {item.status === "Closed" ? "Closed" : overdue ? "Overdue" : `Due ${formatDay(item.dueAt)}`}
                  </span>
                </div>
                <div className="flex items-center gap-3">
                  <div className="h-2 flex-1 overflow-hidden rounded-full bg-muted" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-label="Progress">
                    <div className="h-full rounded-full bg-gradient-to-r from-emerald to-turquoise" style={{ width: `${Math.max(pct, 3)}%` }} />
                  </div>
                  <span className="shrink-0 text-xs font-semibold text-secondary-foreground tabular-nums">
                    {summary.count} of {summary.total} {summary.label}
                  </span>
                </div>
              </Link>
            </li>
          )
        })}
      </ul>
    </div>
  )
}
