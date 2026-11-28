"use client"

import Link from "next/link"
import { usePathname, useRouter } from "next/navigation"
import { useEffect, useState, useSyncExternalStore } from "react"
import { BellIcon, BookOpenIcon, HouseIcon, LayoutGridIcon, TrophyIcon, UserIcon } from "lucide-react"

import { firstName } from "@/lib/student/engine"
import { useStudent } from "@/lib/student/store"

const tabs = [
  { href: "/student", label: "Home", icon: HouseIcon },
  { href: "/student/work", label: "Work", icon: BookOpenIcon },
  { href: "/student/curriculum", label: "Curriculum", icon: LayoutGridIcon },
  { href: "/student/boards", label: "Boards", icon: TrophyIcon },
  { href: "/student/me", label: "Me", icon: UserIcon },
]

function titleFor(pathname: string, name: string) {
  if (pathname === "/student") return `Assalamu alaikum, ${firstName(name)}`
  if (pathname.startsWith("/student/work")) return "Work"
  if (pathname.startsWith("/student/curriculum")) return "Curriculum"
  if (pathname.startsWith("/student/topics")) return "Topic"
  if (pathname.startsWith("/student/subtopics")) return "Subtopic"
  if (pathname.startsWith("/student/lessons")) return "Lesson"
  if (pathname.startsWith("/student/boards")) return "Boards"
  if (pathname.startsWith("/student/me/progress")) return "Progress"
  if (pathname.startsWith("/student/me/achievements")) return "Achievements"
  if (pathname.startsWith("/student/me/settings")) return "Settings"
  if (pathname.startsWith("/student/me")) return "Me"
  if (pathname.startsWith("/student/notifications")) return "Notifications"
  if (pathname.includes("/result")) return "Result"
  return "Sabaq"
}

function subscribeOnline(onStoreChange: () => void) {
  window.addEventListener("online", onStoreChange)
  window.addEventListener("offline", onStoreChange)
  return () => {
    window.removeEventListener("online", onStoreChange)
    window.removeEventListener("offline", onStoreChange)
  }
}

export function StudentFrame({ children }: { children: React.ReactNode }) {
  const student = useStudent()
  const pathname = usePathname()
  const router = useRouter()
  const online = useSyncExternalStore(subscribeOnline, () => navigator.onLine, () => true)
  const [now] = useState(() => Date.now())
  const person = student.data.students.find((item) => item.id === student.session?.studentId)
  const young = person?.ageBand === "A"
  const unread = student.notes.filter((item) => !item.read).length
  const due = student.data.assignments.filter((work) => {
    if (!person || !work.studentIds.includes(person.id)) return false
    const end = new Date(work.dueAt).getTime()
    const week = 7 * 24 * 60 * 60 * 1000
    const submission = student.data.submissions.find((item) => item.assignmentId === work.id && item.studentId === person.id)
    return end < now + week && (!submission || submission.status === "Not started")
  }).length

  useEffect(() => {
    if (!student.session) router.replace("/student/login")
  }, [router, student.session])

  useEffect(() => {
    if (process.env.NODE_ENV === "production" && "serviceWorker" in navigator) {
      void navigator.serviceWorker.register("/sw.js")
    }
  }, [])

  if (!person || !student.session) return null
  if (!online) {
    return (
      <main className="flex min-h-svh flex-col items-start justify-center gap-4 px-4">
        <h1 className="text-xl font-medium">You are offline</h1>
        <p className="text-base">You are offline. Sabaq needs the internet to show your work.</p>
        <button className="h-12 underline" onClick={() => window.location.reload()}>Try again</button>
      </main>
    )
  }

  return (
    <div
      className={`student-app min-h-svh bg-background ${young ? "text-lg" : "text-base"}`}
      data-motion={student.profile.motion.toLowerCase()}
      data-young={young ? "true" : "false"}
    >
      <div className="min-h-svh lg:pl-[88px]">
        <header className="fixed inset-x-0 top-0 z-20 flex h-14 items-center gap-3 border-b bg-background px-4 lg:left-[88px]">
          <h1 className="min-w-0 flex-1 truncate text-base font-medium">{titleFor(pathname, person.displayName)}</h1>
          <Link href="/student/notifications" className="relative inline-flex size-12 items-center justify-center" aria-label="Notifications">
            <BellIcon className="size-5" />
            {unread > 0 ? (
              <span className="absolute top-1.5 right-1.5 flex h-4 min-w-4 items-center justify-center bg-primary px-1 text-[10px] text-primary-foreground tabular-nums">
                {unread}
              </span>
            ) : null}
          </Link>
        </header>
        <nav
          aria-label="Student"
          className="fixed inset-x-0 bottom-0 z-20 flex h-16 border-t border-border bg-card/50 pb-[env(safe-area-inset-bottom)] lg:inset-y-0 lg:right-auto lg:h-auto lg:w-[88px] lg:flex-col lg:border-t-0 lg:border-r lg:py-2"
        >
          {tabs.map((tab) => {
            const active = tab.href === "/student" ? pathname === "/student" : pathname.startsWith(tab.href)
            const Icon = tab.icon
            const count = tab.href === "/student/work" ? due : 0
            return (
              <Link
                key={tab.href}
                href={tab.href}
                data-active={active ? "true" : undefined}
                className={`student-press flex min-h-12 flex-1 flex-col items-center justify-center gap-1 text-[11px] leading-none lg:h-16 lg:w-full lg:flex-none ${young ? "min-h-14" : ""} ${active ? "bg-background text-foreground" : "text-secondary-foreground"}`}
              >
                <Icon className="size-5" />
                <span className="flex items-center gap-1 whitespace-nowrap">
                  {tab.label}
                  {count > 0 ? (
                    <span className="inline-flex h-4 min-w-4 items-center justify-center bg-primary px-1 text-[10px] text-primary-foreground tabular-nums">
                      {count}
                      <span className="sr-only"> due</span>
                    </span>
                  ) : null}
                </span>
              </Link>
            )
          })}
        </nav>
        <main className="mx-auto flex w-full max-w-[960px] flex-1 flex-col gap-4 px-4 pt-16 pb-20 lg:pb-6">{children}</main>
      </div>
    </div>
  )
}
