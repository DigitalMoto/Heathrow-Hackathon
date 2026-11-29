"use client"

import Link from "next/link"
import { useRouter } from "next/navigation"
import { useState } from "react"

import { Pill } from "@/components/meta"
import { AuthFrame } from "@/components/auth-frame"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { studentApiEnabled } from "@/lib/student/client"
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
  const picture = Boolean(person && person.ageBand === "A" && !studentApiEnabled())

  return (
    <AuthFrame
      title="Sign in"
      subtitle="Assalamu alaikum. Sign in to carry on with your sabaq."
      footer={
        <Link href="/login" className="underline">
          I am staff
        </Link>
      }
    >
      <Card className="student-app rounded-2xl border-0 text-base shadow-[0_18px_50px_-20px_rgba(7,70,58,0.35)] ring-1 ring-emerald/10" data-motion="auto">
        <CardContent>
          <form
            className="flex flex-col gap-5"
            onSubmit={(event) => {
              event.preventDefault()
              void (async () => {
                const result = picture
                  ? await student.signInPictures(code, username, picturesChosen)
                  : await student.signIn(code, username, pin)
                if (!result.ok) {
                  setError(result.error)
                  setPictures([])
                  return
                }
                router.push("/student")
              })()
            }}
          >
            <FieldGroup>
              <Field>
                <FieldLabel htmlFor="code" className="text-sm">School code</FieldLabel>
                <Input id="code" className="h-12 text-base uppercase md:text-base" value={code} onChange={(event) => setCode(event.target.value.toUpperCase())} />
              </Field>
              <Field>
                <FieldLabel htmlFor="username" className="text-sm">Username</FieldLabel>
                <Input id="username" className="h-12 text-base md:text-base" autoComplete="username" value={username} onChange={(event) => setUsername(event.target.value)} />
              </Field>
              {picture ? (
                <Field>
                  <FieldLabel className="text-sm">Picture password</FieldLabel>
                  <div className="grid grid-cols-3 gap-2">
                    {pictures.map((item) => {
                      const picked = picturesChosen.indexOf(item.id)
                      return (
                        <button
                          key={item.id}
                          type="button"
                          className={`student-press h-14 rounded-lg border text-sm ${picked >= 0 ? "border-accent bg-accent/10 text-accent" : "border-border bg-background"}`}
                          onClick={() => setPictures((current) => (current.length >= 3 ? current : [...current, item.id]))}
                        >
                          {item.name}
                          {picked >= 0 ? <span className="ml-1 tabular-nums">{picked + 1}</span> : null}
                        </button>
                      )
                    })}
                  </div>
                  <Pill className="tabular-nums">{picturesChosen.length} of 3</Pill>
                </Field>
              ) : (
                <Field>
                  <FieldLabel htmlFor="pin" className="text-sm">PIN</FieldLabel>
                  <Input
                    id="pin"
                    className="h-12 text-base tracking-[0.4em] md:text-base"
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
            <Button type="submit" className="h-12 rounded-xl text-base font-semibold shadow-[0_10px_24px_-10px_rgba(11,107,87,0.8)] focus-visible:ring-4 focus-visible:ring-gold/40">Sign in</Button>
            <FieldDescription className="rounded-lg bg-gold-soft/60 px-3 py-2 text-sm text-gold-ink">
              Demo: DEMO, aminar, PIN 4073. Band A: samia, pictures Star, Lantern, Dome.
            </FieldDescription>
          </form>
        </CardContent>
      </Card>
    </AuthFrame>
  )
}
