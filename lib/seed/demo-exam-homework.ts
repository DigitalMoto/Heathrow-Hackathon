import { starsForBand, statusBand } from "@/lib/learning/bands"
import type {
  Assessment,
  Assignment,
  Data,
  FocusPoint,
  Progress,
  SchemeRow,
  StudentException,
  Submission,
} from "@/lib/teacher/types"

const CLASS = "class-3a"
const SCHOOL = "school-demo"
const EXAM_ASSESSMENT = "assess-autumn-paper-3a"
const EXAM_WORK = "work-autumn-paper-3a"

const PAPER_SECTIONS = [
  { subtopicId: "sub-idgham", max: 10 },
  { subtopicId: "sub-oak-muslim-beliefs-2-allahs-nature", max: 10 },
  {
    subtopicId:
      "sub-oak-prophet-muhammad-how-does-he-inspire-muslims-today-1-the-childhood-of-prophet-muhammad",
    max: 10,
  },
] as const

const ADAPTIVE_OPENS = [
  "sub-oak-muslim-beliefs-3-prophethood",
  "sub-oak-muslim-beliefs-4-seal-of-the-prophets",
] as const

const ADAPTIVE_PERSONAL_ONLY = "sub-oak-muslim-beliefs-5-holy-books" as const

function fnv(key: string) {
  let hash = 2166136261
  for (let index = 0; index < key.length; index += 1) {
    hash ^= key.charCodeAt(index)
    hash = Math.imul(hash, 16777619)
  }
  return ((hash >>> 0) % 100000) / 100000
}

function marksForStudent(studentId: string, username: string) {
  if (username === "aminar") {
    return {
      "sub-idgham": 9,
      "sub-oak-muslim-beliefs-2-allahs-nature": 4,
      "sub-oak-prophet-muhammad-how-does-he-inspire-muslims-today-1-the-childhood-of-prophet-muhammad": 7,
    }
  }
  if (username === "rayank") {
    return {
      "sub-idgham": 5,
      "sub-oak-muslim-beliefs-2-allahs-nature": 3,
      "sub-oak-prophet-muhammad-how-does-he-inspire-muslims-today-1-the-childhood-of-prophet-muhammad": 6,
    }
  }
  const roll = fnv(studentId)
  return Object.fromEntries(
    PAPER_SECTIONS.map((section, index) => {
      const base = 5 + Math.floor(roll * 4) + (index === 0 ? 2 : 0)
      return [section.subtopicId, Math.min(section.max, base)]
    }),
  ) as Record<string, number>
}

function progressFromExam(studentId: string, subtopicId: string, marks: number, max: number, title: string): Progress {
  const mastery = Math.round((marks / max) * 100)
  const evidenceCount = 2
  const confidence = Math.min(1, evidenceCount / 3)
  const struggling = mastery < 42
  const band = statusBand(mastery, evidenceCount, confidence)
  return {
    id: `${studentId}-${subtopicId}`,
    studentId,
    subtopicId,
    mastery,
    evidenceCount,
    confidence,
    struggling,
    reviewDue: mastery >= 70,
    nextReview: mastery >= 70 ? "2026-12-15" : undefined,
    reviewBox: mastery >= 70 ? 2 : undefined,
    lastResultAt: "2026-11-22",
    bestBand: band,
    stars: starsForBand(band),
    evidence: [
      {
        id: `${studentId}-${subtopicId}-exam`,
        date: "2026-11-22",
        title,
        score: `${marks}/${max}`,
        difficulty: "Hard",
        weight: 1,
        before: Math.max(0, mastery - 15),
        after: mastery,
      },
    ],
  }
}

