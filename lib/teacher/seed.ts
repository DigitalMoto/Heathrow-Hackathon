import { starsForBand, statusBand } from "@/lib/learning/bands"
import {
  applyOakCurriculum,
  openOakSubtopicIds,
} from "@/lib/seed/apply-oak-curriculum"
import {
  buildOakDemoLessons,
  buildOakDemoQuestions,
} from "@/lib/seed/oak-demo-content"
import { ensureStudentStats, weekStart } from "@/lib/learning/xp"
import type {
  Data,
  Progress,
  Question,
  Student,
  Subtopic,
  XpEntry,
} from "@/lib/teacher/types"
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

  students.push(
    {
      id: "stu-samia",
      schoolId,
      classId: "class-qaida",
      displayName: "Sami A.",
      username: "samia",
      ageBand: "A",
      pin: "5391",
      status: "Active",
      lastActive: "2026-11-27",
      streak: 3,
    },
    {
      id: "stu-leena",
      schoolId,
      classId: "class-qaida",
      displayName: "Leena P.",
      username: "leenap",
      ageBand: "A",
      pin: "6284",
      status: "Active",
      lastActive: "2026-11-26",
      streak: 1,
    },
  )

  const subtopics: Subtopic[] = [
    sub("sub-idgham", "topic-noon", "Idgham", "إدغام", 1, [], 3),
    sub("sub-ikhfa", "topic-noon", "Ikhfa", "إخفاء", 2, [], 2),
    sub("sub-iqlab", "topic-noon", "Iqlab", "إقلاب", 3, [], 2),
    sub("sub-izhar", "topic-noon", "Izhar", "إظهار", 4, [], 2),
    sub("sub-throat", "topic-throat", "Throat letters", "حروف الحلق", 1, [], 3),
    sub("sub-madd", "topic-madd", "Madd", "مد", 1, ["sub-throat"], 3),
    sub("sub-alif", "topic-letters", "Alif", "ألف", 1, [], 2),
    sub("sub-wudu", "topic-purity", "Wudu", "وضوء", 1, [], 3),
    sub("sub-ikhlas", "topic-short", "Al-Ikhlas", "الإخلاص", 1, [], 3, true),
  ]

  const open = new Set([
    "sub-idgham",
    "sub-ikhfa",
    "sub-izhar",
    "sub-throat",
    "sub-madd",
    "sub-alif",
    "sub-wudu",
    "sub-ikhlas",
  ])

  const classIds = ["class-3a", "class-qaida", "class-4b"]
  const scheme = classIds.flatMap((classId) =>
    subtopics.map((item) => ({
      classId,
      subtopicId: item.id,
      open: classId === "class-3a" ? open.has(item.id) : item.id === "sub-alif",
      openedAt:
        classId === "class-3a" && open.has(item.id) ? "2026-11-03" : undefined,
    })),
  )

  const reciteSubjects = [
    { id: "subject-tajweed", schoolId, name: "Tajweed", arabicName: "تجويد", kind: "Recite" as const },
    { id: "subject-qaida", schoolId, name: "Qaida", arabicName: "قاعدة", kind: "Recite" as const },
    { id: "subject-fiqh", schoolId, name: "Fiqh", arabicName: "فقه", kind: "Understand" as const },
    { id: "subject-hifz", schoolId, name: "Hifz", arabicName: "حفظ", kind: "Recite" as const },
  ]
  const reciteTopics = [
    { id: "topic-noon", subjectId: "subject-tajweed", name: "Noon sakinah and tanween", order: 1 },
    { id: "topic-throat", subjectId: "subject-tajweed", name: "Throat letters", order: 2 },
    { id: "topic-madd", subjectId: "subject-tajweed", name: "Madd", order: 3 },
    { id: "topic-letters", subjectId: "subject-qaida", name: "Letters", order: 1 },
    { id: "topic-purity", subjectId: "subject-fiqh", name: "Purification", order: 1 },
    { id: "topic-short", subjectId: "subject-hifz", name: "Short surahs", order: 1 },
  ]

  const merged = applyOakCurriculum({
    subjects: reciteSubjects,
    topics: reciteTopics,
    subtopics,
    scheme,
    classIds,
  })

  const openOakIds = new Set(openOakSubtopicIds())
  const openOakSubtopics = merged.subtopics.filter((item) => openOakIds.has(item.id))
  const oakLessons = buildOakDemoLessons(schoolId, openOakSubtopics)
  const oakQuestions = buildOakDemoQuestions(schoolId, openOakSubtopics)

  const progress: Progress[] = []
  for (const student of students.filter((item) => item.classId === "class-3a")) {
    const hard = struggling.has(student.id)
    progress.push(
      row(student.id, "sub-idgham", hard ? 34 : 82, hard ? 2 : 4, hard, "2026-11-21"),
      row(student.id, "sub-ikhfa", 58, 2, false, "2026-11-18"),
      row(student.id, "sub-throat", 76, 3, false, "2026-11-12"),
      row(student.id, "sub-madd", student.username === "aminar" ? 88 : 46, 2, false, "2026-11-19"),
    )
  }
  progress.push(row("stu-samia", "sub-alif", 44, 1, false, "2026-11-20"))

  const questions: Question[] = [
    {
      id: "q-mc",
      schoolId,
      type: "Multiple choice",
      text: "Which letter is hidden in idgham with ghunnah?",
      subtopicIds: ["sub-idgham"],
      difficulty: "Easy",
      marks: 1,
      tradition: "",
      review: review("staff-kamal"),
      used: true,
      updatedAt: "2026-11-20",
      options: ["Noon", "Meem", "Lam", "Ra"],
      correctOption: 0,
    },
    {
      id: "q-tf",
      schoolId,
      type: "True or false",
      text: "Idgham merges the noon sakinah into the next letter.",
      subtopicIds: ["sub-idgham"],
      difficulty: "Easy",
      marks: 1,
      tradition: "",
      review: review("staff-kamal"),
      used: true,
      updatedAt: "2026-11-20",
      trueAnswer: true,
    },
    {
      id: "q-short",
      schoolId,
      type: "Short answer",
      text: "Name one letter of idgham with ghunnah.",
      subtopicIds: ["sub-idgham"],
      difficulty: "Medium",
      marks: 2,
      tradition: "",
      review: review("staff-kamal"),
      used: true,
      updatedAt: "2026-11-22",
      modelAnswer: "Noon, meem, waw or ya.",
    },
    {
      id: "q-match",
      schoolId,
      type: "Matching",
      text: "Match the rule to its meaning.",
      subtopicIds: ["sub-ikhfa"],
      difficulty: "Medium",
      marks: 3,
      tradition: "",
      review: review("staff-huda"),
      used: false,
      updatedAt: "2026-11-24",
      pairs: [
        { left: "Ikhfa", right: "A hidden noon" },
        { left: "Idgham", right: "A merged noon" },
        { left: "Izhar", right: "A clear noon" },
      ],
    },
    {
      id: "q-order",
      schoolId,
      type: "Ordering",
      text: "Put the wudu steps in order.",
      subtopicIds: ["sub-wudu"],
      difficulty: "Easy",
      marks: 3,
      tradition: "",
      review: review("staff-huda"),
      used: false,
      updatedAt: "2026-11-24",
      orderItems: ["Intention", "Face", "Arms", "Head", "Feet"],
    },
    {
      id: "q-gap",
      schoolId,
      type: "Fill the gap",
      text: "Fill the missing rule name.",
      subtopicIds: ["sub-madd"],
      difficulty: "Medium",
      marks: 2,
      tradition: "",
      review: review("staff-kamal"),
      used: false,
      updatedAt: "2026-11-25",
      gapText: "A long vowel is called ____.",
      gapWords: ["madd"],
      distractors: ["qalb"],
    },
    {
      id: "q-recite",
      schoolId,
      type: "Recitation",
      text: "Recite the set portion.",
      subtopicIds: ["sub-ikhlas"],
      difficulty: "Medium",
      marks: 5,
      tradition: "",
      review: review("staff-huda"),
      used: true,
      updatedAt: "2026-11-18",
      portion: "Surah 112, ayah 1 to 4",
      quran: { surah: 112, from: 1, to: 4 },
    },
    {
      id: "q-check",
      schoolId,
      type: "Teacher check",
      text: "Show wudu in class.",
      subtopicIds: ["sub-wudu"],
      difficulty: "Easy",
      marks: 5,
      tradition: "",
      review: review("staff-huda"),
      used: true,
      updatedAt: "2026-11-16",
      steps: ["Intention", "Face", "Arms", "Head", "Feet"],
    },
    {
      id: "q-draft",
      schoolId,
      type: "Multiple choice",
      text: "A draft question that still needs review.",
      subtopicIds: ["sub-ikhfa"],
      difficulty: "Hard",
      marks: 1,
      tradition: "Shafi'i",
      review: review("staff-kamal", "Draft"),
      used: false,
      updatedAt: "2026-11-28",
      options: ["One", "Two"],
      correctOption: 0,
    },
  ]

  return ensureStudentStats({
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
        classIds: ["class-qaida"],
      },
      {
        id: "staff-kamal",
        schoolId,
        fullName: "Ustadh Kamal",
        email: "kamal@alnoor.example",
        password: "sabaq",
        role: "Teacher",
        status: "Active",
        classIds: ["class-3a", "class-qaida", "class-4b"],
      },
    ],
    classes: [
      {
        id: "class-3a",
        schoolId,
        name: "3A",
        level: "Tajweed 1",
        audience: "Mixed",
        teacherIds: ["staff-kamal"],
        sessions: [
          { weekday: "Mon", start: "17:00", end: "18:30" },
          { weekday: "Wed", start: "17:00", end: "18:30" },
        ],
      },
      {
        id: "class-qaida",
        schoolId,
        name: "Qaida 1",
        level: "Qaida 1",
        audience: "Mixed",
        teacherIds: ["staff-huda", "staff-kamal"],
        sessions: [{ weekday: "Tue", start: "17:00", end: "18:00" }],
      },
      {
        id: "class-4b",
        schoolId,
        name: "4B",
        level: "Fiqh 1",
        audience: "Mixed",
        teacherIds: ["staff-kamal"],
        sessions: [{ weekday: "Thu", start: "17:00", end: "18:30" }],
      },
    ],
    students,
    subjects: merged.subjects,
    topics: merged.topics,
    subtopics: merged.subtopics,
    scheme: merged.scheme,
    exceptions: [
      { studentId: "stu-rayank", subtopicId: "sub-idgham", mode: "lock" },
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
    questions: [...questions, ...oakQuestions],
    lessons: [
      {
        id: "lesson-idgham",
        schoolId,
        title: "Idgham in class",
        blocks: [
          { type: "text", text: "Idgham merges a silent noon into the next letter." },
          {
            type: "arabic",
            arabic: "إدغام",
            transliteration: "idgham",
            meaning: "merging",
          },
        ],
        subtopicIds: ["sub-idgham"],
        tradition: "",
        review: review("staff-huda"),
        used: true,
        updatedAt: "2026-11-10",
      },
      {
        id: "lesson-draft",
        schoolId,
        title: "Madd notes",
        blocks: [{ type: "text", text: "Draft notes for madd." }],
        subtopicIds: ["sub-madd"],
        tradition: "",
        review: review("staff-kamal", "Draft"),
        used: false,
        updatedAt: "2026-11-28",
      },
      ...oakLessons,
    ],
    assessments: [
      {
        id: "assess-idgham",
        schoolId,
        title: "Idgham homework",
        kind: "Homework",
        instructions: "Answer every question.",
        questionIds: ["q-mc", "q-tf", "q-short"],
        marks: { "q-mc": 1, "q-tf": 1, "q-short": 2 },
        showAnswers: "After hand-in",
        shuffle: false,
        paper: false,
        used: true,
      },
      {
        id: "assess-wudu",
        schoolId,
        title: "Wudu check",
        kind: "Homework",
        instructions: "",
        questionIds: ["q-check"],
        marks: { "q-check": 5 },
        showAnswers: "After return",
        shuffle: false,
        paper: false,
        used: true,
      },
      {
        id: "assess-paper",
        schoolId,
        title: "Autumn paper",
        kind: "Exam",
        instructions: "Sat on paper in class.",
        questionIds: [],
        marks: {},
        timeLimit: 40,
        showAnswers: "After return",
        shuffle: false,
        paper: true,
        paperSubtopics: [
          { subtopicId: "sub-idgham", max: 10 },
          { subtopicId: "sub-madd", max: 10 },
        ],
        used: true,
      },
    ],
    assignments: [
      {
        id: "work-idgham",
        schoolId,
        assessmentId: "assess-idgham",
        classId: "class-3a",
        studentIds: students.filter((item) => item.classId === "class-3a").map((item) => item.id),
        opensAt: "2026-11-24T17:00:00Z",
        dueAt: "2026-11-26T17:00:00Z",
        note: "",
        status: "Past due",
      },
      {
        id: "work-paper",
        schoolId,
        assessmentId: "assess-paper",
        classId: "class-3a",
        studentIds: students.filter((item) => item.classId === "class-3a").map((item) => item.id),
        opensAt: "2026-12-03T17:00:00Z",
        dueAt: "2026-12-03T18:30:00Z",
        note: "",
        status: "Open",
      },
      {
        id: "work-wudu",
        schoolId,
        assessmentId: "assess-wudu",
        classId: "class-3a",
        studentIds: students.filter((item) => item.classId === "class-3a").map((item) => item.id),
        opensAt: "2026-11-20T17:00:00Z",
        dueAt: "2026-12-15T17:00:00Z",
        note: "Show your wudu in class this week.",
        status: "Open",
      },
    ],
    submissions: students
      .filter((item) => item.classId === "class-3a")
      .map((student, index) => ({
        id: `sub-${student.username}`,
        assignmentId: "work-idgham",
        studentId: student.id,
        status: index < 9 ? (index < 4 ? "Handed in" : "Returned") : "Not started",
        handedInAt: index < 9 ? "2026-11-26T18:10:00Z" : undefined,
        late: index === 8,
        feedback: index >= 4 && index < 9 ? "Clear answers." : "",
        savedForLater: false,
        items: [
          {
            questionId: "q-mc",
            prompt: "Which letter is hidden in idgham with ghunnah?",
            answer: "Noon",
            auto: "Right" as const,
            marks: 1,
            max: 1,
          },
          {
            questionId: "q-tf",
            prompt: "Idgham merges the noon sakinah into the next letter.",
            answer: "True",
            auto: "Right" as const,
            marks: 1,
            max: 1,
          },
          {
            questionId: "q-short",
            prompt: "Name one letter of idgham with ghunnah.",
            answer: index < 9 ? "Meem" : "",
            modelAnswer: "Noon, meem, waw or ya.",
            marks: index >= 4 && index < 9 ? 2 : undefined,
            max: 2,
          },
        ],
      })),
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
    recitation: [
      {
        id: "rec-amina",
        studentId: "stu-aminar",
        classId: "class-3a",
        subtopicIds: ["sub-ikhlas"],
        portion: "Surah 112, ayah 1 to 4",
        part: "New lesson (sabaq)",
        rating: 4,
        mistakes: { jali: 0, khafi: 1, stumble: 0, prompt: 0, forgotten: 0 },
        rubric: { accuracy: 3, articulation: 3, rules: 4, fluency: 3 },
        note: "Steady pace.",
        memorised: true,
        source: "Class",
        at: "2026-11-19T17:40:00Z",
        version: 1,
      },
    ],
    recordings: [
      {
        id: "rec-wait",
        studentId: "stu-aminar",
        classId: "class-3a",
        label: "Al-Ikhlas",
        length: "0:42",
        handedInAt: "2026-11-27T19:00:00Z",
        daysLeft: 52,
        deleted: false,
        returned: false,
      },
    ],
    hifzPlans: students.map((student) => ({
      studentId: student.id,
      unit: student.ageBand === "A" || student.ageBand === "B" ? "Lines" : "Pages",
      newLessonSize: student.ageBand === "A" ? 3 : 5,
      recentWindow: 7,
      oldCycle: 30,
    })),
    boards: ["class-3a", "class-qaida", "class-4b"].map((classId) => ({
      classId,
      mode: classId === "class-qaida" ? null : "Kind",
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
        text: "9 hand-ins for Idgham homework (Class 3A)",
        href: "/teacher/marking/work-idgham",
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
  })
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

function sub(
  id: string,
  topicId: string,
  name: string,
  arabicName: string,
  order: number,
  prerequisiteIds: string[],
  importance: 1 | 2 | 3,
  teacherLed = false,
): Subtopic {
  return {
    id,
    topicId,
    name,
    arabicName,
    transliteration: name,
    order,
    prerequisiteIds,
    importance,
    tradition: "",
    teacherLed,
    honorific: "",
  }
}

function row(
  studentId: string,
  subtopicId: string,
  mastery: number,
  evidenceCount: number,
  struggling: boolean,
  lastResultAt: string,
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
        title: "Idgham homework",
        score: `${mastery}%`,
        difficulty: "Medium",
        weight: 0.7,
        before: Math.max(0, mastery - 12),
        after: mastery,
      },
    ],
  }
}
