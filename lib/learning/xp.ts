import { objectiveScore } from "@/lib/learning/auto-mark"
import { maxBand, starsForBand, statusBand } from "@/lib/learning/bands"
import type {
  Assessment,
  Band,
  Data,
  RecitationMark,
  Student,
  Submission,
  XpEntry,
  XpKind,
} from "@/lib/teacher/types"
import { uid } from "@/lib/teacher/uid"

const london = "Europe/London"
const XP_UNIT = 50
const DAILY_CAP = 150
const WEEKLY_BOARD_CAP = 600

export function xpForLevel(level: number) {
  return XP_UNIT * level * (level - 1)
}

export function levelFromTotal(totalXp: number) {
  let level = 1
  while (xpForLevel(level + 1) <= totalXp) level += 1
  return level
}

export function dayKey(date = new Date()) {
  return new Intl.DateTimeFormat("en-CA", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    timeZone: london,
  }).format(date)
}

export function weekStart(date = new Date()) {
  const parts = new Intl.DateTimeFormat("en-CA", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    timeZone: london,
  }).formatToParts(date)
  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? "01"
  const local = new Date(`${get("year")}-${get("month")}-${get("day")}T12:00:00Z`)
  const day = local.getUTCDay()
  const diff = day === 0 ? 6 : day - 1
  local.setUTCDate(local.getUTCDate() - diff)
  return local.toISOString().slice(0, 10)
}

function studentXpToday(data: Data, studentId: string, day: string) {
  return data.xpEntries
    .filter((item) => item.studentId === studentId && item.dayKey === day)
    .filter((item) => item.kind !== "classGoal" && item.kind !== "helper")
    .reduce((sum, item) => sum + item.points, 0)
}

function studentWeekBoardXp(
  data: Data,
  studentId: string,
  week: string,
  beforeEarnedAt?: string,
) {
  return data.xpEntries
    .filter(
      (item) =>
        item.studentId === studentId &&
        item.weekStart === week &&
        item.countsOnBoard,
    )
    .filter((item) => !beforeEarnedAt || item.earnedAt < beforeEarnedAt)
    .reduce((sum, item) => sum + item.points, 0)
}

function practiceXpThisWeek(data: Data, studentId: string, subtopicId: string) {
  const week = weekStart()
  return data.xpEntries
    .filter(
      (item) =>
        item.studentId === studentId &&
        item.kind === "practice" &&
        item.weekStart === week &&
        item.refId.startsWith(`${subtopicId}:`),
    )
    .reduce((sum, item) => sum + item.points, 0)
}

function appendXp(
  data: Data,
  entry: Omit<XpEntry, "id" | "countsOnBoard" | "dayKey" | "weekStart"> & {
    countsOnBoard?: boolean
    skipDailyCap?: boolean
  },
): { data: Data; points: number; added: boolean } {
  const exists = data.xpEntries.some(
    (item) =>
      item.studentId === entry.studentId &&
      item.kind === entry.kind &&
      item.refId === entry.refId,
  )
  if (exists) return { data, points: 0, added: false }

  const earnedAt = entry.earnedAt
  const day = dayKey(new Date(earnedAt))
  const week = weekStart(new Date(earnedAt))
  let points = entry.points
  const skipCap = entry.skipDailyCap ?? false

  if (!skipCap && entry.kind !== "classGoal" && entry.kind !== "helper") {
    const used = studentXpToday(data, entry.studentId, day)
    const room = DAILY_CAP - used
    if (room <= 0) return { data, points: 0, added: false }
    points = Math.min(points, room)
  }

  const boardBefore = studentWeekBoardXp(data, entry.studentId, week, earnedAt)
  const countsOnBoard =
    entry.countsOnBoard ??
    (entry.kind !== "classGoal" &&
      entry.kind !== "helper" &&
      boardBefore < WEEKLY_BOARD_CAP)

  const xpEntry: XpEntry = {
    id: uid("xp"),
    schoolId: entry.schoolId,
    studentId: entry.studentId,
    classId: entry.classId,
    kind: entry.kind,
    points,
    refId: entry.refId,
    earnedAt,
    countsOnBoard,
    dayKey: day,
    weekStart: week,
  }

  const next = {
    ...data,
    xpEntries: [...data.xpEntries, xpEntry],
  }
  return { data: recomputeStudentStats(next, entry.studentId), points, added: true }
}

