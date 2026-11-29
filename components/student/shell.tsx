"use client"

import Link from "next/link"
import { usePathname, useRouter } from "next/navigation"
import { useEffect, useState, useSyncExternalStore } from "react"
import {
  BellIcon,
  BookOpenIcon,
  HouseIcon,
  LayoutGridIcon,
  TrophyIcon,
  UserIcon,
} from "lucide-react"

import { Logo } from "@/components/logo"
import { firstName } from "@/lib/student/engine"
import { useStudent } from "@/lib/student/store"

const tabs = [
  { href: "/student", label: "Home", icon: HouseIcon },
  { href: "/student/work", label: "Work", icon: BookOpenIcon },
  { href: "/student/curriculum", label: "Curriculum", icon: LayoutGridIcon },
  { href: "/student/boards", label: "Boards", icon: TrophyIcon },
  { href: "/student/me", label: "Me", icon: UserIcon },
] as const

function Count({ count }: { count: number }) {
  return (
    <span className="inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-gold px-1 text-[10px] font-semibold text-emerald-deep tabular-nums ring-2 ring-card">
      {count}
      <span className="sr-only"> due</span>
    </span>
  )
}

function DockTab({
  tab,
  active,
  count,
  young,
}: {
  tab: (typeof tabs)[number]
  active: boolean
  count: number
  young: boolean
}) {
  const Icon = tab.icon
  return (
    <Link
      href={tab.href}
      aria-label={count > 0 ? `${tab.label}, ${count} due` : tab.label}
      aria-current={active ? "page" : undefined}
      data-active={active ? "true" : undefined}
      className={`student-press relative z-10 flex h-14 flex-1 items-center justify-center transition-colors duration-200 ${active ? "text-primary-foreground" : "text-secondary-foreground"}`}
    >
      <span className="relative inline-flex">
        <Icon className={young ? "size-6" : "size-5"} />
        {count > 0 ? (
          <span className="absolute top-0 right-0 translate-x-1/2 -translate-y-1/2">
            <Count count={count} />
          </span>
        ) : null}
      </span>
      <span className="sr-only">{tab.label}</span>
    </Link>
  )
}

