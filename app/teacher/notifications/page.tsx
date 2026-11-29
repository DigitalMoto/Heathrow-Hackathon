"use client"

import Link from "next/link"

import { EmptyState } from "@/components/teacher/states"
import { Button } from "@/components/ui/button"
import { formatWhen } from "@/lib/teacher/format"
import { useTeacher } from "@/lib/teacher/store"

export default function NotificationsPage() {
  const teacher = useTeacher()
  const notes = teacher.data.notifications.filter((item) => item.staffId === teacher.staff?.id)
  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between gap-3">
        <h1 className="font-heading text-[1.75rem] leading-none">Notifications</h1>
        <Button variant="outline" className="h-11" onClick={() => teacher.markAllNotifications()}>Mark all as read</Button>
      </div>
      {notes.length === 0 ? <EmptyState title="You are all caught up." /> : (
        <div className="flex flex-col gap-2">
          {notes.map((item) => (
            <Link
              key={item.id}
              href={item.href}
              className="pressable card-interactive flex flex-col gap-0.5 rounded-xl border border-transparent bg-card p-3 elevation"
              onClick={() => teacher.markNotification(item.id)}
            >
              <span className={item.read ? "text-sm text-muted-foreground" : "text-sm font-medium"}>{item.text}</span>
              <p className="mt-1 font-sans text-xs text-muted-foreground">{formatWhen(item.at)}{item.read ? "" : " · Unread"}{item.email ? " · Email" : ""}</p>
            </Link>
          ))}
        </div>
      )}
    </div>
  )
}