export function recomputeStudentStats(data: Data, studentId: string): Data {
  const student = data.students.find((item) => item.id === studentId)
  if (!student) return data

  const entries = data.xpEntries.filter((item) => item.studentId === studentId)
  const totalXp = entries.reduce((sum, item) => sum + item.points, 0)
  const level = levelFromTotal(totalXp)
  const week = weekStart()
  const weekBoardXp = entries
    .filter((item) => item.weekStart === week && item.countsOnBoard)
    .reduce((sum, item) => sum + item.points, 0)

  const existing = data.studentStats.find((item) => item.studentId === studentId)
  const stats = {
    studentId,
    schoolId: student.schoolId,
    totalXp,
    level,
    weekBoardXp,
    currentWeeks: existing?.currentWeeks ?? 0,
    bestWeeks: existing?.bestWeeks ?? 0,
    gracePassesLeft: existing?.gracePassesLeft ?? 2,
    motion: existing?.motion ?? "Auto",
    sound: existing?.sound ?? false,
    isOnBoards: existing?.isOnBoards ?? true,
  }

  const has = data.studentStats.some((item) => item.studentId === studentId)
  return {
    ...data,
    studentStats: has
      ? data.studentStats.map((item) =>
          item.studentId === studentId ? stats : item,
        )
      : [...data.studentStats, stats],
    boards: data.boards.map((board) =>
      board.classId === student.classId
        ? {
            ...board,
            weeklyXp: {
              ...board.weeklyXp,
              [studentId]: weekBoardXp,
            },
          }
        : board,
    ),
  }
}

function submissionScore(submission: Submission) {
  const { total, max } = objectiveScore(submission.items)
  return max > 0 ? total / max : 0
}

export function snapshotStudentBands(
  data: Data,
  studentId: string,
  subtopicIds: Set<string>,
) {
  const before = new Map<string, Band>()
  for (const subtopicId of subtopicIds) {
    const row = data.progress.find(
      (item) => item.studentId === studentId && item.subtopicId === subtopicId,
    )
    const band =
      row?.bestBand ??
      (row
        ? statusBand(row.mastery, row.evidenceCount, row.confidence)
        : "Not started")
    before.set(subtopicId, band)
  }
  return before
}

export function awardWorkXp(
  data: Data,
  submission: Submission,
  assessment: Assessment,
): { data: Data; points: number; messages: string[] } {
  if (submission.status !== "Returned") {
    return { data, points: 0, messages: [] }
  }

  const student = data.students.find((item) => item.id === submission.studentId)
  if (!student) return { data, points: 0, messages: [] }

  const score = submissionScore(submission)
  const earnedAt = submission.handedInAt ?? new Date().toISOString()
  let kind: XpKind =
    assessment.kind === "Exam"
      ? "exam"
      : assessment.kind === "Practice"
        ? "practice"
        : "homework"

  if (assessment.title.startsWith("Practice: ")) {
    kind = "practice"
  }

  let base = 0
  if (kind === "homework") {
    base = 20 + (submission.late ? 0 : 5) + Math.round(10 * score)
  } else if (kind === "exam") {
    base = 30 + Math.round(20 * score)
  } else {
    base = 10
  }

  const refId =
    kind === "practice" && assessment.questionIds.length
      ? `${assessment.questionIds[0]}:${submission.id}`
      : submission.id

  if (kind === "practice") {
    const subtopicId = assessment.questionIds[0]
      ? data.questions.find((q) => q.id === assessment.questionIds[0])
          ?.subtopicIds[0]
      : undefined
    if (subtopicId) {
      const used = practiceXpThisWeek(data, student.id, subtopicId)
      if (used >= 30) {
        return { data, points: 0, messages: ["Practice XP cap reached this week."] }
      }
      base = Math.min(base, 30 - used)
    }
    const answered = submission.items.filter((item) => item.answer.trim()).length
    if (answered < 3) return { data, points: 0, messages: [] }
  }

  const assignment = data.assignments.find(
    (item) => item.id === submission.assignmentId,
  )

  const appended = appendXp(data, {
    schoolId: student.schoolId,
    studentId: student.id,
    classId: assignment?.classId ?? student.classId,
    kind,
    points: base,
    refId,
    earnedAt,
  })

  const messages: string[] = []
  if (appended.added) {
    const dayUsed = studentXpToday(appended.data, student.id, dayKey())
    if (dayUsed >= DAILY_CAP) {
      messages.push(
        "You have earned today's XP. Your work still counts for your stars.",
      )
    }
  }

  return {
    data: appended.data,
    points: appended.points,
    messages,
  }
}

