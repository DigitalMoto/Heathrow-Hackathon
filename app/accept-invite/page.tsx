"use client"

import Link from "next/link"
import { useSearchParams } from "next/navigation"
import { Suspense, useState } from "react"

import { AuthFrame } from "@/components/auth-frame"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Field, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { useTeacher } from "@/lib/teacher/store"

function AcceptForm() {
  const teacher = useTeacher()
  const params = useSearchParams()
  const [password, setPassword] = useState("")
  const [message, setMessage] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  return (
    <AuthFrame
      title="Set your password"
      subtitle="Choose a password to finish joining your school on Sabaq."
      footer={
        <Link href="/login" className="underline">
          Sign in
        </Link>
      }
    >
      <Card>
        <CardContent>
          <form
            className="flex flex-col gap-5"
            onSubmit={(event) => {
              event.preventDefault()
              const result = teacher.acceptInvite(params.get("token") ?? "", password)
              if (!result.ok) {
                setError(result.error)
                return
              }
              setError(null)
              setMessage(result.message ?? "Password saved.")
            }}
          >
            <FieldGroup>
              <Field data-invalid={error ? true : undefined}>
                <FieldLabel htmlFor="password">Password</FieldLabel>
                <Input id="password" type="password" className="h-11" value={password} aria-invalid={error ? true : undefined} onChange={(event) => setPassword(event.target.value)} />
                {error ? <FieldError>{error}</FieldError> : null}
              </Field>
            </FieldGroup>
            <Button type="submit" className="h-11">Save password</Button>
            {message ? <p className="text-sm">{message}</p> : null}
          </form>
        </CardContent>
      </Card>
    </AuthFrame>
  )
}

export default function AcceptInvitePage() {
  return (
    <Suspense>
      <AcceptForm />
    </Suspense>
  )
}
