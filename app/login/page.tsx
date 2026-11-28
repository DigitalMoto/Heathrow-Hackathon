"use client"

import Link from "next/link"
import { useRouter, useSearchParams } from "next/navigation"
import { Suspense, useState } from "react"

import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { useTeacher } from "@/lib/teacher/store"

function SignInForm() {
  const teacher = useTeacher()
  const router = useRouter()
  const params = useSearchParams()
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [error, setError] = useState<string | null>(null)

  return (
    <main className="mx-auto flex min-h-svh w-full max-w-md flex-col justify-center gap-6 px-4">
      <Card>
        <CardHeader>
          <CardTitle>Sign in to Sabaq</CardTitle>
        </CardHeader>
        <CardContent>
          <form
            className="flex flex-col gap-5"
            onSubmit={(event) => {
              event.preventDefault()
              const result = teacher.signIn(email, password)
              if (!result.ok) {
                setError(result.error)
                return
              }
              router.push(params.get("next") || "/teacher")
            }}
          >
            {teacher.notice ? <p className="text-sm">{teacher.notice}</p> : null}
            <FieldGroup>
              <Field data-invalid={error ? true : undefined}>
                <FieldLabel htmlFor="email">Email</FieldLabel>
                <Input
                  id="email"
                  type="email"
                  autoComplete="username"
                  className="h-11"
                  value={email}
                  aria-invalid={error ? true : undefined}
                  onChange={(event) => setEmail(event.target.value)}
                />
              </Field>
              <Field data-invalid={error ? true : undefined}>
                <FieldLabel htmlFor="password">Password</FieldLabel>
                <Input
                  id="password"
                  type="password"
                  autoComplete="current-password"
                  className="h-11"
                  value={password}
                  aria-invalid={error ? true : undefined}
                  onChange={(event) => setPassword(event.target.value)}
                />
                {error ? <FieldError>{error}</FieldError> : null}
                <FieldDescription>
                  Demo staff: huda@alnoor.example (head) or kamal@alnoor.example (teacher). Password sabaq.
                </FieldDescription>
              </Field>
            </FieldGroup>
            <Button type="submit" className="h-11">
              Sign in
            </Button>
          </form>
        </CardContent>
      </Card>
      <Link href="/student/login" className="text-sm underline">
        I am a student
      </Link>
    </main>
  )
}

export default function LoginPage() {
  return (
    <Suspense>
      <SignInForm />
    </Suspense>
  )
}
