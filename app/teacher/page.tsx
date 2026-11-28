"use client"

import Link from "next/link"
import { useState } from "react"

import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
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
    <div className="flex flex-col gap-4">
      <div className="flex items-center gap-3">
        <h1 className="text-xl font-medium">Dashboard</h1>
        {staff?.role === "SchoolAdmin" ? (
          <label className="flex items-center gap-2 text-sm">
            <Switch checked={allClasses} onCheckedChange={setAllClasses} />
            All classes
          </label>
        ) : null}
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>To mark</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-3">
            {waiting.length === 0 ? <p className="text-sm">Nothing to mark.</p> : null}
            {assignments
              .map((work) => ({
                work,
                count: waiting.filter((item) => item.assignmentId === work.id).length,
              }))
              .filter((item) => item.count > 0)
              .map((item) => (
                <div key={item.work.id} className="flex items-center justify-between gap-3">
                  <div>
                    <p className="font-heading">{teacher.data.assessments.find((assessment) => assessment.id === item.work.assessmentId)?.title}</p>
                    <p className="text-sm text-muted-foreground">{item.count} to mark</p>
                  </div>
                  <Button className="h-11" render={<Link href={`/teacher/marking/${item.work.id}`} />} nativeButton={false}>
                    Mark now
                  </Button>
                </div>
              ))}
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Recordings waiting</CardTitle>
          </CardHeader>
          <CardContent>
            {recordings.length === 0 ? <p className="text-sm text-muted-foreground">No recordings waiting.</p> : (
              <div>
                <p className="text-xl font-medium tabular-nums">{recordings.length} waiting</p>
                <p className="text-sm text-muted-foreground">Oldest deleted in {recordings[0]?.daysLeft} days</p>
              </div>
            )}
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Due this week</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-3">
            {assignments.length === 0 ? <p className="text-sm text-muted-foreground">No work due this week.</p> : null}
            {assignments.map((work) => {
              const handed = teacher.data.submissions.filter((item) => item.assignmentId === work.id && item.status !== "Not started").length
              const total = work.studentIds.length
              const room = teacher.data.classes.find((item) => item.id === work.classId)
              return (
                <div key={work.id}>
                  <p className="font-heading">{teacher.data.assessments.find((item) => item.id === work.assessmentId)?.title}</p>
                  <p className="text-sm text-muted-foreground">{room?.name} · due {formatDay(work.dueAt)} · {handed} of {total} handed in</p>
                </div>
              )
            })}
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Focus points</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-3">
            {focus.length === 0 ? <p className="text-sm text-muted-foreground">No open focus points.</p> : null}
            {focus.map((item) => {
              const path = subtopicPath(teacher.data, item.subtopicId)
              const room = teacher.data.classes.find((entry) => entry.id === item.classId)
              return (
                <div key={item.id} className="flex items-center justify-between gap-2">
                  <div>
                    <p className="font-heading">{path.subtopic?.name}</p>
                    <p className="text-sm text-muted-foreground">{item.kind === "Class" ? "Reteach?" : item.kind} · {room?.name}</p>
                  </div>
                  <Button variant="outline" className="h-11" render={<Link href={`/teacher/classes/${item.classId}?tab=heatmap`} />} nativeButton={false}>Open</Button>
                </div>
              )
            })}
          </CardContent>
        </Card>
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Class goals</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-3 text-sm">
            {(staff?.role === "SchoolAdmin" && allClasses ? teacher.allClasses : teacher.myClasses).map((room) => {
              const board = teacher.data.boards.find((item) => item.classId === room.id)
              const students = activeStudentsSafe(teacher, room.id)
              const target = (board?.goalPerStudent ?? 100) * Math.max(students.length, 1)
              const earned = Object.values(board?.weeklyXp ?? {}).reduce((sum, value) => sum + value, 0)
              const filled = Math.round((earned / target) * 36)
              return (
                <div key={room.id} className="flex flex-col gap-2">
                  <div>
                    <p className="font-heading">{room.name}</p>
                    <p className="text-sm text-muted-foreground">{earned} of {target} XP</p>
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

function activeStudentsSafe(teacher: ReturnType<typeof useTeacher>, classId: string) {
  return teacher.data.students.filter((item) => item.classId === classId && item.status !== "Archived")
}
