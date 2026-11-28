import { bandOfMean, formatDay } from "@/lib/teacher/format"
import { studentProgress, subtopicPath } from "@/lib/teacher/read"
import type { Assessment, Band, Data, Question, Student, Submission } from "@/lib/teacher/types"

export type MotionSetting = "Auto" | "Calm" | "Full"

export type NextCard = {
  key: string
  kind: "Due work" | "Focus point" | "Practise" | "Review" | "Build up" | "New"
  title: string
  where: string
  why: string
  subtopicId: string
  stars: number
  dim: boolean
  due?: string
  late?: boolean
  action: string
  submissionId?: string
  lessonId?: string
}

const words: Record<Band, string> = {
  "Not started": "Not started",
  Learning: "Getting going",
  Practising: "Practising",
  Secure: "Got it",
  Mastered: "Mastered",
}

export function studentWord(band: Band) {
  return words[band]
}

export function starCount(band: Band) {
  if (band === "Mastered") return 3
  if (band === "Secure") return 2
  if (band === "Practising") return 1
  return 0
}

export function levelOf(totalXp: number) {
  return Math.floor((1 + Math.sqrt(1 + totalXp / 12.5)) / 2)
}

export function xpToNext(totalXp: number) {
  const level = levelOf(totalXp)
  const start = 50 * (level - 1) * level
  const next = 50 * level * (level + 1)
  return { level, into: totalXp - start, span: next - start, left: next - totalXp }
}

export function firstName(displayName: string) {
  return displayName.split(" ")[0] ?? displayName
}

export function weekdayName(value: string) {
  const date = new Date(value.length === 10 ? `${value}T12:00:00Z` : value)
  return new Intl.DateTimeFormat("en-GB", { weekday: "long", timeZone: "Europe/London" }).format(date)
}

function bandFor(data: Data, studentId: string, subtopicId: string) {
  const row = studentProgress(data, studentId, subtopicId)
  if (!row || row.evidenceCount === 0) return "Not started" as Band
  return bandOfMean(row.mastery)
}

export function markAnswer(question: Question, answer: string) {
  if (!answer) return { auto: undefined, marks: undefined }
  if (question.type === "Multiple choice") {
    const right = String(question.correctOption ?? 0)
    const ok = answer === right
    return { auto: ok ? ("Right" as const) : ("Wrong" as const), marks: ok ? question.marks : 0 }
  }
  if (question.type === "True or false") {
    const ok = (answer === "True") === Boolean(question.trueAnswer)
    return { auto: ok ? ("Right" as const) : ("Wrong" as const), marks: ok ? question.marks : 0 }
  }
  if (question.type === "Matching" && question.pairs) {
    const expected = question.pairs.map((pair) => `${pair.left}=${pair.right}`).join("|")
    const ok = answer === expected
    return { auto: ok ? ("Right" as const) : ("Wrong" as const), marks: ok ? question.marks : 0 }
  }
  if (question.type === "Ordering" && question.orderItems) {
    const ok = answer === question.orderItems.join("|")
    return { auto: ok ? ("Right" as const) : ("Wrong" as const), marks: ok ? question.marks : 0 }
  }
  if (question.type === "Fill the gap" && question.gapWords) {
    const ok = answer === question.gapWords.join("|")
    return { auto: ok ? ("Right" as const) : ("Wrong" as const), marks: ok ? question.marks : 0 }
  }
  return { auto: undefined, marks: undefined }
}

export function scoreOf(submission: Submission) {
  const marked = submission.items.filter((item) => item.auto)
  const earned = submission.items.reduce((sum, item) => sum + (item.marks ?? 0), 0)
  const max = submission.items.reduce((sum, item) => sum + item.max, 0)
  const waiting = submission.items.filter((item) => !item.auto && item.answer).length
  return { earned, max, waiting, marked: marked.length }
}

export function xpLines(input: { earned: number; max: number; late: boolean; kind: Assessment["kind"]; practice?: boolean; capped?: boolean }) {
  if (input.capped) return []
  if (input.practice) return [{ label: "Practice", amount: 10 }]
  const lines = [{ label: "Handed in", amount: 20 }]
  if (!input.late && input.kind !== "Exam") lines.push({ label: "On time", amount: 5 })
  if (input.kind === "Exam") lines.push({ label: "Exam", amount: 15 })
  if (input.max > 0) lines.push({ label: "Score", amount: Math.round((10 * input.earned) / input.max) })
  return lines
}

