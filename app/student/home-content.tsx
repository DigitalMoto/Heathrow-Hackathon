"use client"

import Link from "next/link"
import { useEffect, useState } from "react"

import { NextUpCards } from "@/components/student/next-up-cards"
import { XpRing } from "@/components/student/xp-ring"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"

type StudentStats = {
  firstName: string
  level: number
  levelProgress: number
  xpToNextLevel: number
  streak: number
}

export function StudentHomeContent() {
  const [stats, setStats] = useState<StudentStats | null>(null)
  const [statsError, setStatsError] = useState(false)

  useEffect(() => {
    void fetch("/api/v1/stats/mine", { credentials: "include" })
      .then((response) => (response.ok ? response.json() : Promise.reject()))
      .then((json) => setStats(json as StudentStats))
      .catch(() => setStatsError(true))
  }, [])

  return (
    <main className="mx-auto flex w-full max-w-lg flex-col gap-4 px-4 py-8">
      <header className="flex items-start justify-between gap-3">
        <div>
          <p className="text-lg font-medium">
            Assalamu alaikum
            {stats ? `, ${stats.firstName}` : ""}
          </p>
          {stats ? (
            <p className="text-muted-foreground text-sm tabular-nums">
              {stats.xpToNextLevel} XP to level {stats.level + 1} · Streak{" "}
              {stats.streak}
            </p>
          ) : statsError ? (
            <p className="text-muted-foreground text-sm">Could not load your level.</p>
          ) : (
            <p className="text-muted-foreground text-sm">Loading your level…</p>
          )}
        </div>
        {stats ? (
          <XpRing
            level={stats.level}
            progress={stats.levelProgress}
            xpToNextLevel={stats.xpToNextLevel}
          />
        ) : null}
      </header>
      <Card>
        <CardHeader>
          <CardTitle>Next up</CardTitle>
        </CardHeader>
        <CardContent>
          <NextUpCards />
        </CardContent>
      </Card>
      <Card>
        <CardContent className="flex flex-wrap gap-2 pt-6">
          <Link href="/student/work">
            <Button variant="outline" className="h-11">
              All my work
            </Button>
          </Link>
        </CardContent>
      </Card>
    </main>
  )
}