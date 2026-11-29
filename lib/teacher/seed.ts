import { starsForBand, statusBand } from "@/lib/learning/bands"
import { applyOakCurriculum } from "@/lib/seed/apply-oak-curriculum"
import { ensureDemoExamHomework } from "@/lib/seed/demo-exam-homework"
import { ensureDemoShowcase } from "@/lib/seed/demo-showcase"
import { buildOakDemoLessons } from "@/lib/seed/oak-demo-content"
import {
  mergeOakAssessments,
  mergeOakAssignments,
  mergeOakQuizQuestions,
} from "@/lib/seed/oak-quiz-import"
import {
  buildReciteDemoProgress,
  buildReciteDemoQuestions,
  buildReciteDemoRecitation,
  buildReciteDemoRecordings,
  buildReciteScheme,
  reciteSubjects,
  reciteSubtopics,
  reciteTopics,
} from "@/lib/seed/recite-curriculum"
import { ensureStudentStats, weekStart } from "@/lib/learning/xp"
import type { Data, Progress, Question, Student, XpEntry } from "@/lib/teacher/types"
import { uid } from "@/lib/teacher/uid"

const schoolId = "school-demo"

const names = [
  ["Amina R.", "aminar", "C", "Active", "2026-11-27"],
  ["Rayan K.", "rayank", "C", "Locked out", "2026-11-26"],
  ["Zayd A.", "zayda", "C", "Active", "2026-11-25"],
  ["Hana M.", "hanam", "B", "Active", "2026-11-27"],
  ["Yusuf S.", "yusufs", "C", "Active", "2026-11-24"],
  ["Maryam N.", "maryamn", "C", "Active", "2026-11-27"],
  ["Ibrahim T.", "ibrahimt", "D", "Active", "2026-11-21"],
  ["Sara L.", "saral", "C", "Active", "2026-11-27"],
  ["Omar F.", "omarf", "B", "Active", "2026-11-20"],
  ["Layla H.", "laylah", "C", "Active", "2026-11-26"],
  ["Bilal M.", "bilalm", "C", "Active", "2026-11-22"],
  ["Noor A.", "noora", "B", "Active", "2026-11-27"],
  ["Adam S.", "adams", "D", "Active", "2026-11-18"],
  ["Fatima Z.", "fatimaz", "C", "Active", "2026-11-27"],
] as const

const struggling = new Set([
  "stu-rayank",
  "stu-zayda",
  "stu-yusufs",
  "stu-ibrahimt",
  "stu-omarf",
  "stu-bilalm",
])

function review(
  authorId: string,
  status: Question["review"]["status"] = "Approved",
): Question["review"] {
  return {
    status,
    authorId,
    reviewedBy: status === "Draft" ? undefined : "staff-kamal",
    reviewedAt: status === "Draft" ? undefined : "2026-12-02",
    approvedBy: status === "Approved" ? "staff-huda" : undefined,
    approvedAt: status === "Approved" ? "2026-12-03" : undefined,
    demo: status === "Approved",
  }
}