export function nextUp(data: Data, student: Student, now = Date.now()): NextCard[] {
  const cards: NextCard[] = []
  const seen = new Set<string>()
  const push = (card: NextCard) => {
    if (seen.has(card.subtopicId) || cards.length >= 5) return
    seen.add(card.subtopicId)
    cards.push(card)
  }

  for (const work of data.assignments) {
    if (!work.studentIds.includes(student.id)) continue
    if (new Date(work.opensAt).getTime() > now) continue
    const submission = data.submissions.find((item) => item.assignmentId === work.id && item.studentId === student.id)
    if (submission && submission.status !== "Not started") continue
    const assessment = data.assessments.find((item) => item.id === work.assessmentId)
    if (!assessment || assessment.paper) continue
    const subtopicId = data.questions.find((item) => item.id === assessment.questionIds[0])?.subtopicIds[0] ?? "sub-idgham"
    const path = subtopicPath(data, subtopicId)
    const late = new Date(work.dueAt).getTime() < now
    const day = weekdayName(work.dueAt)
    push({
      key: work.id,
      kind: "Due work",
      title: assessment.title,
      where: [path.subject?.name, path.topic?.name].filter(Boolean).join(" · "),
      why: late
        ? `${assessment.title} was due ${day}. Late work still counts.`
        : `Due ${day}: ${assessment.title}. It practises ${path.subtopic?.name ?? "this work"}.`,
      subtopicId,
      stars: starCount(bandFor(data, student.id, subtopicId)),
      dim: false,
      due: late ? "Late" : formatDay(work.dueAt),
      late,
      action: submission?.items.some((item) => item.answer) ? "Carry on" : assessment.kind === "Exam" ? "Start" : "Start",
      submissionId: submission?.id,
    })
  }

  for (const focus of data.focus) {
    if (focus.status !== "Open") continue
    if (focus.scope === "student" && focus.studentId !== student.id) continue
    if (focus.classId !== student.classId) continue
    const path = subtopicPath(data, focus.subtopicId)
    const name = path.subtopic?.name ?? "This"
    const teacher = data.staff.find((item) => item.id === focus.madeBy)?.fullName
    const why = focus.kind === "Struggling"
      ? `${name} is tricky right now. A short practice will help.`
      : teacher && focus.note
        ? `${teacher} picked ${name} for you: ${focus.note}.`
        : teacher
          ? `Your teacher would like you to practise ${name}.`
          : `${name} is tricky right now. A short practice will help.`
    push({
      key: focus.id,
      kind: "Focus point",
      title: name,
      where: [path.subject?.name, path.topic?.name].filter(Boolean).join(" · "),
      why,
      subtopicId: focus.subtopicId,
      stars: starCount(bandFor(data, student.id, focus.subtopicId)),
      dim: false,
      action: path.subtopic?.teacherLed ? "Record" : "Practise",
    })
  }

  for (const row of data.progress.filter((item) => item.studentId === student.id && !item.exempt)) {
    const path = subtopicPath(data, row.subtopicId)
    const name = path.subtopic?.name ?? "This"
    if (row.struggling) {
      push({
        key: `practise-${row.subtopicId}`,
        kind: "Practise",
        title: name,
        where: [path.subject?.name, path.topic?.name].filter(Boolean).join(" · "),
        why: `${name} is tricky right now. A short practice will help.`,
        subtopicId: row.subtopicId,
        stars: starCount(bandFor(data, student.id, row.subtopicId)),
        dim: false,
        action: "Practise",
      })
    }
    if (row.reviewDue) {
      push({
        key: `review-${row.subtopicId}`,
        kind: "Review",
        title: name,
        where: [path.subject?.name, path.topic?.name].filter(Boolean).join(" · "),
        why: `You last did ${name} a while ago. A quick refresh keeps your stars shining.`,
        subtopicId: row.subtopicId,
        stars: starCount(bandFor(data, student.id, row.subtopicId)),
        dim: true,
        action: path.subtopic?.teacherLed ? "Record" : "Try again",
      })
    }
    const band = bandFor(data, student.id, row.subtopicId)
    if (band === "Learning" || band === "Practising") {
      push({
        key: `build-${row.subtopicId}`,
        kind: "Build up",
        title: name,
        where: [path.subject?.name, path.topic?.name].filter(Boolean).join(" · "),
        why: band === "Learning"
          ? `You have started ${name}. Another go will help it stick.`
          : `${name} is nearly there. A good result or two will make it Got it.`,
        subtopicId: row.subtopicId,
        stars: starCount(band),
        dim: false,
        action: "Keep going",
      })
    }
  }

  return cards
}

export type BoardRow = {
  studentId: string
  name: string
  xp: number
  level: number
  tile: number
  rank: number
  joint: boolean
}

export function ranked(rows: Omit<BoardRow, "rank" | "joint">[]): BoardRow[] {
  const sorted = [...rows].sort((a, b) => b.xp - a.xp || a.name.localeCompare(b.name))
  let lastXp = -1
  let lastRank = 0
  return sorted.map((row, index) => {
    const rank = row.xp === lastXp ? lastRank : index + 1
    const joint = sorted.filter((item) => item.xp === row.xp).length > 1
    lastXp = row.xp
    lastRank = rank
    return { ...row, rank, joint }
  })
}

export function visibleBoard(rows: BoardRow[], selfId: string) {
  const top = rows.filter((row) => row.rank <= 10)
  const self = rows.find((row) => row.studentId === selfId)
  if (!self || self.rank <= 10) return { top, around: [] as BoardRow[], gap: false, nextXp: 0, wait: 0 }
  const around = rows.filter((row) => row.rank >= self.rank - 2 && row.rank <= self.rank && row.rank > 10)
  const above = rows.filter((row) => row.rank === self.rank - 1 || (row.rank < self.rank && row.rank >= self.rank - 2))
  const next = above[0]
  return { top, around: around.length ? around : [self], gap: true, nextXp: next ? self.xp - next.xp : 0, wait: next ? next.xp - self.xp : 0 }
}
