"use client"

import { CardFact, CardTitle, LevelRing, Stack, StudyCard, Surface } from "@/components/student/bits"
import { firstName, xpToNext } from "@/lib/student/engine"
import { useStudent } from "@/lib/student/store"

export default function MePage() {
  const student = useStudent()
  const person = student.data.students.find((item) => item.id === student.session?.studentId)
  const room = student.data.classes.find((item) => item.id === person?.classId)
  if (!person) return null
  const ring = xpToNext(student.profile.totalXp)
  return (
    <div className="flex max-w-lg flex-col gap-4">
      <Surface className="flex flex-col gap-6 p-5">
        <div className="flex items-start justify-between gap-4">
          <CardTitle title={firstName(person.displayName)} />
          <LevelRing level={ring.level} into={ring.into} span={ring.span} />
        </div>
        <CardFact label="Level" value={<span className="tabular-nums">{student.profile.totalXp} XP · {ring.left} to level {ring.level + 1}</span>} />
        {room?.name ? <CardFact label="Class" value={room.name} /> : null}
        <CardFact label="Streak" value={<span className="tabular-nums">{person.streak} week streak · {student.profile.grace} grace left</span>} />
      </Surface>
      <Stack>
        <StudyCard href="/student/me/progress" title="Progress" value="Subjects and stars" />
        <StudyCard href="/student/me/achievements" title="Achievements" value="Badges you have earned" />
        <StudyCard href="/student/me/settings" title="Settings" value="Sound, type, and sign out" />
      </Stack>
    </div>
  )
}
