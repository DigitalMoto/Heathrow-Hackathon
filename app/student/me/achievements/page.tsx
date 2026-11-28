"use client"

import { CardFact, CardTitle, Surface } from "@/components/student/bits"
import { useStudent } from "@/lib/student/store"

const ladders = [
  { id: "istiqamah", name: "Istiqamah", steps: [2, 4, 8] },
  { id: "star-collector", name: "Star collector", steps: [5, 15, 30] },
  { id: "topic-master", name: "Topic master", steps: [1, 3, 6] },
  { id: "homework-hero", name: "Homework hero", steps: [5, 15, 40] },
  { id: "bounce-back", name: "Bounce back", steps: [1, 3, 5] },
  { id: "careful-reciter", name: "Careful reciter", steps: [3, 10, 20] },
  { id: "hifz-steps", name: "Hifz steps", steps: [1, 5, 15] },
  { id: "murajaah", name: "Murajaah", steps: [4, 12, 24] },
  { id: "team-player", name: "Team player", steps: [1, 3, 6] },
  { id: "kind-helper", name: "Kind helper", steps: [1, 5, 10] },
]

export default function AchievementsPage() {
  const student = useStudent()
  const person = student.data.students.find((item) => item.id === student.session?.studentId)
  if (!person) return null
  const handed = student.data.submissions.filter((item) => item.studentId === person.id && item.assignmentId !== "practice" && item.status !== "Not started").length
  const stars = student.data.progress.filter((item) => item.studentId === person.id && item.mastery >= 70).length
  const counts: Record<string, number> = {
    istiqamah: person.streak,
    "star-collector": stars,
    "topic-master": Math.floor(stars / 3),
    "homework-hero": handed,
    "bounce-back": 0,
    "careful-reciter": student.data.recordings.filter((item) => item.studentId === person.id).length,
    "hifz-steps": 0,
    murajaah: 0,
    "team-player": Math.floor((student.weekly[person.id] ?? 0) / 100),
    "kind-helper": 0,
  }
  const singles = [
    { name: "Bismillah", have: handed > 0 },
    { name: "First star", have: stars > 0 },
    { name: "Fresh as new", have: false },
    { name: "Welcome back", have: person.streak > 0 },
  ]
  return (
    <div className="flex max-w-lg flex-col gap-3">
      {ladders.map((ladder) => {
        const value = counts[ladder.id] ?? 0
        const rung = ladder.steps.filter((step) => value >= step).length
        const label = rung === 0 ? "Not yet" : rung === 1 ? "Bronze" : rung === 2 ? "Silver" : "Gold"
        return (
          <Surface key={ladder.id} className="flex flex-col gap-6 p-5">
            <CardTitle title={ladder.name} />
            <CardFact label="Rung" value={<span className="tabular-nums">{value}</span>} status={label} />
          </Surface>
        )
      })}
      {singles.map((item) => (
        <Surface key={item.name} className="flex flex-col gap-6 p-5">
          <CardTitle title={item.name} />
          <CardFact label="Badge" status={item.have ? "Earned" : "Not yet"} />
        </Surface>
      ))}
    </div>
  )
}
