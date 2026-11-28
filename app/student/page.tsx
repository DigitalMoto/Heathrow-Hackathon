import Link from "next/link"

import { StudentHomeContent } from "@/app/student/home-content"
import { readStudentSession } from "@/lib/auth/session"
import { Card, CardContent } from "@/components/ui/card"

export default async function StudentHomePage() {
  const session = await readStudentSession()

  if (!session) {
    return (
      <main className="mx-auto flex w-full max-w-lg flex-col gap-4 px-4 py-8">
        <Card>
          <CardContent className="pt-6 text-sm">
            <p>
              <Link href="/student/login" className="underline">
                Sign in
              </Link>{" "}
              to see your work and Next up.
            </p>
          </CardContent>
        </Card>
      </main>
    )
  }

  return <StudentHomeContent />
}