"use client"

import Link from "next/link"
import { useState } from "react"

import { EmptyState } from "@/components/teacher/states"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Switch } from "@/components/ui/switch"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { useTeacher } from "@/lib/teacher/store"

export default function LessonsPage() {
  const teacher = useTeacher()
  const [needsReview, setNeedsReview] = useState(false)
  const rows = teacher.data.lessons.filter((item) => item.schoolId === teacher.staff?.schoolId && !item.archived && (!needsReview || item.review.status !== "Approved"))
  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between gap-3">
        <h1 className="font-heading text-[1.75rem] leading-none">Lessons</h1>
        <Button className="h-11" render={<Link href="/teacher/lessons/new" />} nativeButton={false}>New lesson</Button>
      </div>
      <label className="flex items-center gap-2 text-sm">
        <Switch checked={needsReview} onCheckedChange={setNeedsReview} />
        Needs review
      </label>
      {rows.length === 0 ? <EmptyState title="No lessons yet." action={<Button className="h-11" render={<Link href="/teacher/lessons/new" />} nativeButton={false}>New lesson</Button>} /> : (
        <div className="overflow-auto rounded-xl border">
          <Table>
            <TableHeader><TableRow><TableHead>Title</TableHead><TableHead>Status</TableHead></TableRow></TableHeader>
            <TableBody>
              {rows.map((item) => (
                <TableRow key={item.id}>
                  <TableCell><Link className="underline" href={`/teacher/lessons/${item.id}`}>{item.title}</Link></TableCell>
                  <TableCell><Badge>{item.review.status}</Badge></TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}
    </div>
  )
}
