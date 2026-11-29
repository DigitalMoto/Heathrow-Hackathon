import { bandFill, bandOfMean } from "@/lib/teacher/format"
import { studentProgress, subjectTree, subtopicPath } from "@/lib/teacher/read"
import type { Band, Data } from "@/lib/teacher/types"
import { subjectSnapshots } from "@/lib/learning/outcomes"

export type TopicStrengthRow = {
  topicId: string
  subjectName: string
  topicName: string
  mastery: number
  band: Band
  struggling: boolean
  evidenceCount: number
}

export type StudentStrengthProfile = {
  subjects: ReturnType<typeof subjectSnapshots>
  strong: TopicStrengthRow[]
  developing: TopicStrengthRow[]
  gaps: TopicStrengthRow[]
  strongestLabel: string | null
  weakestLabel: string | null
}

function topicRows(data: Data, studentId: string, schoolId: string): TopicStrengthRow[] {
  const tree = subjectTree(data, schoolId)
  const rows: TopicStrengthRow[] = []
  for (const subject of tree) {
    for (const topic of subject.topics) {
      const cells = topic.subtopics
        .map((subtopic) => studentProgress(data, studentId, subtopic.id))
        .filter((row) => row && !row.exempt && row.evidenceCount > 0)
      if (!cells.length) continue
      const mastery = Math.round(cells.reduce((sum, row) => sum + (row?.mastery ?? 0), 0) / cells.length)
      const struggling = cells.some((row) => row?.struggling)
      const evidenceCount = cells.reduce((sum, row) => sum + (row?.evidenceCount ?? 0), 0)
      rows.push({
        topicId: topic.id,
        subjectName: subject.name,
        topicName: topic.name,
        mastery,
        band: bandOfMean(mastery),
        struggling,
        evidenceCount,
      })
    }
  }
  return rows.sort((a, b) => b.mastery - a.mastery)
}

export function studentStrengthProfile(
  data: Data,
  studentId: string,
  schoolId: string,
): StudentStrengthProfile {
  const subjects = subjectSnapshots(data, studentId, schoolId)
  const topics = topicRows(data, studentId, schoolId)
  const strong = topics.filter((item) => item.mastery >= 70 && !item.struggling)
  const gaps = topics.filter((item) => item.mastery < 50 || item.struggling)
  const developing = topics.filter(
    (item) => !strong.includes(item) && !gaps.includes(item),
  )
  const strongest =
    strong[0] ??
    topics.find((item) => item.mastery >= 55) ??
    topics[0]
  const weakest =
    gaps[gaps.length - 1] ??
    [...topics].sort((a, b) => a.mastery - b.mastery)[0]
  return {
    subjects,
    strong,
    developing,
    gaps,
    strongestLabel: strongest ? `${strongest.subjectName} · ${strongest.topicName}` : null,
    weakestLabel: weakest ? `${weakest.subjectName} · ${weakest.topicName}` : null,
  }
}

export function studentStrengthSummary(data: Data, studentId: string, schoolId: string) {
  const profile = studentStrengthProfile(data, studentId, schoolId)
  const withEvidence = profile.subjects.filter((item) => item.band !== "Not started")
  const strongSubject = [...withEvidence].sort((a, b) => b.mastery - a.mastery)[0]
  const weakSubject = [...withEvidence]
    .filter((item) => item.mastery < 55 || item.struggling)
    .sort((a, b) => a.mastery - b.mastery)[0]
  const overallMastery = withEvidence.length
    ? Math.round(withEvidence.reduce((sum, item) => sum + item.mastery, 0) / withEvidence.length)
    : null
  const overallBand = overallMastery != null ? bandOfMean(overallMastery) : null
  return {
    strongIn: strongSubject?.name ?? null,
    needsWork: weakSubject?.name ?? null,
    overallMastery,
    overallBand,
    profile,
  }
}

export type DashboardStudentRow = {
  studentId: string
  displayName: string
  classId: string
  className: string
  strongIn: string | null
  needsWork: string | null
  overallMastery: number | null
  overallBand: Band | null
}

export function dashboardStudentRows(
  data: Data,
  classIds: string[],
  schoolId: string,
  limitPerClass = 8,
): DashboardStudentRow[] {
  const rows: DashboardStudentRow[] = []
  for (const classId of classIds) {
    const className = data.classes.find((item) => item.id === classId)?.name ?? classId
    const students = data.students
      .filter((item) => item.classId === classId && item.status !== "Archived")
      .sort((a, b) => a.displayName.localeCompare(b.displayName))
    for (const student of students.slice(0, limitPerClass)) {
      const summary = studentStrengthSummary(data, student.id, schoolId)
      rows.push({
        studentId: student.id,
        displayName: student.displayName,
        classId,
        className,
        strongIn: summary.strongIn,
        needsWork:
          summary.needsWork && summary.needsWork !== summary.strongIn
            ? summary.needsWork
            : null,
        overallMastery: summary.overallMastery,
        overallBand: summary.overallBand,
      })
    }
  }
  return rows
}

export function topicBandStyle(band: Band) {
  return bandFill[band]
}

export function classStrengthSpread(data: Data, classId: string, schoolId: string) {
  const students = data.students.filter(
    (item) => item.classId === classId && item.status !== "Archived",
  )
  const bySubject = new Map<string, { studentId: string; displayName: string; mastery: number }[]>()
  for (const student of students) {
    for (const row of subjectSnapshots(data, student.id, schoolId)) {
      if (row.band === "Not started") continue
      const list = bySubject.get(row.name) ?? []
      list.push({ studentId: student.id, displayName: student.displayName, mastery: row.mastery })
      bySubject.set(row.name, list)
    }
  }
  return [...bySubject.entries()]
    .map(([name, list]) => {
      const sorted = [...list].sort((a, b) => b.mastery - a.mastery)
      return { subjectName: name, top: sorted[0], spread: sorted[0].mastery - sorted[sorted.length - 1].mastery }
    })
    .filter((item) => item.spread >= 12)
    .sort((a, b) => b.spread - a.spread)
    .slice(0, 4)
}

export function subtopicStrengthLabel(data: Data, studentId: string, subtopicId: string) {
  const row = studentProgress(data, studentId, subtopicId)
  if (!row || row.exempt || row.evidenceCount < 1) return null
  const path = subtopicPath(data, subtopicId)
  return {
    mastery: Math.round(row.mastery),
    band: bandOfMean(row.mastery),
    subjectName: path.subject?.name,
    topicName: path.topic?.name,
    subtopicName: path.subtopic?.name,
  }
}