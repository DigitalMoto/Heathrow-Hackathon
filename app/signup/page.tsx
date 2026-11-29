"use client"

import Link from "next/link"
import { useRouter } from "next/navigation"
import { useState } from "react"

import { AuthFrame } from "@/components/auth-frame"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Field, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { useTeacher } from "@/lib/teacher/store"

export default function SignupPage() {
  const teacher = useTeacher()
  const router = useRouter()
  const [error, setError] = useState<string | null>(null)
  const [form, setForm] = useState({
    name: "",
    code: "",
    yourName: "",
    email: "",
    password: "",
  })

  return (
    <AuthFrame
      title="Create a school"
      subtitle="Set up Sabaq for your madrasah. You can invite your teachers next."
      footer={
        <Link href="/login" className="underline">
          I already have an account
        </Link>
      }
    >
      <Card>
        <CardContent>
          <form
            className="flex flex-col gap-5"
            onSubmit={(event) => {
              event.preventDefault()
              const result = teacher.createSchool(form)
              if (!result.ok) {
                setError(result.error)
                return
              }
              router.push("/teacher/school")
            }}
          >
            <FieldGroup>
              <Field>
                <FieldLabel htmlFor="name">Madrasah name</FieldLabel>
                <Input id="name" className="h-11" value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} />
              </Field>
              <Field data-invalid={error ? true : undefined}>
                <FieldLabel htmlFor="code">School code</FieldLabel>
                <Input id="code" className="h-11" value={form.code} aria-invalid={error ? true : undefined} onChange={(event) => setForm({ ...form, code: event.target.value })} />
                {error ? <FieldError>{error}</FieldError> : null}
              </Field>
              <Field>
                <FieldLabel htmlFor="your-name">Your name</FieldLabel>
                <Input id="your-name" className="h-11" value={form.yourName} onChange={(event) => setForm({ ...form, yourName: event.target.value })} />
              </Field>
              <Field>
                <FieldLabel htmlFor="email">Email</FieldLabel>
                <Input id="email" type="email" className="h-11" value={form.email} onChange={(event) => setForm({ ...form, email: event.target.value })} />
              </Field>
              <Field>
                <FieldLabel htmlFor="password">Password</FieldLabel>
                <Input id="password" type="password" className="h-11" value={form.password} onChange={(event) => setForm({ ...form, password: event.target.value })} />
              </Field>
            </FieldGroup>
            <Button type="submit" className="h-11">Create school</Button>
          </form>
        </CardContent>
      </Card>
    </AuthFrame>
  )
}
