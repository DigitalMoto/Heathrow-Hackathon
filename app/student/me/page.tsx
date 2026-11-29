"use client"

import { AwardIcon, SettingsIcon, TrendingUpIcon } from "lucide-react"

import {
  CardFact,
  CardTitle,
  Chevron,
  LevelRing,
  ListLink,
  Stack,
  Surface,
} from "@/components/student/bits"
import { firstName, xpToNext } from "@/lib/student/engine"
import { useStudent } from "@/lib/student/store"

export default function MePage() {
  const student = useStudent()
  const person = student.data.students.find(
    (item) => item.id === student.session?.studentId
  )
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
        <CardFact
          label="Level"
          value={
            <span className="tabular-nums">
              {student.profile.totalXp} XP · {ring.left} to level{" "}
              {ring.level + 1}
            </span>
          }
        />
        {room?.name ? <CardFact label="Class" value={room.name} /> : null}
        <CardFact
          label="Streak"
          value={
            <span className="tabular-nums">
              {person.streak} week streak · {student.profile.grace} grace left
            </span>
          }
        />
      </Surface>
      <Stack>
        {[
          {
            href: "/student/me/progress",
            title: "Progress",
            note: "See how each topic is going",
            icon: TrendingUpIcon,
            tone: "bg-cobalt/10 text-cobalt",
          },
          {
            href: "/student/me/achievements",
            title: "Achievements",
            note: "Badges and rungs you have earned",
            icon: AwardIcon,
            tone: "bg-saffron-soft text-saffron-ink",
          },
          {
            href: "/student/me/settings",
            title: "Settings",
            note: "Motion, sound and boards",
            icon: SettingsIcon,
            tone: "bg-plum/10 text-plum",
          },
        ].map((item) => (
          <ListLink key={item.href} href={item.href}>
            <span className="flex min-w-0 items-center gap-4 py-1">
              <span
                className={`inline-flex size-11 shrink-0 items-center justify-center rounded-xl ${item.tone}`}
              >
                <item.icon className="size-5" aria-hidden />
              </span>
              <span className="min-w-0">
                <span className="block font-heading text-xl leading-tight">
                  {item.title}
                </span>
                <span className="block text-sm text-muted-foreground">
                  {item.note}
                </span>
              </span>
            </span>
            <Chevron />
          </ListLink>
        ))}
      </Stack>
    </div>
  )
}