export function awardBandUpXp(
  data: Data,
  studentId: string,
  before: Map<string, Band>,
  earnedAt: string,
): { data: Data; points: number } {
  const student = data.students.find((item) => item.id === studentId)
  if (!student) return { data, points: 0 }

  let points = 0
  let next = data
  const bands: Band[] = ["Practising", "Secure", "Mastered"]

  for (const [subtopicId, oldBand] of before) {
    const progress = next.progress.find(
      (row) => row.studentId === studentId && row.subtopicId === subtopicId,
    )
    if (!progress) continue
    const newBand =
      progress.bestBand ??
      statusBand(progress.mastery, progress.evidenceCount, progress.confidence)
    for (const band of bands) {
      if (
        bandRank(band) > bandRank(oldBand) &&
        bandRank(band) <= bandRank(newBand)
      ) {
        const added = appendXp(next, {
          schoolId: student.schoolId,
          studentId: student.id,
          classId: student.classId,
          kind: "bandUp",
          points: 25,
          refId: `${subtopicId}:${band}`,
          earnedAt,
        })
        if (added.added) points += added.points
        next = added.data
      }
    }
  }

  return { data: next, points }
}

function bandRank(band: Band) {
  const order: Record<Band, number> = {
    "Not started": 0,
    Learning: 1,
    Practising: 2,
    Secure: 3,
    Mastered: 4,
  }
  return order[band]
}

export function awardXpForRecitation(data: Data, mark: RecitationMark) {
  const student = data.students.find((item) => item.id === mark.studentId)
  if (!student) return { data, points: 0 }

  const points = 10 + 4 * mark.rating
  const appended = appendXp(data, {
    schoolId: student.schoolId,
    studentId: student.id,
    classId: mark.classId,
    kind: "recitation",
    points,
    refId: mark.id,
    earnedAt: mark.at,
  })

  return { data: appended.data, points: appended.points }
}

export function ensureStudentStats(data: Data): Data {
  let next = data
  for (const student of data.students) {
    if (!data.studentStats.some((item) => item.studentId === student.id)) {
      next = recomputeStudentStats(next, student.id)
    }
  }
  if (!next.xpEntries) next = { ...next, xpEntries: [] }
  return next
}

export function levelProgress(totalXp: number) {
  const level = levelFromTotal(totalXp)
  const currentFloor = xpForLevel(level)
  const nextCeiling = xpForLevel(level + 1)
  const span = nextCeiling - currentFloor
  const into = totalXp - currentFloor
  return {
    level,
    totalXp,
    toNext: Math.max(0, nextCeiling - totalXp),
    progress: span > 0 ? into / span : 0,
  }
}

export function updateProgressBands(data: Data, studentId: string): Data {
  return {
    ...data,
    progress: data.progress.map((row) => {
      if (row.studentId !== studentId) return row
      const band = statusBand(row.mastery, row.evidenceCount, row.confidence)
      const bestBand = maxBand(row.bestBand ?? band, band)
      return {
        ...row,
        bestBand,
        stars: starsForBand(bestBand),
      }
    }),
  }
}