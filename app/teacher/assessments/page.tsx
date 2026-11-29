"use client"

import Link from "next/link"

import { Button } from "@/components/ui/button"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { useTeacher } from "@/lib/teacher/store"

export default function AssessmentsPage() {
  const teacher = useTeacher()
  const rows = teacher.data.assessments.filter((item) => item.schoolId === teacher.staff?.schoolId)
  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between gap-3">
        <h1 className="font-heading text-[1.75rem] leading-none">Assessments</h1>
        <Button className="h-11" render={<Link href="/teacher/assessments/new" />} nativeButton={false}>New assessment</Button>
      </div>
      <div className="overflow-auto rounded-xl border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Title</TableHead>
              <TableHead>Kind</TableHead>
              <TableHead>Questions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.map((item) => (
              <TableRow key={item.id}>
                <TableCell><Link className="underline" href={`/teacher/assessments/${item.id}`}>{item.title}</Link></TableCell>
                <TableCell>{item.kind}</TableCell>
                <TableCell>{item.paper ? "On paper" : item.questionIds.length}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </div>
  )
}
