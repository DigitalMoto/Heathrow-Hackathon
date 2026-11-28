import { formatDay, todayIso } from "@/lib/teacher/format"
import { hasContent, studentProgress } from "@/lib/teacher/read"
import type { Data, Student } from "@/lib/teacher/types"

const london = "Europe/London"

export type NextUpKind =
  | "Due work"
  | "Focus point"
  | "Practise"
  | "Review"
  | "Build up"
  | "New"

export type NextUpCard = {
  key: string
  kind: NextUpKind
  tier: number
  priority: number
  subtopicId?: string
  subtopicName?: string
  title?: string
  why: string
  assignmentId?: string
  focusPointId?: string
  action?: "work" | "practice"
}

const AUTO_TYPES = new Set([
  "Multiple choice",
  "True or false",
  "Matching",
  "Ordering",
  "Fill the gap",
])

function weekdayLabel(value: string) {
  const date = new Date(value.length === 10 ? `${value}T12:00:00Z` : value)
  return new Intl.DateTimeFormat("en-GB", {
    weekday: "long",
    timeZone: london,
  }).format(date)
}

function daysBetween(from: string, to: string) {
  const start = new Date(from.length === 10 ? `${from}T12:00:00Z` : from)
  const end = new Date(to.length === 10 ? `${to}T12:00:00Z` : to)
  return Math.max(0, Math.round((end.getTime() - start.getTime()) / (24 * 60 * 60 * 1000)))
}

function subtopicName(data: Data, subtopicId: string) {
  return data.subtopics.find((item) => item.id === subtopicId)?.name ?? "this topic"
}

function exceptionMode(data: Data, studentId: string, subtopicId: string) {
  return data.exceptions.find(
    (item) => item.studentId === studentId && item.subtopicId === subtopicId,
  )?.mode
}

function schemeOpen(data: Data, classId: string, subtopicId: string) {
  return data.scheme.some(
    (row) => row.classId === classId && row.subtopicId === subtopicId && row.open,
  )
}

export function subtopicOpenForStudent(
  data: Data,
  student: Student,
  subtopicId: string,
) {
  const mode = exceptionMode(data, student.id, subtopicId)
  if (mode === "lock") return false
  const row = studentProgress(data, student.id, subtopicId)
  if (row?.exempt) return false
  if (mode === "open") return true
  if (schemeOpen(data, student.classId, subtopicId)) return true
  if (row && row.evidenceCount > 0) return true
  return false
}

function prerequisitesMet(data: Data, studentId: string, subtopicId: string) {
  const subtopic = data.subtopics.find((item) => item.id === subtopicId)
  if (!subtopic?.prerequisiteIds.length) return true
  return subtopic.prerequisiteIds.every((id) => {
    const row = studentProgress(data, studentId, id)
    return (row?.mastery ?? 0) >= 60
  })
}

function curriculumOrder(data: Data, subtopicId: string) {
  const subtopic = data.subtopics.find((item) => item.id === subtopicId)
  const topic = data.topics.find((item) => item.id === subtopic?.topicId)
  const subject = data.subjects.find((item) => item.id === topic?.subjectId)
  return (
    (subject?.name ?? "") +
    topic?.order.toString().padStart(3, "0") +
    subtopic?.order.toString().padStart(3, "0")
  )
}

function openedAt(data: Data, student: Student, subtopicId: string) {
  const row = data.scheme.find(
    (item) => item.classId === student.classId && item.subtopicId === subtopicId,
  )
  return row?.openedAt ?? "9999-12-31"
}

function staffDisplay(data: Data, staffId: string) {
  const staff = data.staff.find((item) => item.id === staffId)
  return staff?.fullName.split(" ")[0] ?? "Your teacher"
}

function subtopicsForAssignment(data: Data, assessmentId: string) {
  const assessment = data.assessments.find((item) => item.id === assessmentId)
  if (!assessment) return []
  const ids = new Set<string>()
  for (const questionId of assessment.questionIds) {
    const question = data.questions.find((item) => item.id === questionId)
    question?.subtopicIds.forEach((id) => ids.add(id))
  }
  return [...ids]
}

function bestSubtopicForAssignment(data: Data, assessmentId: string) {
  const ids = subtopicsForAssignment(data, assessmentId)
  return ids.sort((a, b) => curriculumOrder(data, a).localeCompare(curriculumOrder(data, b)))[0]
}

function canPractice(data: Data, subtopicId: string) {
  const count = data.questions.filter(
    (item) =>
      !item.archived &&
      item.review.status === "Approved" &&
      item.subtopicIds.includes(subtopicId) &&
      AUTO_TYPES.has(item.type),
  ).length
  return count >= 3
}

