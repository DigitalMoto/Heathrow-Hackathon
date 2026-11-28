import Link from "next/link"

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"

export default function StudentLoginPage() {
  return (
    <main className="mx-auto flex min-h-svh w-full max-w-md flex-col justify-center gap-4 px-4">
      <Card>
        <CardHeader>
          <CardTitle>Student sign-in</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col gap-3 text-sm">
          <p>Students sign in with a school code, username and PIN. That app is not in this build yet.</p>
          <Link href="/login" className="underline">
            I am staff
          </Link>
        </CardContent>
      </Card>
    </main>
  )
}
