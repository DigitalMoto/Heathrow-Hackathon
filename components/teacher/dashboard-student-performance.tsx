"use client"

import Link from "next/link"

import { bandFill } from "@/lib/teacher/format"
import { dashboardStudentRows } from "@/lib/teacher/student-strengths"
import type { ClassRoom, Data } from "@/lib/teacher/types"
import { Button } from "@/components/ui/button"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"

export function DashboardStudentPerformance({
  data,
  rooms,
  schoolId,
}: {
  data: Data
  rooms: ClassRoom[]
  schoolId: string
}) {
  const classIds = rooms.map((item) => item.id)
  const rows = dashboardStudentRows(data, classIds, schoolId)
  const totalStudents = data.students.filter(
    (item) => classIds.includes(item.classId) && item.status !== "Archived",
  ).length

  if (!rows.length) {
    return (
      <p className="text-sm text-muted-foreground">
        No students in your classes yet. Add students, then set work or mark recitation to see how each child is doing.
      </p>
    )
  }

  const withData = rows.filter((item) => item.overallMastery != null)
  if (!withData.length) {
    return (
      <p className="text-sm text-muted-foreground">
        Students are in your classes, but none have mastery results yet. Hand back some work to fill this in.
      </p>
    )
  }

  return (
    <div className="flex flex-col gap-3">
      <p className="text-sm text-muted-foreground">
        Different children shine in different subjects. Open a row for the full strengths profile.
      </p>
      <div className="overflow-auto rounded-xl border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Student</TableHead>
              <TableHead>Class</TableHead>
              <TableHead>Overall</TableHead>
              <TableHead>Strong in</TableHead>
              <TableHead>Needs work</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {withData.map((item) => {
              const band = item.overallBand ?? "Not started"
              const style = bandFill[band]
              return (
                <TableRow key={item.studentId}>
                  <TableCell>
                    <Link
                      className="font-medium underline"
                      href={`/teacher/students/${item.studentId}?tab=strengths`}
                    >
                      {item.displayName}
                    </Link>
                  </TableCell>
                  <TableCell>{item.className}</TableCell>
                  <TableCell>
                    {item.overallMastery != null ? (
                      <span
                        className="inline-flex rounded-full px-2 py-0.5 text-xs font-semibold tabular-nums"
                        style={{ backgroundColor: style.fill, color: style.ink }}
                      >
                        {band} · {item.overallMastery}%
                      </span>
                    ) : (
                      "—"
                    )}
                  </TableCell>
                  <TableCell>{item.strongIn ?? "—"}</TableCell>
                  <TableCell>{item.needsWork ?? "—"}</TableCell>
                </TableRow>
              )
            })}
          </TableBody>
        </Table>
      </div>
      {totalStudents > withData.length ? (
        <Button
          variant="ghost"
          className="h-11 w-fit"
          render={
            <Link
              href={
                rooms.length === 1
                  ? `/teacher/classes/${rooms[0].id}?tab=students`
                  : "/teacher/classes"
              }
            />
          }
          nativeButton={false}
        >
          See all {totalStudents} students
        </Button>
      ) : null}
    </div>
  )
}