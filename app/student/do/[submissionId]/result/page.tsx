"use client"

import { useParams } from "next/navigation"
import { useEffect } from "react"

import { Pill } from "@/components/meta"
import { CardAction, CardFact, CardTitle, CountUp, EightStar, Stars, Surface } from "@/components/student/bits"
import { levelOf, scoreOf, starCount, studentWord } from "@/lib/student/engine"
import { bandOfMean } from "@/lib/teacher/format"
import { studentProgress } from "@/lib/teacher/read"
import { useStudent } from "@/lib/student/store"

export default function ResultPage() {
  const params = useParams<{ submissionId: string }>()
  const id = params.submissionId
  const student = useStudent()
  const person = student.data.students.find((item) => item.id === student.session?.studentId)
  const calm = student.profile.motion === "Calm"
  const sound = student.device.sound
  useEffect(() => {
    if (!sound) return
    const audio = new AudioContext()
    const tone = audio.createOscillator()
    const gain = audio.createGain()
    tone.frequency.value = 660
    gain.gain.value = 0.04
    tone.connect(gain)
    gain.connect(audio.destination)
    tone.start()
    tone.stop(audio.currentTime + 0.12)
    return () => {
      void audio.close()
    }
  }, [sound])
  if (!person) return null
  const lines = student.awards[id] ?? []
  const total = lines.reduce((sum, line) => sum + line.amount, 0)
  const recording = id.startsWith("record-")

  if (recording) {
    return (
      <section className="flex max-w-lg flex-col gap-4">
        <Surface className="flex flex-col gap-6 p-5">
          <CardTitle title="Sent to your teacher" />
          <CountUp to={total} calm={calm} />
        </Surface>
        {lines.map((line) => (
          <p key={line.label} className="text-sm">{line.label} +{line.amount}</p>
        ))}
        <CardAction href="/student">Back home</CardAction>
      </section>
    )
  }

  const submission = student.data.submissions.find((item) => item.id === id && item.studentId === person.id)
  if (!submission) return <p>This work is not yours.</p>
  const work = student.data.assignments.find((item) => item.id === submission.assignmentId)
  const assessment = student.data.assessments.find((item) => item.id === work?.assessmentId)
  const score = scoreOf(submission)
  const waiting = submission.status === "Handed in"
  const reveal = assessment?.showAnswers === "After hand-in" || submission.status === "Returned"
  const subtopicId = submission.items[0]?.questionId
    ? student.data.questions.find((item) => item.id === submission.items[0]?.questionId)?.subtopicIds[0]
    : student.plays[id]?.subtopicId
  const progress = subtopicId ? studentProgress(student.data, person.id, subtopicId) : undefined
  const band = progress && progress.evidenceCount > 0 ? bandOfMean(progress.mastery) : "Not started"
  const rose = levelOf(student.profile.totalXp) > levelOf(student.profile.totalXp - total)

  return (
    <section className={`flex max-w-lg flex-col gap-4 ${calm ? "" : "student-rise"}`}>
      <Surface className="flex flex-col gap-6 p-5">
        <CardTitle title={waiting ? "Handed in" : assessment?.title ?? "Result"} trailing={<Stars count={starCount(band)} />} />
        <CardFact
          label={waiting ? "Waiting" : "Score"}
          value={waiting ? undefined : <span className="tabular-nums">{score.earned} / {score.max}</span>}
          status={studentWord(band)}
        />
        {submission.late ? <p className="text-sm text-secondary-foreground">This was late. Late work still counts.</p> : null}
      </Surface>
      <div className="relative flex flex-col items-center gap-1 overflow-hidden rounded-2xl bg-saffron-soft px-5 py-6 text-center elevation">
        {total > 0 && !calm ? <Burst /> : null}
        {total === 0 && student.profile.todayXp >= 150 ? (
          <p className="text-sm text-saffron-ink">Daily XP cap reached. This still counts for your stars.</p>
        ) : (
          <p className="relative font-heading text-4xl text-saffron-ink">
            <CountUp to={total} calm={calm} />
          </p>
        )}
        {total > 0 ? <p className="relative text-sm font-medium text-saffron-ink/80">MashaAllah, well done!</p> : null}
        <div className="relative mt-2 flex flex-wrap justify-center gap-1.5">
          {lines.map((line) => (
            <span key={line.label} className="rounded-full bg-white/80 px-2.5 py-1 font-sans text-xs text-secondary-foreground tabular-nums">
              {line.label} +{line.amount}
            </span>
          ))}
        </div>
      </div>
      {rose ? (
        <div className="relative flex items-center gap-3 overflow-hidden rounded-2xl bg-cobalt-deep p-4 text-white elevation">
          <div aria-hidden className="pattern-girih absolute inset-0" />
          <EightStar className="relative size-10 shrink-0 text-saffron" />
          <p className="relative font-heading text-xl">You reached level {levelOf(student.profile.totalXp)}!</p>
        </div>
      ) : null}
      {reveal ? (
        <Surface className="px-4">
          {submission.items.map((item) => (
            <article key={item.prompt} className="flex flex-col gap-0.5 border-b py-3 last:border-b-0">
              <p className="font-medium">{item.prompt}</p>
              <div className="mt-2 flex flex-wrap items-center gap-1">
                <span className="font-sans text-sm">Your answer: {item.answer || "Blank"}</span>
                <Pill tone={item.auto === "Right" ? "accent" : "quiet"}>{item.auto ? (item.auto === "Right" ? "Right" : "Not this time") : "Waiting for your teacher"}</Pill>
              </div>
              {item.modelAnswer && item.auto === "Wrong" ? <p className="text-sm text-muted-foreground">Model: {item.modelAnswer}</p> : null}
            </article>
          ))}
        </Surface>
      ) : null}
      {submission.feedback ? <p>{submission.feedback}</p> : null}
      <CardAction href="/student">Back home</CardAction>
    </section>
  )
}

function Burst() {
  const colours = ["text-saffron", "text-cobalt", "text-turquoise", "text-plum"]
  return (
    <div aria-hidden className="pointer-events-none absolute top-1/2 left-1/2">
      {Array.from({ length: 14 }, (_, index) => (
        <span
          key={index}
          className="burst-piece absolute -top-2 -left-2"
          style={{ "--a": `${index * (360 / 14)}deg`, "--d": `${(index % 4) * 70}ms` } as React.CSSProperties}
        >
          <EightStar className={`size-4 ${colours[index % colours.length]}`} />
        </span>
      ))}
    </div>
  )
}
