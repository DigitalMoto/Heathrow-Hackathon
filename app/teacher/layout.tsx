"use client"

import { usePathname, useRouter } from "next/navigation"
import { useEffect } from "react"

import { TeacherShell } from "@/components/teacher/shell"
import { LoadingState } from "@/components/teacher/states"
import { useTeacher } from "@/lib/teacher/store"

export default function TeacherLayout({ children }: { children: React.ReactNode }) {
  const teacher = useTeacher()
  const router = useRouter()
  const pathname = usePathname()

  useEffect(() => {
    if (!teacher.ready || teacher.session) return
    router.replace(`/login?next=${encodeURIComponent(pathname)}`)
  }, [pathname, router, teacher.ready, teacher.session])

  if (!teacher.ready || !teacher.session || !teacher.staff) {
    return (
      <div className="p-6">
        <LoadingState />
      </div>
    )
  }

  return <TeacherShell>{children}</TeacherShell>
}
