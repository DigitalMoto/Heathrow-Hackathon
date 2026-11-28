"use client"

import { useRouter } from "next/navigation"
import { EyeIcon, EyeOffIcon, Grid2x2Icon, LogOutIcon, SparklesIcon, Volume2Icon, VolumeXIcon } from "lucide-react"

import { Surface } from "@/components/student/bits"
import { Button } from "@/components/ui/button"
import type { MotionSetting } from "@/lib/student/engine"
import { useStudent } from "@/lib/student/store"

const motions: MotionSetting[] = ["Auto", "Calm", "Full"]

export default function SettingsPage() {
  const student = useStudent()
  const router = useRouter()
  return (
    <Surface className="flex max-w-lg flex-col gap-6 p-4">
      <section className="flex flex-col gap-2">
        <h2 className="inline-flex items-center gap-1.5 text-sm text-muted-foreground">
          <SparklesIcon className="size-4 text-accent" aria-hidden />
          Motion
        </h2>
        <div className="flex gap-2">
          {motions.map((motion) => (
            <Button key={motion} variant={student.profile.motion === motion ? "default" : "outline"} className="h-12" onClick={() => student.setMotion(motion)}>
              {motion}
            </Button>
          ))}
        </div>
        <p className="text-sm text-muted-foreground">Calm keeps fades and drops movement. Full keeps movement even if the device asks for less.</p>
      </section>
      <section className="flex items-center justify-between gap-3">
        <h2 className="inline-flex items-center gap-1.5 text-sm text-muted-foreground">
          {student.device.sound ? <Volume2Icon className="size-4 text-accent" aria-hidden /> : <VolumeXIcon className="size-4" aria-hidden />}
          Sound
        </h2>
        <Button variant="outline" className="h-12" onClick={() => student.setSound(!student.device.sound)}>{student.device.sound ? "On" : "Off"}</Button>
      </section>
      <section className="flex items-center justify-between gap-3">
        <div>
          <h2 className="inline-flex items-center gap-1.5 text-sm text-muted-foreground">
            {student.profile.onBoards ? <EyeIcon className="size-4 text-accent" aria-hidden /> : <EyeOffIcon className="size-4" aria-hidden />}
            Show me on boards
          </h2>
          <p className="text-sm text-muted-foreground">Your name can be hidden from classmates. You still see your own place.</p>
        </div>
        <Button variant="outline" className="h-12" onClick={() => student.setBoards(!student.profile.onBoards)}>{student.profile.onBoards ? "On" : "Off"}</Button>
      </section>
      <section className="flex flex-col gap-2">
        <h2 className="inline-flex items-center gap-1.5 text-sm text-muted-foreground">
          <Grid2x2Icon className="size-4 text-accent" aria-hidden />
          Tile
        </h2>
        <div className="grid grid-cols-8 gap-1">
          {Array.from({ length: 24 }, (_, tile) => (
            <button key={tile} type="button" className={`student-press h-12 border ${student.profile.tile === tile ? "bg-accent" : "bg-muted"}`} onClick={() => student.setTile(tile)} aria-label={`Tile ${tile + 1}`} />
          ))}
        </div>
      </section>
      <Button
        variant="outline"
        className="h-12"
        onClick={() => {
          student.signOut()
          router.push("/student/login")
        }}
      >
        <LogOutIcon data-icon="inline-start" />
        Sign out
      </Button>
    </Surface>
  )
}
