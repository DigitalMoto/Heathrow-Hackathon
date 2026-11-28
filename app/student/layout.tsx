"use client"

import { usePathname, useRouter } from "next/navigation"
import { useEffect } from "react"

import { StudentFrame } from "@/components/student/shell"
import { StudentProvider } from "@/lib/student/store"
import { useTeacher } from "@/lib/teacher/store"

function Gate({ children }: { children: React.ReactNode }) {
  const pathname = usePathname()
  const router = useRouter()
  const teacher = useTeacher()
  const login = pathname === "/student/login"

  useEffect(() => {
    if (teacher.session && !login) router.replace("/teacher")
  }, [login, router, teacher.session])

  if (teacher.session && !login) return null
  if (login) return children
  return <StudentFrame>{children}</StudentFrame>
}

export default function StudentLayout({ children }: { children: React.ReactNode }) {
  return (
    <StudentProvider>
      <Gate>{children}</Gate>
    </StudentProvider>
  )
}
