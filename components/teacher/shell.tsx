"use client"

import Link from "next/link"
import { usePathname, useRouter } from "next/navigation"
import { useEffect, useState } from "react"
import {
  ChevronRightIcon,
  ClipboardCheckIcon,
  LayoutDashboardIcon,
  LibraryIcon,
  ListChecksIcon,
  SchoolIcon,
  UsersIcon,
  type LucideIcon,
} from "lucide-react"

import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarHeader,
  SidebarInset,
  SidebarMenu,
  SidebarMenuBadge,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarMenuSub,
  SidebarMenuSubButton,
  SidebarMenuSubItem,
  SidebarProvider,
  SidebarTrigger,
  useSidebar,
} from "@/components/ui/sidebar"
import { initials } from "@/lib/teacher/format"
import { useTeacher } from "@/lib/teacher/store"

type NavItem = {
  href: string
  label: string
  icon: LucideIcon
  badge?: boolean
  children?: { href: string; label: string }[]
}

const nav: NavItem[] = [
  { href: "/teacher", label: "Dashboard", icon: LayoutDashboardIcon },
  {
    href: "/teacher/classes",
    label: "Classes",
    icon: UsersIcon,
    children: [
      { href: "/teacher/classes", label: "Classes" },
      { href: "/teacher/heatmap", label: "Heatmap" },
    ],
  },
  {
    href: "/teacher/marking",
    label: "Marking",
    icon: ListChecksIcon,
    badge: true,
    children: [
      { href: "/teacher/marking", label: "To mark" },
      { href: "/teacher/recitation", label: "Recitation" },
    ],
  },
  {
    href: "/teacher/work",
    label: "Work",
    icon: ClipboardCheckIcon,
    children: [
      { href: "/teacher/work", label: "Set work" },
      { href: "/teacher/assessments", label: "Assessments" },
    ],
  },
  {
    href: "/teacher/questions",
    label: "Content",
    icon: LibraryIcon,
    children: [
      { href: "/teacher/questions", label: "Question bank" },
      { href: "/teacher/lessons", label: "Lessons" },
      { href: "/teacher/curriculum", label: "Curriculum" },
    ],
  },
]

function pathActive(pathname: string, href: string) {
  if (href === "/teacher") return pathname === "/teacher"
  return pathname === href || pathname.startsWith(`${href}/`)
}

function TeacherNav({ waiting }: { waiting: number }) {
  const pathname = usePathname()
  const { state, isMobile } = useSidebar()
  const rail = state === "collapsed" && !isMobile
  const [openGroups, setOpenGroups] = useState<string[]>(() =>
    nav.filter((item) => item.children?.some((child) => pathActive(pathname, child.href))).map((item) => item.label),
  )

  useEffect(() => {
    const labels = nav
      .filter((item) => item.children?.some((child) => pathActive(pathname, child.href)))
      .map((item) => item.label)
    if (labels.length === 0) return
    setOpenGroups((current) => {
      const missing = labels.filter((label) => !current.includes(label))
      return missing.length === 0 ? current : [...current, ...missing]
    })
  }, [pathname])

  return (
    <SidebarMenu>
      {nav.map((item) => {
        const Icon = item.icon
        if (!item.children) {
          return (
            <SidebarMenuItem key={item.href}>
              <SidebarMenuButton
                isActive={pathActive(pathname, item.href)}
                tooltip={item.label}
                className="h-11"
                render={<Link href={item.href} />}
              >
                <Icon />
                <span>{item.label}</span>
              </SidebarMenuButton>
            </SidebarMenuItem>
          )
        }
        const groupActive = item.children.some((child) => pathActive(pathname, child.href))
        const open = openGroups.includes(item.label)
        return (
          <SidebarMenuItem key={item.label}>
            {rail ? (
              <SidebarMenuButton
                isActive={groupActive}
                tooltip={item.label}
                className="h-11"
                render={<Link href={item.href} />}
              >
                <Icon />
                <span>{item.label}</span>
              </SidebarMenuButton>
            ) : (
              <SidebarMenuButton
                isActive={groupActive}
                tooltip={item.label}
                className="h-11"
                aria-expanded={open}
                onClick={() =>
                  setOpenGroups((current) =>
                    current.includes(item.label)
                      ? current.filter((label) => label !== item.label)
                      : [...current, item.label],
                  )
                }
              >
                <Icon />
                <span>{item.label}</span>
                <ChevronRightIcon
                  className={`ml-auto transition-transform group-data-[collapsible=icon]:hidden rtl:-scale-x-100 ${open ? "rotate-90" : ""} ${item.badge && waiting > 0 ? "mr-6" : ""}`}
                />
              </SidebarMenuButton>
            )}
            {item.badge && waiting > 0 ? <SidebarMenuBadge>{waiting}</SidebarMenuBadge> : null}
            {open ? (
              <SidebarMenuSub>
                {item.children.map((child) => (
                  <SidebarMenuSubItem key={child.href}>
                    <SidebarMenuSubButton
                      isActive={pathActive(pathname, child.href)}
                      className="h-11"
                      render={<Link href={child.href} />}
                    >
                      <span>{child.label}</span>
                    </SidebarMenuSubButton>
                  </SidebarMenuSubItem>
                ))}
              </SidebarMenuSub>
            ) : null}
          </SidebarMenuItem>
        )
      })}
    </SidebarMenu>
  )
}

