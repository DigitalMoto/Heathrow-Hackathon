import { bandOfMean } from "@/lib/teacher/format"

import { modelConfig } from "./config"

export type ReplayEvidence = {
  id: string
  occurredAt: string
  marksAwarded: number
  maxMarks: number
  difficulty: number
  weight: number
  label: string
  voided?: boolean
}

export type ReplayState = {
  mastery: number
  evidenceMass: number
  confidence: number
  band: ReturnType<typeof bandOfMean>
  trace: {
    before: number
    after: number
    label: string
    occurredAt: string
  }[]
}

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value))
}

function daysSince(iso: string, now: Date) {
  return (now.getTime() - new Date(iso).getTime()) / (24 * 60 * 60 * 1000)
}

export function replayMastery(
  events: ReplayEvidence[],
  now = new Date(),
): ReplayState {
  let m = modelConfig.masteryStart
  let e = 0
  const trace: ReplayState["trace"] = []

  const sorted = [...events]
    .filter((item) => !item.voided)
    .sort(
      (a, b) =>
        new Date(a.occurredAt).getTime() - new Date(b.occurredAt).getTime(),
    )

  for (const event of sorted) {
    const score = event.maxMarks > 0 ? event.marksAwarded / event.maxMarks : 0
    const adjusted = clamp(100 * score + 0.5 * (event.difficulty - 50), 0, 100)
    const step = Math.max(0.2, 0.6 / (1 + 0.3 * e)) * event.weight
    const before = m
    m = m + step * (adjusted - m)
    e = e + event.weight
    trace.push({
      before: Math.round(before),
      after: Math.round(m),
      label: event.label,
      occurredAt: event.occurredAt,
    })
  }

  const lastAt = sorted.at(-1)?.occurredAt
  const days = lastAt ? daysSince(lastAt, now) : 999
  const confidence =
    Math.min(1, e / 3) *
    (0.4 + 0.6 * Math.pow(0.5, days / modelConfig.confidenceHalfLifeDays))

  return {
    mastery: Math.round(m),
    evidenceMass: e,
    confidence,
    band: bandOfMean(Math.round(m)),
    trace,
  }
}

export function isStruggling(
  mastery: number,
  evidenceMass: number,
  recentScores: number[],
) {
  const lastTwo = recentScores.slice(-2)
  if (lastTwo.length === 2 && lastTwo.every((score) => score < 0.5)) {
    return true
  }
  return mastery < 35 && evidenceMass >= 2
}