export function buildNextUp(
  data: Data,
  studentId: string,
  options?: { staff?: boolean; count?: number },
): NextUpCard[] {
  const student = data.students.find((item) => item.id === studentId)
  if (!student) return []

  const staff = options?.staff ?? false
  const limit = options?.count ?? 5
  const now = Date.now()
  const today = todayIso()
  const candidates: NextUpCard[] = []
  const covered = new Set<string>()

  for (const assignment of data.assignments) {
    if (!assignment.studentIds.includes(studentId)) continue
    if (new Date(assignment.opensAt).getTime() > now) continue
    const submission = data.submissions.find(
      (item) =>
        item.assignmentId === assignment.id && item.studentId === studentId,
    )
    if (submission && submission.status !== "Not started") continue
    const assessment = data.assessments.find(
      (item) => item.id === assignment.assessmentId,
    )
    if (!assessment) continue

    const subtopicId = bestSubtopicForAssignment(data, assessment.id)
    subtopicsForAssignment(data, assessment.id).forEach((id) => covered.add(id))
    const due = new Date(assignment.dueAt).getTime()
    const overdue = now > due
    const hoursLeft = Math.max(0, (due - now) / (60 * 60 * 1000))
    const urgency = overdue ? 0.99 : Math.max(0.05, 0.9 * (1 - hoursLeft / 168))
    const priority = 500 + 100 * urgency
    const subtopic = subtopicName(data, subtopicId ?? "")
    const why = staff
      ? overdue
        ? `Overdue since ${formatDay(assignment.dueAt)}: ${assessment.title}, tagged ${subtopic}.`
        : `Due ${formatDay(assignment.dueAt)}: ${assessment.title}, tagged ${subtopic}.`
      : overdue
        ? `${assessment.title} was due ${weekdayLabel(assignment.dueAt)}. Late work still counts.`
        : `Due ${weekdayLabel(assignment.dueAt)}: ${assessment.title}. It practises ${subtopic}.`

    candidates.push({
      key: `assignment:${assignment.id}`,
      kind: "Due work",
      tier: 1,
      priority,
      subtopicId,
      subtopicName: subtopic,
      title: assessment.title,
      why,
      assignmentId: assignment.id,
      action: "work",
    })
  }

  for (const focus of data.focus) {
    if (focus.status !== "Open") continue
    if (focus.scope === "student" && focus.studentId !== studentId) continue
    if (focus.scope === "class" && focus.classId !== student.classId) continue
    if (focus.scope === "class" && !focus.studentId) continue
    if (covered.has(focus.subtopicId)) continue
    if (!subtopicOpenForStudent(data, student, focus.subtopicId)) continue

    const row = studentProgress(data, studentId, focus.subtopicId)
    const m = row?.mastery ?? 0
    const daysOpen = daysBetween(focus.openedAt, today)
    const urgency = 0.5 * (1 - m / 100) + 0.3 * (focus.pinned ? 1 : 0) + 0.19 * Math.min(1, daysOpen / 14)
    const name = subtopicName(data, focus.subtopicId)
    const teacher = staffDisplay(data, focus.madeBy)
    const why = staff
      ? `Focus point, ${focus.kind.toLowerCase()}: ${name}. ${focus.note}`
      : focus.kind === "Teacher" || focus.madeBy !== "Rule"
        ? focus.note
          ? `${teacher} picked ${name} for you: ${focus.note}`
          : `Your teacher would like you to practise ${name}.`
        : `${name} is tricky right now. A short practice will help.`

    candidates.push({
      key: `subtopic:${focus.subtopicId}`,
      kind: "Focus point",
      tier: 2,
      priority: 400 + 100 * urgency,
      subtopicId: focus.subtopicId,
      subtopicName: name,
      why,
      focusPointId: focus.id,
      action: canPractice(data, focus.subtopicId) ? "practice" : undefined,
    })
    covered.add(focus.subtopicId)
  }

  for (const subtopic of data.subtopics) {
    if (covered.has(subtopic.id)) continue
    if (!subtopicOpenForStudent(data, student, subtopic.id)) continue
    const row = studentProgress(data, student.id, subtopic.id)
    if (!row?.struggling) continue
    const openFocus = data.focus.some(
      (item) =>
        item.status === "Open" &&
        item.subtopicId === subtopic.id &&
        (item.studentId === studentId ||
          (item.scope === "class" && item.classId === student.classId)),
    )
    if (openFocus) continue
    const m = row.mastery
    const name = subtopic.name
    const priority = 300 + 100 * 0.99 * (1 - m / 100)
    candidates.push({
      key: `subtopic:${subtopic.id}`,
      kind: "Practise",
      tier: 3,
      priority,
      subtopicId: subtopic.id,
      subtopicName: name,
      why: staff
        ? `Struggling on ${name}: mastery ${Math.round(m)}.`
        : `${name} is tricky right now. A short practice will help.`,
      action: canPractice(data, subtopic.id) ? "practice" : undefined,
    })
    covered.add(subtopic.id)
  }

  for (const row of data.progress.filter((item) => item.studentId === studentId)) {
    if (covered.has(row.subtopicId)) continue
    if (!row.reviewDue || !row.nextReview) continue
    if (row.nextReview > today) continue
    if (!subtopicOpenForStudent(data, student, row.subtopicId)) continue
    const gap = row.reviewBox === 1 ? 3 : row.reviewBox === 2 ? 7 : 14
    const daysOverdue = daysBetween(row.nextReview, today)
    const m = row.mastery
    const urgency = 0.7 * Math.min(1, daysOverdue / gap) + 0.29 * (1 - m / 100)
    const name = subtopicName(data, row.subtopicId)
    const n = row.lastResultAt ? daysBetween(row.lastResultAt, today) : daysOverdue
    candidates.push({
      key: `subtopic:${row.subtopicId}`,
      kind: "Review",
      tier: 4,
      priority: 200 + 100 * urgency,
      subtopicId: row.subtopicId,
      subtopicName: name,
      why: staff
        ? `Review due: ${name}, box ${row.reviewBox ?? 1}, due ${row.nextReview}.`
        : `You secured ${name} ${n} days ago. A quick refresh keeps your stars shining.`,
      action: canPractice(data, row.subtopicId) ? "practice" : undefined,
    })
    covered.add(row.subtopicId)
  }

  for (const subtopic of data.subtopics) {
    if (covered.has(subtopic.id)) continue
    if (!subtopicOpenForStudent(data, student, subtopic.id)) continue
    const row = studentProgress(data, studentId, subtopic.id)
    if (!row || row.evidenceCount === 0) continue
    if (row.struggling) continue
    if (row.mastery >= 70) continue
    const name = subtopic.name
    const priority = 150 + 100 * 0.99 * (1 - row.mastery / 100)
    const learning = row.mastery < 40
    candidates.push({
      key: `subtopic:${subtopic.id}`,
      kind: "Build up",
      tier: 5,
      priority,
      subtopicId: subtopic.id,
      subtopicName: name,
      why: staff
        ? `Build up: ${name} at ${Math.round(row.mastery)} after ${row.evidenceCount} results.`
        : learning
          ? `You have started ${name}. Another go will help it stick.`
          : `${name} is nearly there. A good result or two will make it Got it.`,
      action: canPractice(data, subtopic.id) ? "practice" : undefined,
    })
    covered.add(subtopic.id)
  }

  const newCandidates = data.subtopics
    .filter((subtopic) => {
      if (covered.has(subtopic.id)) return false
      if (!subtopicOpenForStudent(data, student, subtopic.id)) return false
      if (!hasContent(data, subtopic.id)) return false
      if (!prerequisitesMet(data, studentId, subtopic.id)) return false
      const row = studentProgress(data, studentId, subtopic.id)
      if (row && row.evidenceCount > 0) return false
      return true
    })
    .sort((a, b) => {
      const byOpen = openedAt(data, student, a.id).localeCompare(openedAt(data, student, b.id))
      if (byOpen !== 0) return byOpen
      return curriculumOrder(data, a.id).localeCompare(curriculumOrder(data, b.id))
    })

  if (newCandidates[0]) {
    const subtopic = newCandidates[0]
    const prereq = subtopic.prerequisiteIds[0]
    const prereqName = prereq ? subtopicName(data, prereq) : ""
    const exceptionOpen = exceptionMode(data, studentId, subtopic.id) === "open"
    const index = 0
    const priority = 100 + 100 * (0.99 - 0.02 * index)
    candidates.push({
      key: `subtopic:${subtopic.id}`,
      kind: "New",
      tier: 6,
      priority,
      subtopicId: subtopic.id,
      subtopicName: subtopic.name,
      why: staff
        ? `New: ${subtopic.name}, open since ${formatDay(openedAt(data, student, subtopic.id))}.`
        : exceptionOpen
          ? `Your teacher opened ${subtopic.name} for you.`
          : prereqName
            ? `You are ready for ${subtopic.name}. You have finished ${prereqName}.`
            : `${subtopic.name} is open for you. Have a look.`,
      action: canPractice(data, subtopic.id) ? "practice" : undefined,
    })
  }

  const bySubtopic = new Map<string, NextUpCard>()
  for (const card of candidates.sort((a, b) => b.priority - a.priority)) {
    const bucket = card.assignmentId ? card.key : card.subtopicId ?? card.key
    if (!bySubtopic.has(bucket)) bySubtopic.set(bucket, card)
  }

  const ordered = [...bySubtopic.values()].sort((a, b) => {
    if (b.priority !== a.priority) return b.priority - a.priority
    return (a.subtopicId ?? "").localeCompare(b.subtopicId ?? "")
  })

  const sliced = ordered.slice(0, limit)
  if (!staff) {
    return sliced.map(
      (card): NextUpCard => ({
        key: card.key,
        kind: card.kind,
        tier: 0,
        priority: 0,
        subtopicId: card.subtopicId,
        subtopicName: card.subtopicName,
        title: card.title,
        why: card.why,
        assignmentId: card.assignmentId,
        focusPointId: card.focusPointId,
        action: card.action,
      }),
    )
  }
  return sliced
}