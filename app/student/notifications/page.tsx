"use client"

import { CheckCheckIcon } from "lucide-react"

import { StudyCard } from "@/components/student/bits"
import { Button } from "@/components/ui/button"
import { formatWhen } from "@/lib/teacher/format"
import { useStudent } from "@/lib/student/store"

export default function NotificationsPage() {
  const student = useStudent()
  return (
    <div className="flex max-w-lg flex-col gap-3">
      <Button variant="outline" className="h-12 w-fit" onClick={() => student.markAll()}>
        <CheckCheckIcon data-icon="inline-start" />
        Mark all read
      </Button>
      {student.notes.length === 0 ? <p>No notifications.</p> : null}
      {student.notes.length ? <div className="flex flex-col gap-3">{student.notes.map((note) => (
        <StudyCard
          key={note.id}
          href={note.href}
          onClick={() => student.markRead(note.id)}
          sentence
          title={note.text}
          label="When"
          value={formatWhen(note.at)}
          status={note.read ? undefined : "New"}
        />
      ))}</div> : null}
    </div>
  )
}
