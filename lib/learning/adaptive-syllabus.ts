import { adaptivePlan } from "@/lib/learning/outcomes"
import { subtopicOpenForStudent } from "@/lib/learning/next-up"
import { formatDay, todayIso } from "@/lib/teacher/format"
import { activeStudents, studentProgress, subtopicPath, subjectTree } from "@/lib/teacher/read"
import type { Data, Student } from "@/lib/teacher/types"

export type SyllabusAdjustment = {
  id: string
  date: string
  subjectName: string
  subtopicName: string
  mechanism: "Class scheme" | "Open for this student" | "Focus point" | "Next up"
  reason: string
}

export const ADAPTIVE_SCHEME_SINCE = "2026-11-23"

function weakSubjectIds(data: Data, studentId: string, schoolId: string) {
  const plan = adaptivePlan(data, studentId, schoolId, data.students.find((s) => s.id === studentId)?.classId ?? "")
  const ids = new Set<string>()
  for (const name of plan.weakSubjects) {
    const subject = data.subjects.find((item) => item.name === name)
    if (subject) ids.add(subject.id)
  }
  return ids
}

export function syllabusAdjustmentsForStudent(
  data: Data,
  student: Student,
): SyllabusAdjustment[] {
  const weakIds = weakSubjectIds(data, student.id, student.schoolId)
  const plan = adaptivePlan(data, student.id, student.schoolId, student.classId)
  const rows: SyllabusAdjustment[] = []
  const seen = new Set<string>()

  function push(row: SyllabusAdjustment) {
    if (seen.has(row.id)) return
    seen.add(row.id)
    rows.push(row)
  }

  for (const row of data.scheme) {
    if (row.classId !== student.classId || !row.open || !row.openedAt) continue
    if (row.openedAt < ADAPTIVE_SCHEME_SINCE) continue
    const path = subtopicPath(data, row.subtopicId)
    if (!path.subject || !path.subtopic) continue
    if (weakIds.size && !weakIds.has(path.subject.id)) continue
    const classWide = data.scheme.some(
      (item) =>
        item.classId === student.classId &&
        item.subtopicId === row.subtopicId &&
        item.open &&
        item.openedAt &&
        item.openedAt >= ADAPTIVE_SCHEME_SINCE,
    )
    if (!classWide) continue
    push({
      id: `scheme-${row.subtopicId}`,
      date: row.openedAt,
      subjectName: path.subject.name,
      subtopicName: path.subtopic.name,
      mechanism: "Class scheme",
      reason:
        weakIds.size > 0
          ? `Class results were weaker in ${path.subject.name}. Sabaq opened this topic for everyone in the scheme.`
          : "Opened in the class scheme for this term.",
    })
  }

  for (const exception of data.exceptions) {
    if (exception.studentId !== student.id || exception.mode !== "open") continue
    const path = subtopicPath(data, exception.subtopicId)
    if (!path.subject || !path.subtopic) continue
    const alreadyClassOpen = data.scheme.some(
      (item) => item.classId === student.classId && item.subtopicId === exception.subtopicId && item.open,
    )
    if (alreadyClassOpen) continue
    push({
      id: `exception-${exception.subtopicId}`,
      date: ADAPTIVE_SCHEME_SINCE,
      subjectName: path.subject.name,
      subtopicName: path.subtopic.name,
      mechanism: "Open for this student",
      reason: `Personal plan: extra ${path.subject.name} because this student is below the class average here.`,
    })
  }

  for (const focus of data.focus) {
    if (focus.status !== "Open") continue
    if (focus.scope === "student" && focus.studentId === student.id) {
      const path = subtopicPath(data, focus.subtopicId)
      if (!path.subtopic) continue
      push({
        id: `focus-${focus.id}`,
        date: focus.openedAt,
        subjectName: path.subject?.name ?? "Curriculum",
        subtopicName: path.subtopic.name,
        mechanism: "Focus point",
        reason:
          focus.kind === "Struggling"
            ? "Sabaq flagged this subtopic after low results and added it to Next up."
            : focus.note || "Teacher focus on this subtopic.",
      })
    }
  }

  for (const subtopicId of plan.newlyOpened) {
    const path = subtopicPath(data, data.subtopics.find((s) => s.name === subtopicId)?.id ?? "")
    if (!path.subtopic) {
      const byName = data.subtopics.find((s) => s.name === subtopicId)
      if (!byName) continue
      const full = subtopicPath(data, byName.id)
      if (!full.subtopic) continue
      push({
        id: `next-${byName.id}`,
        date: ADAPTIVE_SCHEME_SINCE,
        subjectName: full.subject?.name ?? "Curriculum",
        subtopicName: full.subtopic.name,
        mechanism: "Next up",
        reason: `Now on ${student.displayName}'s plan after their recent results.`,
      })
    }
  }

  const struggling = data.progress.filter(
    (item) => item.studentId === student.id && item.struggling && subtopicOpenForStudent(data, student, item.subtopicId),
  )
  for (const row of struggling) {
    const path = subtopicPath(data, row.subtopicId)
    if (!path.subtopic) continue
    push({
      id: `struggling-${row.subtopicId}`,
      date: row.lastResultAt ?? ADAPTIVE_SCHEME_SINCE,
      subjectName: path.subject?.name ?? "Curriculum",
      subtopicName: path.subtopic.name,
      mechanism: "Next up",
      reason: "More practice here is prioritised on Home and Work until results improve.",
    })
  }

  return rows.sort((a, b) => b.date.localeCompare(a.date))
}

