"use client"

import Link from "next/link"
import { useRouter } from "next/navigation"
import { useState } from "react"

import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Field, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"

export default function StudentLoginPage() {
  const router = useRouter()
  const [schoolCode, setSchoolCode] = useState("")
  const [username, setUsername] = useState("")
  const [pin, setPin] = useState("")
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  return (
    <main className="mx-auto flex min-h-svh w-full max-w-md flex-col justify-center gap-4 px-4">
      <Card>
        <CardHeader>
          <CardTitle>Student sign-in</CardTitle>
        </CardHeader>
        <CardContent>
          <form
            className="flex flex-col gap-5"
            onSubmit={(event) => {
              event.preventDefault()
              setLoading(true)
              setError(null)
              void fetch("/api/auth/student-login", {
                method: "POST",
                credentials: "include",
                headers: { "content-type": "application/json" },
                body: JSON.stringify({ schoolCode, username, pin }),
              })
                .then(async (response) => {
                  const json = (await response.json()) as {
                    ok?: boolean
                    error?: string
                  }
                  if (!response.ok || !json.ok) {
                    setError(json.error ?? "Could not sign in.")
                    return
                  }
                  router.push("/student")
                })
                .catch(() => setError("Could not reach the server."))
                .finally(() => setLoading(false))
            }}
          >
            <FieldGroup>
              <Field>
                <FieldLabel htmlFor="school-code">School code</FieldLabel>
                <Input
                  id="school-code"
                  autoComplete="off"
                  value={schoolCode}
                  onChange={(event) => setSchoolCode(event.target.value)}
                />
              </Field>
              <Field>
                <FieldLabel htmlFor="username">Username</FieldLabel>
                <Input
                  id="username"
                  autoComplete="username"
                  value={username}
                  onChange={(event) => setUsername(event.target.value)}
                />
              </Field>
              <Field>
                <FieldLabel htmlFor="pin">PIN</FieldLabel>
                <Input
                  id="pin"
                  inputMode="numeric"
                  maxLength={4}
                  type="password"
                  autoComplete="current-password"
                  value={pin}
                  onChange={(event) => setPin(event.target.value.replace(/\D/g, "").slice(0, 4))}
                />
              </Field>
              {error ? <FieldError>{error}</FieldError> : null}
            </FieldGroup>
            <Button type="submit" disabled={loading}>
              {loading ? "Signing in…" : "Sign in"}
            </Button>
          </form>
          <p className="mt-4 text-sm">
            <Link href="/login" className="underline">
              I am staff
            </Link>
          </p>
        </CardContent>
      </Card>
    </main>
  )
}