export function ensureDemoExamHomework(data: Data): { data: Data; added: boolean } {
  if (data.assessments.some((item) => item.id === EXAM_ASSESSMENT)) {
    return { data, added: false }
  }

  const classStudents = data.students.filter((item) => item.classId === CLASS && item.status !== "Archived")
  if (!classStudents.length) return { data, added: false }

  const subtopicName = (id: string) => data.subtopics.find((item) => item.id === id)?.name ?? id

  const assessment: Assessment = {
    id: EXAM_ASSESSMENT,
    schoolId: SCHOOL,
    title: "Autumn term exam",
    kind: "Exam",
    instructions: "Sat in the madrasah hall. Your teacher enters marks per subject here.",
    questionIds: [],
    marks: {},
    showAnswers: "After return",
    shuffle: false,
    paper: true,
    paperSubtopics: PAPER_SECTIONS.map((item) => ({ subtopicId: item.subtopicId, max: item.max })),
    used: true,
  }

  const assignment: Assignment = {
    id: EXAM_WORK,
    schoolId: SCHOOL,
    assessmentId: EXAM_ASSESSMENT,
    classId: CLASS,
    studentIds: classStudents.map((item) => item.id),
    opensAt: "2026-11-20T09:00:00Z",
    dueAt: "2026-11-22T12:00:00Z",
    note: "Paper exam — marks entered after the hall sitting",
    status: "Closed",
  }

  const submissions: Submission[] = classStudents.map((student) => {
    const marks = marksForStudent(student.id, student.username)
    const items = PAPER_SECTIONS.map((section) => ({
      subtopicId: section.subtopicId,
      prompt: subtopicName(section.subtopicId),
      answer: String(marks[section.subtopicId] ?? 0),
      marks: marks[section.subtopicId] ?? 0,
      max: section.max,
    }))
    return {
      id: `sub-autumn-exam-${student.username}`,
      assignmentId: EXAM_WORK,
      studentId: student.id,
      status: "Returned" as const,
      handedInAt: "2026-11-22T12:30:00Z",
      feedback: student.username === "aminar" ? "Strong Tajweed. Let's build Aqidah vocabulary next." : "",
      savedForLater: false,
      items,
    }
  })

  const progressPatch: Progress[] = []
  for (const student of classStudents) {
    const marks = marksForStudent(student.id, student.username)
    for (const section of PAPER_SECTIONS) {
      progressPatch.push(
        progressFromExam(student.id, section.subtopicId, marks[section.subtopicId] ?? 0, section.max, assessment.title),
      )
    }
  }

  const schemePatch: SchemeRow[] = []
  for (const subtopicId of ADAPTIVE_OPENS) {
    const exists = data.scheme.some((row) => row.classId === CLASS && row.subtopicId === subtopicId)
    if (!exists) {
      schemePatch.push({
        classId: CLASS,
        subtopicId,
        open: true,
        openedAt: "2026-11-24",
      })
    }
  }

  const AQIDAH_TAG = "sub-oak-muslim-beliefs-2-allahs-nature"
  const exceptionPatch: StudentException[] = []
  const focusPatch: FocusPoint[] = []
  for (const student of classStudents) {
    const marks = marksForStudent(student.id, student.username)
    const aqidah = marks[AQIDAH_TAG] ?? 10
    if (aqidah >= 6) continue
    if (
      !data.exceptions.some(
        (row) => row.studentId === student.id && row.subtopicId === ADAPTIVE_PERSONAL_ONLY,
      )
    ) {
      exceptionPatch.push({
        studentId: student.id,
        subtopicId: ADAPTIVE_PERSONAL_ONLY,
        mode: "open",
      })
    }
    if (student.username === "rayank") {
      const focusExists = data.focus.some(
        (item) => item.studentId === student.id && item.subtopicId === AQIDAH_TAG && item.status === "Open",
      )
      if (!focusExists) {
        focusPatch.push({
          id: "focus-adaptive-rayan-aqidah",
          schoolId: SCHOOL,
          scope: "student",
          classId: CLASS,
          studentId: student.id,
          subtopicId: AQIDAH_TAG,
          kind: "Struggling",
          madeBy: "Rule",
          openedAt: "2026-11-24",
          pinned: true,
          note: "Autumn exam showed Aqidah needs more time. Sabaq opened follow-on topics for you.",
          status: "Open",
        })
      }
    }
  }

  const progressIds = new Set(data.progress.map((item) => item.id))
  const mergedProgress = [
    ...data.progress.filter((row) => !progressPatch.some((patch) => patch.id === row.id)),
    ...progressPatch.filter((row) => !progressIds.has(row.id)),
  ]

  return {
    added: true,
    data: {
      ...data,
      assessments: [...data.assessments, assessment],
      assignments: [...data.assignments, assignment],
      submissions: [...data.submissions, ...submissions],
      scheme: [...data.scheme, ...schemePatch],
      exceptions: [...data.exceptions, ...exceptionPatch],
      focus: [...data.focus, ...focusPatch],
      progress: mergedProgress,
      notifications: [
        ...data.notifications,
        {
          id: "note-adaptive-plan",
          staffId: "staff-kamal",
          text: "Autumn exam marks are in. Sabaq opened extra Aqidah for the class and personalised topics for students who were weaker there.",
          href: "/teacher/classes/class-3a?tab=scheme",
          at: "2026-11-24T09:00:00Z",
          read: false,
          email: false,
        },
      ],
    },
  }
}