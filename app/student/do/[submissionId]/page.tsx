"use client"

import { useParams, useRouter } from "next/navigation"
import { useEffect, useRef, useState } from "react"

import { CardAction, CardFact, CardTitle, QuranPortion, Surface } from "@/components/student/bits"
import { Textarea } from "@/components/ui/textarea"
import { useStudent } from "@/lib/student/store"
import type { Question } from "@/lib/teacher/types"

function questionsFor(data: ReturnType<typeof useStudent>["data"], plays: ReturnType<typeof useStudent>["plays"], submissionId: string): Question[] {
  const submission = data.submissions.find((item) => item.id === submissionId)
  const play = plays[submissionId]
  if (play?.subtopicId) {
    return data.questions
      .filter((item) => item.review.status === "Approved" && item.subtopicIds.includes(play.subtopicId ?? "") && item.type !== "Recitation" && item.type !== "Teacher check")
      .slice(0, 4)
  }
  const work = data.assignments.find((item) => item.id === submission?.assignmentId)
  const assessment = data.assessments.find((item) => item.id === work?.assessmentId)
  return (assessment?.questionIds ?? [])
    .map((id) => data.questions.find((item) => item.id === id))
    .filter((item): item is Question => Boolean(item))
}

export default function DoPage() {
  const params = useParams<{ submissionId: string }>()
  const id = params.submissionId
  const student = useStudent()
  const router = useRouter()
  const person = student.data.students.find((item) => item.id === student.session?.studentId)
  const recording = id.startsWith("record-")
  const subtopicId = recording ? id.slice("record-".length) : undefined
  const [seconds, setSeconds] = useState(0)
  const [live, setLive] = useState(false)
  const [now, setNow] = useState(() => Date.now())
  const handed = useRef(false)

  useEffect(() => {
    if (!live) return
    const timer = window.setInterval(() => setSeconds((value) => value + 1), 1000)
    return () => window.clearInterval(timer)
  }, [live])

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 1000)
    return () => window.clearInterval(timer)
  }, [])

  const submission = person
    ? student.data.submissions.find((item) => item.id === id && item.studentId === person.id)
    : undefined
  const finished = submission?.status === "Handed in" || submission?.status === "Returned"
  const questions = questionsFor(student.data, student.plays, id)
  const answers = student.plays[id]?.answers ?? {}
  const work = student.data.assignments.find((item) => item.id === submission?.assignmentId)
  const assessment = student.data.assessments.find((item) => item.id === work?.assessmentId)
  const started = student.plays[id]?.startedAt
  const limit = assessment?.timeLimit ? assessment.timeLimit * 60 : 0
  const left = started && limit ? Math.max(0, limit - Math.floor((now - started) / 1000)) : null
  const answered = questions.filter((question) => answers[question.id]).length

  useEffect(() => {
    if (!finished || recording) return
    router.replace(`/student/do/${id}/result`)
  }, [finished, id, recording, router])

  useEffect(() => {
    if (recording || left !== 0 || handed.current) return
    handed.current = true
    void student.handIn(id).then((result) => {
      if (result.ok || result.error === "Handed in") router.replace(`/student/do/${id}/result`)
    })
  }, [id, left, recording, router, student])

  if (!person) return null

  if (recording && subtopicId) {
    const name = student.data.subtopics.find((item) => item.id === subtopicId)?.name ?? "Recitation"
    const portion = student.data.questions.find((item) => item.type === "Recitation" && item.quran && item.subtopicIds.includes(subtopicId))
    return (
      <section className="flex max-w-lg flex-col gap-4">
        <Surface className="flex flex-col gap-8 p-5">
          <div className="flex flex-col gap-6">
            <CardTitle title={name} />
            {portion?.quran ? <QuranPortion surah={portion.quran.surah} from={portion.quran.from} to={portion.quran.to} /> : (
              <p className="font-heading text-xl leading-none">The portion is with your teacher</p>
            )}
            <CardFact label="Kept" value="90 days" status={<span className="tabular-nums">{seconds}s</span>} />
          </div>
          <div className="flex flex-col gap-2">
            <CardAction onClick={() => setLive((value) => !value)}>{live ? "Stop" : "Start"}</CardAction>
            <CardAction
              variant="outline"
              disabled={seconds < 1}
              onClick={() => {
                student.record(subtopicId, seconds)
                router.push(`/student/do/${id}/result`)
              }}
            >
              Hand in
            </CardAction>
          </div>
        </Surface>
      </section>
    )
  }

  if (!submission) return <p>This work is not yours.</p>
  if (finished) return null

  return (
    <section className="flex max-w-lg flex-col gap-6">
      <CardFact
        label="Progress"
        value={`${answered} of ${questions.length}`}
        status={left !== null ? `${Math.floor(left / 60)}:${String(left % 60).padStart(2, "0")}` : undefined}
      />
      {questions.map((question, index) => (
        <article key={question.id} className="flex flex-col gap-6 rounded-xl border border-transparent bg-card p-5 elevation">
          <div>
            <p className="font-sans text-sm text-muted-foreground">Question {index + 1}</p>
            <h2 className="mt-2 font-sans text-2xl leading-snug">{question.text}</h2>
          </div>
          <Answer question={question} value={answers[question.id] ?? ""} onChange={(value) => student.saveAnswer(id, question.id, value)} />
        </article>
      ))}
      {questions.length === 0 ? <p>There are no questions in this set yet.</p> : null}
      <CardAction
        onClick={() => {
          void student.handIn(id).then((result) => {
            if (result.ok || result.error === "Handed in") router.push(`/student/do/${id}/result`)
          })
        }}
      >
        Hand in
      </CardAction>
    </section>
  )
}

