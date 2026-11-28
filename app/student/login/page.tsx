"use client"

import Link from "next/link"
import { useRouter } from "next/navigation"
import { useState } from "react"

import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { pictures, useStudent } from "@/lib/student/store"

export default function StudentLoginPage() {
  const student = useStudent()
  const router = useRouter()
  const [code, setCode] = useState(student.device.schoolCode || "DEMO")
  const [username, setUsername] = useState("")
  const [pin, setPin] = useState("")
  const [picturesChosen, setPictures] = useState<number[]>([])
  const [error, setError] = useState<string | null>(null)
  const person = student.data.students.find(
    (item) => item.username === username.trim().toLowerCase() && student.pictureCode(item.id),
  )
  const picture = Boolean(person && person.ageBand === "A")

  return (
    <main className="student-app mx-auto flex min-h-svh w-full max-w-md flex-col justify-center gap-6 px-4" data-motion="auto">
      <Card>
        <CardHeader>
          <CardTitle>Sign in</CardTitle>
        </CardHeader>
        <CardContent>
          <form
            className="flex flex-col gap-5"
            onSubmit={(event) => {
              event.preventDefault()
              const result = picture
                ? student.signInPictures(code, username, picturesChosen)
                : student.signIn(code, username, pin)
              if (!result.ok) {
                setError(result.error)
                setPictures([])
                return
              }
              router.push("/student")
            }}
          >
            <FieldGroup>
              <Field>
                <FieldLabel htmlFor="code">School code</FieldLabel>
                <Input id="code" className="h-12 uppercase" value={code} onChange={(event) => setCode(event.target.value.toUpperCase())} />
              </Field>
              <Field>
                <FieldLabel htmlFor="username">Username</FieldLabel>
                <Input id="username" className="h-12" autoComplete="username" value={username} onChange={(event) => setUsername(event.target.value)} />
              </Field>
              {picture ? (
                <Field>
                  <FieldLabel>Picture password</FieldLabel>
                  <div className="grid grid-cols-3 gap-2">
                    {pictures.map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        className={`student-press h-14 border text-sm ${picturesChosen.includes(item.id) ? "bg-accent/10" : ""}`}
                        onClick={() => setPictures((current) => (current.length >= 3 ? current : [...current, item.id]))}
                      >
                        {item.name}
                      </button>
                    ))}
                  </div>
                  <p className="text-sm text-muted-foreground">{picturesChosen.length} of 3</p>
                </Field>
              ) : (
                <Field>
                  <FieldLabel htmlFor="pin">PIN</FieldLabel>
                  <Input
                    id="pin"
                    className="h-12 tracking-[0.4em]"
                    inputMode="numeric"
                    autoComplete="off"
                    maxLength={4}
                    type="password"
                    value={pin}
                    onChange={(event) => setPin(event.target.value.replace(/\D/g, "").slice(0, 4))}
                  />
                </Field>
              )}
            </FieldGroup>
            {error ? <FieldError>{error}</FieldError> : null}
            <FieldDescription>
              Demo: DEMO, aminar, PIN 4073. Band A: samia, pictures Star, Lantern, Dome.
            </FieldDescription>
            <Button type="submit" className="h-12">Sign in</Button>
          </form>
        </CardContent>
      </Card>
      <Link href="/login" className="text-base underline">I am staff</Link>
    </main>
  )
}