export function adaptivePlanSummary(data: Data, student: Student) {
  const plan = adaptivePlan(data, student.id, student.schoolId, student.classId)
  const adjustments = syllabusAdjustmentsForStudent(data, student)
  const personal = adjustments.filter((item) => item.mechanism === "Open for this student")
  const headline =
    personal.length > 0
      ? `Personal syllabus: ${personal.length} extra topic${personal.length === 1 ? "" : "s"} in ${plan.weakSubjects[0] ?? "weak areas"}`
      : plan.weakSubjects.length
        ? `Class plan shifts toward ${plan.weakSubjects.join(" and ")}`
        : "Following the class scheme"
  const detail = plan.detail
  return { plan, adjustments, headline, detail }
}

export function formatAdjustmentLine(item: SyllabusAdjustment) {
  return `${formatDay(item.date)} · ${item.mechanism}: ${item.subtopicName} (${item.subjectName})`
}

export type ClassSyllabusProposal = {
  subjectName: string
  subtopicId: string
  subtopicName: string
  strugglingCount: number
  reason: string
}

export function classSyllabusProposals(
  data: Data,
  classId: string,
  schoolId: string,
  columns: { label: string; subtopicIds: string[] }[],
): ClassSyllabusProposal[] {
  const students = activeStudents(data, classId)
  if (!students.length || !columns.length) return []

  const today = todayIso()
  const alreadyOpen = new Set(
    data.scheme.filter((row) => row.classId === classId && row.open).map((row) => row.subtopicId),
  )
  const tree = subjectTree(data, schoolId)
  const out: ClassSyllabusProposal[] = []

  for (const column of columns) {
    const strugglingCount = students.filter((student) =>
      column.subtopicIds.some((id) => studentProgress(data, student.id, id)?.struggling),
    ).length
    if (strugglingCount < 2) continue

    const subject = tree.find((item) => item.name === column.label || item.id === column.label)
      ?? tree.find((item) =>
          item.topics.some((topic) =>
            topic.subtopics.some((st) => column.subtopicIds.includes(st.id)),
          ),
        )
    if (!subject) continue

    const closed = subject.topics
      .flatMap((topic) => topic.subtopics)
      .filter((item) => !alreadyOpen.has(item.id))
      .sort((a, b) => a.order - b.order)
      .slice(0, 2)

    for (const subtopic of closed) {
      out.push({
        subjectName: subject.name,
        subtopicId: subtopic.id,
        subtopicName: subtopic.name,
        strugglingCount,
        reason: `${strugglingCount} students struggling in ${column.label}. Opening ${subtopic.name} gives them more practice here.`,
      })
    }
  }

  const seen = new Set<string>()
  return out.filter((item) => {
    if (seen.has(item.subtopicId) || alreadyOpen.has(item.subtopicId)) return false
    seen.add(item.subtopicId)
    return true
  })
}