function titleFor(pathname: string, name: string) {
  if (pathname === "/student") return `Home · ${firstName(name)}`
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

function subscribeNever() {
  return () => {}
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
  const online = useSyncExternalStore(
    subscribeOnline,
    () => navigator.onLine,
    () => true
  )
  const [now] = useState(() => Date.now())
  const person = student.data.students.find(
    (item) => item.id === student.session?.studentId
  )
  const young = person?.ageBand === "A"
  const unread = student.notes.filter((item) => !item.read).length
  const due = student.data.assignments.filter((work) => {
    if (!person || !work.studentIds.includes(person.id)) return false
    const end = new Date(work.dueAt).getTime()
    const week = 7 * 24 * 60 * 60 * 1000
    const submission = student.data.submissions.find(
      (item) => item.assignmentId === work.id && item.studentId === person.id
    )
    return (
      end < now + week && (!submission || submission.status === "Not started")
    )
  }).length
  const activeTab = tabs.findIndex((tab) =>
    tab.href === "/student"
      ? pathname === "/student"
      : pathname.startsWith(tab.href)
  )

  // The session lives in localStorage, so the hydration render always sees none.
  // Wait until the client snapshot is in before deciding to send the student to login.
  const hydrated = useSyncExternalStore(
    subscribeNever,
    () => true,
    () => false
  )
  useEffect(() => {
    if (hydrated && !student.session) router.replace("/student/login")
  }, [hydrated, router, student.session])

  useEffect(() => {
    if (process.env.NODE_ENV === "production" && "serviceWorker" in navigator) {
      void navigator.serviceWorker.register("/sw.js")
    }
  }, [])

  if (!student.session) return null
  if (!student.ready) {
    return (
      <main className="flex min-h-svh items-center justify-center px-4">
        <p className="text-muted-foreground">Loading your Sabaq…</p>
      </main>
    )
  }
  if (!person) return null
  if (!online) {
    return (
      <main className="flex min-h-svh flex-col items-start justify-center gap-4 px-4">
        <Logo size="sm" />
        <h1 className="text-xl font-medium">You are offline</h1>
        <p className="text-base">
          You are offline. Sabaq needs the internet to show your work.
        </p>
        <button
          className="h-12 underline"
          onClick={() => window.location.reload()}
        >
          Try again
        </button>
      </main>
    )
  }

  return (
    <div
      className={`student-app min-h-svh bg-background pattern-girih-light ${young ? "text-lg" : "text-base"}`}
      data-motion={student.profile.motion.toLowerCase()}
      data-young={young ? "true" : "false"}
    >
      <div className="min-h-svh lg:pl-[88px]">
        <header className="fixed inset-x-0 top-0 z-20 flex h-14 items-center gap-3 border-b bg-background/90 px-4 backdrop-blur-md lg:left-[88px]">
          <span
            aria-hidden
            className="absolute inset-x-0 top-0 h-1 illumination"
          />
          <h1 className="min-w-0 flex-1 truncate text-lg font-medium text-emerald-deep">
            {titleFor(pathname, person.displayName)}
          </h1>
          <Link
            href="/student/notifications"
            className="relative inline-flex size-12 items-center justify-center rounded-full text-emerald-deep hover:bg-secondary"
            aria-label="Notifications"
          >
            <BellIcon className="size-5" />
            {unread > 0 ? (
              <span className="absolute top-1.5 right-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-ruby px-1 text-[10px] font-semibold text-white tabular-nums ring-2 ring-background">
                {unread}
              </span>
            ) : null}
          </Link>
        </header>
        <nav
          aria-label="Student"
          className="fixed inset-x-0 bottom-0 z-20 px-4 pb-[max(0.75rem,env(safe-area-inset-bottom))] lg:hidden"
        >
          <div className="mx-auto h-14 max-w-sm rounded-full bg-card px-1.5 elevation">
            <div className="@container relative flex h-full items-center">
              {activeTab >= 0 ? (
                <span
                  aria-hidden
                  className="dock-indicator pointer-events-none absolute top-1/2 left-0 size-11 rounded-full bg-primary shadow-[0_4px_12px_-2px_rgba(11,107,87,0.45)]"
                  style={{
                    transform: `translate3d(calc((100cqw / ${tabs.length}) * ${activeTab} + (100cqw / ${tabs.length} / 2) - 50%), -50%, 0)`,
                  }}
                />
              ) : null}
              {tabs.map((tab) => (
                <DockTab
                  key={tab.href}
                  tab={tab}
                  active={
                    tab.href === "/student"
                      ? pathname === "/student"
                      : pathname.startsWith(tab.href)
                  }
                  count={tab.href === "/student/work" ? due : 0}
                  young={young}
                />
              ))}
            </div>
          </div>
        </nav>
        <nav
          aria-label="Student"
          className="fixed inset-y-0 left-0 z-20 hidden w-[88px] flex-col items-center gap-2 border-r bg-sidebar px-2 py-4 lg:flex"
        >
          <Logo href="/student" />
          {tabs.map((tab) => {
            const active =
              tab.href === "/student"
                ? pathname === "/student"
                : pathname.startsWith(tab.href)
            const Icon = tab.icon
            const count = tab.href === "/student/work" ? due : 0
            return (
              <Link
                key={tab.href}
                href={tab.href}
                aria-label={
                  count > 0 ? `${tab.label}, ${count} due` : tab.label
                }
                data-active={active ? "true" : undefined}
                className={`student-press flex h-16 w-full flex-col items-center justify-center gap-1 rounded-xl text-[11px] leading-none hover:bg-secondary hover:text-emerald ${active ? "bg-secondary font-semibold text-emerald" : "text-secondary-foreground"}`}
              >
                <span className="relative inline-flex size-5 items-center justify-center">
                  <Icon className={`size-5 ${active ? "text-emerald" : ""}`} />
                  {count > 0 ? (
                    <span className="absolute top-0 right-0 translate-x-1/2 -translate-y-1/2">
                      <Count count={count} />
                    </span>
                  ) : null}
                </span>
                <span className="whitespace-nowrap">{tab.label}</span>
              </Link>
            )
          })}
        </nav>
        <main className="mx-auto flex w-full max-w-[960px] flex-1 flex-col gap-4 px-4 pt-16 pb-[calc(6.5rem+env(safe-area-inset-bottom))] lg:pb-6">
          {children}
        </main>
      </div>
    </div>
  )
}
