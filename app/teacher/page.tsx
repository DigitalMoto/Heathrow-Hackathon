"use client"

import Link from "next/link"
import { useState } from "react"

import { Pill } from "@/components/meta"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader } from "@/components/ui/card"
import { Switch } from "@/components/ui/switch"
import { formatDay } from "@/lib/teacher/format"
import { subtopicPath } from "@/lib/teacher/read"
import { useTeacher } from "@/lib/teacher/store"

export default function DashboardPage() {
  const teacher = useTeacher()
  const [allClasses, setAllClasses] = useState(false)
  const staff = teacher.staff
  const classIds = new Set(
    (staff?.role === "SchoolAdmin" && allClasses ? teacher.allClasses : teacher.myClasses).map((item) => item.id),
  )
  const assignments = teacher.data.assignments.filter((item) => classIds.has(item.classId))
  const waiting = teacher.data.submissions.filter(
    (item) => item.status === "Handed in" && assignments.some((work) => work.id === item.assignmentId),
  )
  const recordings = teacher.data.recordings.filter((item) => classIds.has(item.classId) && !item.returned && !item.deleted)
  const focus = teacher.data.focus.filter((item) => item.status === "Open" && classIds.has(item.classId))

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-end justify-between gap-3">
        <h1 className="font-heading text-[1.75rem] leading-none">Dashboard</h1>
        {staff?.role === "SchoolAdmin" ? (
          <label className="flex items-center gap-2 font-sans text-sm text-secondary-foreground">
            <Switch checked={allClasses} onCheckedChange={setAllClasses} />
            All classes
          </label>
        ) : null}
      </div>
      <div className="grid gap-3 lg:grid-cols-2">
        <Card className="text-base">
          <CardHeader>
            <SectionLabel>To mark</SectionLabel>
          </CardHeader>
          <CardContent className="flex flex-col gap-5">
            {waiting.length === 0 ? <p className="font-sans text-sm text-secondary-foreground">Nothing to mark.</p> : null}
            {assignments
              .map((work) => ({
                work,
                count: waiting.filter((item) => item.assignmentId === work.id).length,
              }))
              .filter((item) => item.count > 0)
              .map((item) => (
                <div key={item.work.id} className="flex items-end justify-between gap-4">
                  <div className="min-w-0">
                    <p className="font-heading text-2xl leading-none">{teacher.data.assessments.find((assessment) => assessment.id === item.work.assessmentId)?.title}</p>
                    <p className="mt-1 font-sans text-sm text-secondary-foreground">{item.count} to mark</p>
                  </div>
                  <Button className="h-12 text-base" render={<Link href={`/teacher/marking/${item.work.id}`} />} nativeButton={false}>
                    Mark now
                  </Button>
                </div>
              ))}
          </CardContent>
        </Card>
        <Card className="text-base">
          <CardHeader>
            <SectionLabel>Recordings waiting</SectionLabel>
          </CardHeader>
          <CardContent>
            {recordings.length === 0 ? <p className="font-sans text-sm text-secondary-foreground">No recordings waiting.</p> : (
              <div>
                <p className="font-heading text-2xl leading-none tabular-nums">{recordings.length} waiting</p>
                <p className="mt-1 font-sans text-sm text-secondary-foreground">Oldest deleted in {recordings[0]?.daysLeft} days</p>
              </div>
            )}
          </CardContent>
        </Card>
        <Card className="text-base">
          <CardHeader>
            <SectionLabel>Due this week</SectionLabel>
          </CardHeader>
          <CardContent className="flex flex-col gap-5">
            {assignments.length === 0 ? <p className="font-sans text-sm text-secondary-foreground">No work due this week.</p> : null}
            {assignments.map((work) => {
              const handed = teacher.data.submissions.filter((item) => item.assignmentId === work.id && item.status !== "Not started").length
              const total = work.studentIds.length
              const room = teacher.data.classes.find((item) => item.id === work.classId)
              return (
                <div key={work.id}>
                  <p className="font-heading text-2xl leading-none">{teacher.data.assessments.find((item) => item.id === work.assessmentId)?.title}</p>
                  <p className="mt-1 font-sans text-sm text-secondary-foreground">{room?.name} · due {formatDay(work.dueAt)} · {handed} of {total} handed in</p>
                </div>
              )
            })}
          </CardContent>
        </Card>
        <Card className="text-base">
          <CardHeader>
            <SectionLabel>Focus points</SectionLabel>
          </CardHeader>
          <CardContent className="flex flex-col gap-5">
            {focus.length === 0 ? <p className="font-sans text-sm text-secondary-foreground">No open focus points.</p> : null}
            {focus.map((item) => {
              const path = subtopicPath(teacher.data, item.subtopicId)
              const room = teacher.data.classes.find((entry) => entry.id === item.classId)
              return (
                <div key={item.id} className="flex items-end justify-between gap-4">
                  <div className="min-w-0">
                    <p className="font-heading text-2xl leading-none">{path.subtopic?.name}</p>
                    <div className="mt-2 flex flex-wrap items-center gap-2">
                      <Pill>{item.kind === "Class" ? "Reteach?" : item.kind}</Pill>
                      {room?.name ? <span className="font-sans text-sm text-secondary-foreground">{room.name}</span> : null}
                    </div>
                  </div>
                  <Button variant="outline" className="h-12 text-base" render={<Link href={`/teacher/classes/${item.classId}?tab=heatmap`} />} nativeButton={false}>Open</Button>
                </div>
              )
            })}
          </CardContent>
        </Card>
        <Card className="text-base lg:col-span-2">
          <CardHeader>
            <SectionLabel>Class goals</SectionLabel>
          </CardHeader>
          <CardContent className="flex flex-col gap-5">
            {(staff?.role === "SchoolAdmin" && allClasses ? teacher.allClasses : teacher.myClasses).map((room) => {
              const board = teacher.data.boards.find((item) => item.classId === room.id)
              const students = activeStudentsSafe(teacher, room.id)
              const target = (board?.goalPerStudent ?? 100) * Math.max(students.length, 1)
              const earned = Object.values(board?.weeklyXp ?? {}).reduce((sum, value) => sum + value, 0)
              const filled = Math.round((earned / target) * 36)
              return (
                <div key={room.id} className="flex flex-col gap-3">
                  <div>
                    <p className="font-heading text-2xl leading-none">{room.name}</p>
                    <p className="mt-1 font-sans text-sm text-secondary-foreground tabular-nums">{earned} of {target} XP</p>
                  </div>
                  <div className="grid w-fit grid-cols-12 gap-0.5">
                    {Array.from({ length: 36 }, (_, index) => (
                      <span key={index} className={index < filled ? "size-3 bg-accent transition-colors duration-200 ease-(--ease-out)" : "size-3 bg-muted transition-colors duration-200 ease-(--ease-out)"} />
                    ))}
                  </div>
                </div>
              )
            })}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}

function SectionLabel({ children }: { children: React.ReactNode }) {
  return <p className="font-sans text-sm text-muted-foreground">{children}</p>
}

function activeStudentsSafe(teacher: ReturnType<typeof useTeacher>, classId: string) {
  return teacher.data.students.filter((item) => item.classId === classId && item.status !== "Archived")
}
