import { bandOfMean } from "@/lib/teacher/format"
import { studentProgress, subtopicPath, subjectTree } from "@/lib/teacher/read"
import type { Assessment, Band, Data, SubmissionStatus } from "@/lib/teacher/types"

export type OutcomeItem = {
  assignmentId: string
  assessmentId: string
  title: string
  kind: Assessment["kind"]
  paper: boolean
  dueAt: string
  status: SubmissionStatus | "Not started"
  late?: boolean
  score?: { earned: number; max: number }
  subjects?: { name: string; earned: number; max: number }[]
}

export type SubjectSnapshot = {
  subjectId: string
  name: string
  mastery: number
  band: Band
  struggling: boolean
}

export type AdaptivePlan = {
  headline: string
  detail: string
  weakSubjects: string[]
  newlyOpened: string[]
  nextFocus: string[]
}

function submissionFor(data: Data, assignmentId: string, studentId: string) {
  return data.submissions.find((item) => item.assignmentId === assignmentId && item.studentId === studentId)
}

function scoreFromSubmission(data: Data, studentId: string, assignmentId: string) {
  const submission = submissionFor(data, assignmentId, studentId)
  if (!submission || submission.status === "Not started") return undefined
  const earned = submission.items.reduce((sum, item) => sum + (item.marks ?? 0), 0)
  const max = submission.items.reduce((sum, item) => sum + item.max, 0)
  if (!max) return undefined
  const subjects = new Map<string, { earned: number; max: number }>()
  for (const item of submission.items) {
    const subtopicId = item.subtopicId ?? data.questions.find((q) => q.id === item.questionId)?.subtopicIds[0]
    if (!subtopicId) continue
    const path = subtopicPath(data, subtopicId)
    const name = path.subject?.name ?? "Other"
    const row = subjects.get(name) ?? { earned: 0, max: 0 }
    row.earned += item.marks ?? 0
    row.max += item.max
    subjects.set(name, row)
  }
  return {
    earned,
    max,
    subjects: [...subjects.entries()].map(([name, value]) => ({ name, ...value })),
  }
}

export function studentOutcomes(data: Data, studentId: string): OutcomeItem[] {
  const rows: OutcomeItem[] = []
  for (const work of data.assignments) {
    if (!work.studentIds.includes(studentId)) continue
    const assessment = data.assessments.find((item) => item.id === work.assessmentId)
    if (!assessment) continue
    const submission = submissionFor(data, work.id, studentId)
    const status = submission?.status ?? "Not started"
    const scored = scoreFromSubmission(data, studentId, work.id)
    rows.push({
      assignmentId: work.id,
      assessmentId: assessment.id,
      title: assessment.title,
      kind: assessment.kind,
      paper: assessment.paper,
      dueAt: work.dueAt,
      status,
      late: submission?.late,
      score: scored ? { earned: scored.earned, max: scored.max } : undefined,
      subjects: scored?.subjects,
    })
  }
  return rows.sort(
    (a, b) => new Date(b.dueAt).getTime() - new Date(a.dueAt).getTime() || (a.kind === "Exam" ? -1 : 1),
  )
}

export function subjectSnapshots(data: Data, studentId: string, schoolId: string): SubjectSnapshot[] {
  const tree = subjectTree(data, schoolId)
  return tree.map((subject) => {
    const subtopicIds = subject.topics.flatMap((topic) => topic.subtopics.map((item) => item.id))
    const rows = subtopicIds
      .map((id) => studentProgress(data, studentId, id))
      .filter((row) => row && !row.exempt && row.evidenceCount > 0)
    if (!rows.length) {
      return { subjectId: subject.id, name: subject.name, mastery: 0, band: "Not started" as Band, struggling: false }
    }
    const mastery = Math.round(rows.reduce((sum, row) => sum + (row?.mastery ?? 0), 0) / rows.length)
    const struggling = rows.some((row) => row?.struggling)
    return { subjectId: subject.id, name: subject.name, mastery, band: bandOfMean(mastery), struggling }
  })
}

const ADAPTIVE_OPEN_AFTER = "2026-11-23"

export function adaptivePlan(data: Data, studentId: string, schoolId: string, classId: string): AdaptivePlan {
  const snapshots = subjectSnapshots(data, studentId, schoolId)
  const withEvidence = snapshots.filter((item) => item.band !== "Not started")
  const sorted = [...withEvidence].sort((a, b) => a.mastery - b.mastery)
  const weak = sorted.filter((item) => item.mastery < 55 || item.struggling).slice(0, 2)
  const weakNames = weak.map((item) => item.name)
  const weakSubjectIds = new Set(weak.map((item) => item.subjectId))

  const newlyOpened = data.scheme
    .filter((row) => row.classId === classId && row.open && row.openedAt && row.openedAt >= ADAPTIVE_OPEN_AFTER)
    .map((row) => subtopicPath(data, row.subtopicId))
    .filter((path) => path.subject && weakSubjectIds.has(path.subject.id))
    .map((path) => path.subtopic?.name)
    .filter((name): name is string => Boolean(name))

  const nextFocus = data.focus
    .filter((item) => item.status === "Open" && item.classId === classId && (item.studentId === studentId || item.scope === "class"))
    .map((item) => subtopicPath(data, item.subtopicId).subtopic?.name)
    .filter((name): name is string => Boolean(name))
    .slice(0, 3)

  const headline = weakNames.length
    ? `More time on ${weakNames.join(" and ")}`
    : "Your plan follows what you have done so far"
  const detail =
    weakNames.length && newlyOpened.length
      ? `Your autumn exam showed ${weakNames[0]} needs more practice. Sabaq opened ${newlyOpened.length} extra topics there and put them on your Next up cards.`
      : weakNames.length
        ? `Your results show ${weakNames.join(" and ")} could use more practice. Next up will keep offering work there.`
        : "Keep going with homework and class work. Sabaq will shift your plan when something needs more practice."

  return { headline, detail, weakSubjects: weakNames, newlyOpened, nextFocus }
}