"use client"

import Link from "next/link"
import { useRouter, useSearchParams } from "next/navigation"
import { Suspense, useState } from "react"

import { AuthFrame } from "@/components/auth-frame"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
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
    <AuthFrame
      title="Sign in"
      footer={
        <Link href="/student/login" className="underline">
          I am a student
        </Link>
      }
    >
      <Card className="text-base">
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
            {teacher.notice ? <p className="font-sans text-sm text-secondary-foreground">{teacher.notice}</p> : null}
            <FieldGroup>
              <Field data-invalid={error ? true : undefined}>
                <FieldLabel htmlFor="email" className="text-sm">Email</FieldLabel>
                <Input
                  id="email"
                  type="email"
                  autoComplete="username"
                  className="h-12 text-base md:text-base"
                  value={email}
                  aria-invalid={error ? true : undefined}
                  onChange={(event) => setEmail(event.target.value)}
                />
              </Field>
              <Field data-invalid={error ? true : undefined}>
                <FieldLabel htmlFor="password" className="text-sm">Password</FieldLabel>
                <Input
                  id="password"
                  type="password"
                  autoComplete="current-password"
                  className="h-12 text-base md:text-base"
                  value={password}
                  aria-invalid={error ? true : undefined}
                  onChange={(event) => setPassword(event.target.value)}
                />
                {error ? <FieldError>{error}</FieldError> : null}
              </Field>
            </FieldGroup>
            <Button type="submit" className="h-12 text-base">
              Sign in
            </Button>
            <FieldDescription className="text-sm">
              Demo staff: huda@alnoor.example (head) or kamal@alnoor.example (teacher). Password sabaq.
            </FieldDescription>
          </form>
        </CardContent>
      </Card>
    </AuthFrame>
  )
}

export default function LoginPage() {
  return (
    <Suspense>
      <SignInForm />
    </Suspense>
  )
}