export function createSeed(): Data {
  const students: Student[] = names.map(
    ([displayName, username, ageBand, status, lastActive], index) => ({
      id: `stu-${username}`,
      schoolId,
      classId: "class-3a",
      displayName,
      username,
      ageBand,
      pin: status === "Locked out" ? "4821" : `4${index}73`.slice(0, 4),
      status,
      lastActive,
      streak: status === "Locked out" ? 2 : 4 + (index % 5),
    }),
  )

  const classIds = ["class-3a"]
  const merged = applyOakCurriculum({
    subjects: reciteSubjects,
    topics: reciteTopics,
    subtopics: reciteSubtopics,
    scheme: buildReciteScheme(classIds),
    classIds,
  })

  const oakSubtopics = merged.subtopics.filter((item) => item.id.startsWith("sub-oak-"))
  const oakLessons = buildOakDemoLessons(schoolId, oakSubtopics)

  const sampleOakSubtopic =
    "sub-oak-prophet-muhammad-how-does-he-inspire-muslims-today-1-the-childhood-of-prophet-muhammad"
  const class3aIds = students
    .filter((item) => item.classId === "class-3a")
    .map((item) => item.id)
  const reciteProgress = buildReciteDemoProgress(class3aIds, struggling, (a, b, c, d, e, f) =>
    row(a, b, c, d, e, f, "Recitation mark"),
  )
  const progress: Progress[] = [...reciteProgress]
  for (const studentId of class3aIds) {
    const hard = struggling.has(studentId)
    progress.push(
      row(
        studentId,
        sampleOakSubtopic,
        hard ? 38 : 72,
        hard ? 1 : 3,
        hard,
        "2026-11-21",
        "Oak homework",
      ),
    )
  }

  const reciteQuestions = buildReciteDemoQuestions(review)

  const base: Data = {
    schools: [
      {
        id: schoolId,
        name: "Al-Noor Evening Madrasah",
        code: "DEMO",
        schoolRace: true,
        tradition: "Any",
      },
    ],
    terms: [
      {
        id: "term-autumn",
        schoolId,
        name: "Autumn term",
        start: "2026-09-07",
        end: "2026-12-18",
        breaks: [{ id: "break-eid", monday: "2026-12-07", label: "Eid break" }],
      },
    ],
    staff: [
      {
        id: "staff-huda",
        schoolId,
        fullName: "Ustadha Huda",
        email: "huda@alnoor.example",
        password: "sabaq",
        role: "SchoolAdmin",
        status: "Active",
        classIds: ["class-3a"],
      },
      {
        id: "staff-kamal",
        schoolId,
        fullName: "Ustadh Kamal",
        email: "kamal@alnoor.example",
        password: "sabaq",
        role: "Teacher",
        status: "Active",
        classIds: ["class-3a"],
      },
    ],
    classes: [
      {
        id: "class-3a",
        schoolId,
        name: "3A",
        level: "Oak RE & Tajweed",
        audience: "Mixed",
        teacherIds: ["staff-kamal"],
        sessions: [
          { weekday: "Mon", start: "17:00", end: "18:30" },
          { weekday: "Wed", start: "17:00", end: "18:30" },
        ],
      },
    ],
    students,
    subjects: merged.subjects,
    topics: merged.topics,
    subtopics: merged.subtopics,
    scheme: merged.scheme,
    exceptions: [
      {
        studentId: "stu-rayank",
        subtopicId: "sub-idgham",
        mode: "lock",
      },
      {
        studentId: "stu-rayank",
        subtopicId: "sub-oak-muslim-beliefs-7-predestination",
        mode: "lock",
      },
      {
        studentId: "stu-hanam",
        subtopicId:
          "sub-oak-prophet-muhammad-how-does-he-inspire-muslims-today-1-the-childhood-of-prophet-muhammad",
        mode: "open",
      },
      {
        studentId: "stu-ibrahimt",
        subtopicId: "sub-oak-muslim-beliefs-9-the-five-roots-of-shia-islam",
        mode: "lock",
      },
    ],
    questions: mergeOakQuizQuestions(reciteQuestions),
    lessons: oakLessons,
    assessments: mergeOakAssessments([]),
    assignments: mergeOakAssignments([], students),
    submissions: [],
    progress,
    focus: [
      {
        id: "focus-class-idgham",
        schoolId,
        scope: "class",
        classId: "class-3a",
        subtopicId: "sub-idgham",
        kind: "Class",
        madeBy: "Rule",
        openedAt: "2026-11-21",
        pinned: true,
        note: "Listen for the nasal sound",
        status: "Open",
      },
      {
        id: "focus-class-seerah",
        schoolId,
        scope: "class",
        classId: "class-3a",
        subtopicId: sampleOakSubtopic,
        kind: "Class",
        madeBy: "Rule",
        openedAt: "2026-11-21",
        pinned: false,
        note: "Seerah exit quiz follow-up",
        status: "Open",
      },
      {
        id: "focus-rayan",
        schoolId,
        scope: "student",
        classId: "class-3a",
        studentId: "stu-rayank",
        subtopicId: "sub-idgham",
        kind: "Struggling",
        madeBy: "Rule",
        openedAt: "2026-11-21",
        pinned: false,
        note: "",
        status: "Open",
      },
    ],
    recitation: buildReciteDemoRecitation(),
    recordings: buildReciteDemoRecordings(),
    hifzPlans: students.map((student) => ({
      studentId: student.id,
      unit: student.ageBand === "A" || student.ageBand === "B" ? "Lines" : "Pages",
      newLessonSize: student.ageBand === "A" ? 3 : 5,
      recentWindow: 7,
      oldCycle: 30,
    })),
    boards: ["class-3a"].map((classId) => ({
      classId,
      mode: "Kind",
      tiers: false,
      line: "We learn to please Allah, not to beat each other.",
      goalPerStudent: 100,
      hideTerm: false,
      hideImproved: false,
      hideRace: false,
      hiddenStudentIds: classId === "class-3a" ? [] : [],
      awayStudentIds: [],
      pauseWeeks: [],
      weeklyXp: Object.fromEntries(
        students
          .filter((item) => item.classId === classId)
          .map((item, index) => [item.id, 40 + index * 8]),
      ),
      helperAwards: {},
    })),
    attendance: [],
    notifications: [
      {
        id: "note-lock",
        staffId: "staff-kamal",
        text: "Rayan K. is locked out. Reset the PIN on the class page.",
        href: "/teacher/classes/class-3a?tab=students",
        at: "2026-11-26T17:42:00Z",
        read: false,
        email: true,
      },
      {
        id: "note-reteach",
        staffId: "staff-kamal",
        text: "Reteach? 6 of 14 students in Class 3A are finding Idgham hard.",
        href: "/teacher/classes/class-3a?tab=heatmap",
        at: "2026-11-21T18:00:00Z",
        read: false,
        email: false,
      },
      {
        id: "note-handin",
        staffId: "staff-kamal",
        text: "Oak RE homework is open for Class 3A — check Set work.",
        href: "/teacher/work",
        at: "2026-11-26T18:20:00Z",
        read: true,
        email: false,
      },
    ],
    audit: [],
    placements: [],
    comments: [],
    showOtherTraditions: false,
    xpEntries: seedXpEntries(students),
    studentStats: [],
  }
  const showcase = ensureDemoShowcase(base).data
  const withExams = ensureDemoExamHomework(showcase).data
  return ensureStudentStats(withExams)
}