export function TeacherShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname()
  const router = useRouter()
  const teacher = useTeacher()
  const [wide, setWide] = useState(true)
  const staff = teacher.staff
  const waiting = teacher.data.submissions.filter((item) => item.status === "Handed in").length
  const notes = teacher.data.notifications.filter(
    (item) => item.staffId === staff?.id && !item.read,
  )
  const onClassPage = /^\/teacher\/classes\/[^/]+$/.test(pathname)
  const classItems = [
    ...(staff?.role === "SchoolAdmin"
      ? teacher.myClasses.map((item) => ({ label: `My classes: ${item.name}`, value: item.id }))
      : []),
    ...teacher.allClasses
      .filter((item) => staff?.role !== "SchoolAdmin" || !teacher.myClasses.some((mine) => mine.id === item.id))
      .map((item) => ({
        label: staff?.role === "SchoolAdmin" ? `All classes: ${item.name}` : item.name,
        value: item.id,
      })),
  ]

  useEffect(() => {
    const query = window.matchMedia("(min-width: 1024px)")
    const apply = () => setWide(query.matches)
    apply()
    query.addEventListener("change", apply)
    return () => query.removeEventListener("change", apply)
  }, [])

  if (!staff) return null

  return (
    <SidebarProvider
      open={wide}
      onOpenChange={() => undefined}
      className="teacher-shell min-h-svh"
      style={
        {
          "--sidebar-width": "240px",
          "--sidebar-width-icon": "72px",
        } as React.CSSProperties
      }
    >
      <Sidebar collapsible="icon">
        <SidebarHeader className="px-3 py-4">
          <span className="text-sm font-medium group-data-[collapsible=icon]:hidden">Sabaq</span>
        </SidebarHeader>
        <SidebarContent>
          <SidebarGroup>
            <SidebarGroupContent>
              <TeacherNav waiting={waiting} />
              <SidebarMenu>
                {staff.role === "SchoolAdmin" ? (
                  <SidebarMenuItem>
                    <SidebarMenuButton
                      isActive={pathname.startsWith("/teacher/school")}
                      tooltip="School"
                      className="h-11"
                      render={<Link href="/teacher/school" />}
                    >
                      <SchoolIcon />
                      <span>School</span>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                ) : null}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        </SidebarContent>
        <SidebarFooter className="px-3 py-3 text-xs text-muted-foreground group-data-[collapsible=icon]:hidden">
          Staff
        </SidebarFooter>
      </Sidebar>
      <SidebarInset className="min-w-0">
        {pathname !== "/teacher/recitation" ? (
          <p className="bg-muted px-4 py-2 text-xs text-muted-foreground md:hidden">
            Sabaq for staff works best on a tablet or computer.
          </p>
        ) : null}
        <header className="flex h-14 items-center gap-3 border-b px-4 print:hidden">
          <SidebarTrigger className="size-11 md:hidden" />
          <Select
            items={classItems}
            value={teacher.selectedClassId}
            onValueChange={(value) => {
              if (!value) return
              teacher.setSelectedClassId(value)
              if (onClassPage) {
                const tab = new URLSearchParams(window.location.search).get("tab")
                router.push(tab ? `/teacher/classes/${value}?tab=${tab}` : `/teacher/classes/${value}`)
              }
            }}
          >
            <SelectTrigger className="h-11 w-56" aria-label="Class">
              <SelectValue placeholder="Class" />
            </SelectTrigger>
            <SelectContent>
              <SelectGroup>
                {classItems.map((item) => (
                  <SelectItem key={item.value} value={item.value}>
                    {item.label}
                  </SelectItem>
                ))}
              </SelectGroup>
            </SelectContent>
          </Select>
          <div className="ml-auto flex items-center gap-2">
            <Button variant="ghost" className="h-11" render={<Link href="/teacher/notifications" />} nativeButton={false}>
              Notifications
              {notes.length > 0 ? <Badge>{notes.length}</Badge> : null}
            </Button>
            <DropdownMenu>
              <DropdownMenuTrigger render={<Button variant="outline" className="h-11" />}>
                <Avatar className="size-6">
                  <AvatarFallback>{initials(staff.fullName)}</AvatarFallback>
                </Avatar>
                {staff.fullName}
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuGroup>
                  <DropdownMenuItem onClick={() => teacher.signOut()}>Sign out</DropdownMenuItem>
                </DropdownMenuGroup>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </header>
        <div className="mx-auto flex w-full max-w-[1280px] flex-1 flex-col gap-6 px-4 py-6">
          {children}
        </div>
        <footer className="px-4 py-4 text-xs text-muted-foreground">
          Quran text: Tanzil Project,{" "}
          <a href="https://tanzil.net" className="underline">
            tanzil.net
          </a>
          . Licence CC BY 3.0.
        </footer>
      </SidebarInset>
    </SidebarProvider>
  )
}
