import Link from "next/link"

import { readStudentSession } from "@/lib/auth/session"
import { Button } from "@/components/ui/button"

export default async function StudentLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const session = await readStudentSession()

  return (
    <div className="min-h-svh bg-background">
      <header className="border-b px-4 py-3">
        <div className="mx-auto flex max-w-lg items-center justify-between gap-2">
          <Link href="/student" className="font-medium">
            Sabaq
          </Link>
          {session ? (
            <Link href="/student/work">
              <Button variant="outline" size="sm">
                My work
              </Button>
            </Link>
          ) : (
            <Link href="/student/login">
              <Button variant="outline" size="sm">
                Sign in
              </Button>
            </Link>
          )}
        </div>
      </header>
      {children}
    </div>
  )
}