function seedXpEntries(students: Student[]): XpEntry[] {
  const week = weekStart(new Date("2026-11-27T12:00:00Z"))
  const class3a = students.filter((item) => item.classId === "class-3a")
  return students.flatMap((student) => {
    const index =
      student.classId === "class-3a" ? class3a.indexOf(student) : 0
    const points = student.classId === "class-3a" ? 50 + index * 10 : 30
    return [
      {
        id: uid("xp"),
        schoolId: student.schoolId,
        studentId: student.id,
        classId: student.classId,
        kind: "homework" as const,
        points,
        refId: `seed-week-${student.id}`,
        earnedAt: "2026-11-25T16:00:00Z",
        countsOnBoard: true,
        dayKey: "2026-11-25",
        weekStart: week,
      },
    ]
  })
}

function row(
  studentId: string,
  subtopicId: string,
  mastery: number,
  evidenceCount: number,
  struggling: boolean,
  lastResultAt: string,
  evidenceTitle: string,
): Progress {
  const confidence = Math.min(1, evidenceCount / 3)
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
    nextReview: mastery >= 70 ? "2026-12-10" : undefined,
    reviewBox: mastery >= 70 ? 1 : undefined,
    lastResultAt,
    bestBand: band,
    stars: starsForBand(band),
    evidence: [
      {
        id: `${studentId}-${subtopicId}-e1`,
        date: lastResultAt,
        title: evidenceTitle,
        score: `${mastery}%`,
        difficulty: "Medium",
        weight: 0.7,
        before: Math.max(0, mastery - 12),
        after: mastery,
      },
    ],
  }
}