function Answer({ question, value, onChange }: { question: Question; value: string; onChange: (value: string) => void }) {
  if (question.type === "Multiple choice" && question.options) {
    return (
      <div className="flex flex-col gap-2">
        {question.options.map((option, index) => (
          <button key={option} type="button" className={`student-press h-12 rounded-lg border px-3 text-left ${value === String(index) ? "bg-accent/10" : ""}`} onClick={() => onChange(String(index))}>
            {option}
          </button>
        ))}
      </div>
    )
  }
  if (question.type === "True or false") {
    return (
      <div className="flex gap-2">
        {["True", "False"].map((option) => (
          <button key={option} type="button" className={`student-press h-12 flex-1 rounded-lg border ${value === option ? "bg-accent/10" : ""}`} onClick={() => onChange(option)}>
            {option}
          </button>
        ))}
      </div>
    )
  }
  if (question.type === "Matching" && question.pairs) {
    const chosen = Object.fromEntries(value.split("|").filter(Boolean).map((part) => part.split("=")))
    return (
      <div className="flex flex-col gap-2">
        {question.pairs.map((pair) => (
          <label key={pair.left} className="flex items-center justify-between gap-3">
            <span>{pair.left}</span>
            <select
              className="h-12 rounded-lg border bg-background px-2"
              value={chosen[pair.left] ?? ""}
              onChange={(event) => {
                const next = { ...chosen, [pair.left]: event.target.value }
                onChange(question.pairs!.map((item) => `${item.left}=${next[item.left] ?? ""}`).join("|"))
              }}
            >
              <option value="">Choose</option>
              {question.pairs!.map((item) => <option key={item.right} value={item.right}>{item.right}</option>)}
            </select>
          </label>
        ))}
      </div>
    )
  }
  if (question.type === "Ordering" && question.orderItems) {
    const order = value ? value.split("|") : question.orderItems
    return (
      <div className="flex flex-col gap-2">
        {order.map((item, index) => (
          <div key={item} className="flex items-center justify-between gap-3 rounded-lg border px-3">
            <span>{item}</span>
            <button
              type="button"
              className="h-12"
              disabled={index === 0}
              onClick={() => {
                const next = [...order]
                const swap = next[index - 1]
                next[index - 1] = next[index]
                next[index] = swap
                onChange(next.join("|"))
              }}
            >
              Up
            </button>
          </div>
        ))}
      </div>
    )
  }
  if (question.type === "Fill the gap") {
    const words = [...(question.gapWords ?? []), ...(question.distractors ?? [])]
    return (
      <div className="flex flex-col gap-2">
        <p>{question.gapText}</p>
        <div className="flex flex-wrap gap-2">
          {words.map((word) => (
            <button key={word} type="button" className={`student-press h-12 rounded-lg border px-3 ${value === word ? "bg-accent/10" : ""}`} onClick={() => onChange(word)}>
              {word}
            </button>
          ))}
        </div>
      </div>
    )
  }
  if (question.type === "Recitation" && question.quran) {
    return <QuranPortion surah={question.quran.surah} from={question.quran.from} to={question.quran.to} />
  }
  if (question.type === "Teacher check") {
    return <p className="text-sm">Nothing to type.</p>
  }
  return <Textarea className="min-h-24" value={value} onChange={(event) => onChange(event.target.value)} />
}
