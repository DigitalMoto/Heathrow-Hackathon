import { starsForBand, statusBand } from "@/lib/learning/bands"
import { weekStart } from "@/lib/learning/xp"
import type {
  AgeBand,
  Assessment,
  Assignment,
  Audience,
  BoardSettings,
  ClassRoom,
  ClassSession,
  Data,
  FocusPoint,
  HifzPlan,
  Notification,
  Progress,
  Question,
  Recording,
  SchemeRow,
  Staff,
  Student,
  Submission,
  SubmissionItem,
  XpEntry,
} from "@/lib/teacher/types"

/**
 * Showcase demo data for "Al-Noor Evening Madrasah": extra teachers, classes,
 * students, progress, work, recordings, focus points and boards.
 *
 * Everything here is deterministic (fixed ids, seeded hash), so it can be
 * merged into any payload with `ensureDemoShowcase` and only ever ADDS records
 * that are missing. Existing records are never changed or removed.
 */

const SCHOOL = "school-demo"
const WEEK = weekStart(new Date("2026-11-27T12:00:00Z"))

type Plan = {
  id: string
  name: string
  level: string
  audience: Audience
  teacherIds: string[]
  sessions: ClassSession[]
  subjects: string[]
  ages: AgeBand[]
  students: string[]
  skill: number
  board: BoardSettings["mode"]
  recite: boolean
}

const teachers: Array<[string, string, string]> = [
  ["staff-maryam", "Ustadha Maryam", "maryam@alnoor.example"],
  ["staff-yusuf", "Ustadh Yusuf", "yusuf@alnoor.example"],
  ["staff-aisha", "Ustadha Aisha", "aisha@alnoor.example"],
  ["staff-idris", "Ustadh Idris", "idris@alnoor.example"],
  ["staff-khadija", "Ustadha Khadija", "khadija@alnoor.example"],
  ["staff-hamza", "Ustadh Hamza", "hamza@alnoor.example"],
]

const plans: Plan[] = [
  {
    id: "class-tajweed-2",
    name: "Tajweed 2",
    level: "Tajweed",
    audience: "Girls",
    teacherIds: ["staff-huda", "staff-maryam"],
    sessions: [{ weekday: "Sat", start: "10:00", end: "12:00" }],
    subjects: ["Tajweed", "Qaida"],
    ages: ["C"],
    students: ["Aisha B.", "Khadija O.", "Zainab H.", "Ruqayyah S.", "Safiya M.", "Iman K.", "Hafsa D.", "Sumayyah A.", "Nusaybah R.", "Asma T.", "Sakinah F.", "Hawa J.", "Laila Q.", "Mariam E."],
    skill: 6,
    board: "Full",
    recite: true,
  },
  {
    id: "class-hifz-circle",
    name: "Hifz Circle",
    level: "Hifz",
    audience: "Boys",
    teacherIds: ["staff-huda", "staff-idris"],
    sessions: [
      { weekday: "Tue", start: "17:30", end: "19:00" },
      { weekday: "Thu", start: "17:30", end: "19:00" },
    ],
    subjects: ["Hifz", "Tajweed"],
    ages: ["C", "D"],
    students: ["Abdullah K.", "Hamza R.", "Idris M.", "Musa A.", "Isa B.", "Dawud S.", "Sulayman H.", "Harun T.", "Ilyas N.", "Zakariya F."],
    skill: 10,
    board: "Kind",
    recite: true,
  },
  {
    id: "class-5b",
    name: "5B",
    level: "Oak RE: Aqidah and Seerah",
    audience: "Mixed",
    teacherIds: ["staff-yusuf", "staff-huda"],
    sessions: [{ weekday: "Sat", start: "13:00", end: "15:00" }],
    subjects: ["Aqidah", "Seerah", "Islamic history"],
    ages: ["C"],
    students: ["Ali Y.", "Amira P.", "Faris D.", "Leena W.", "Tariq O.", "Yasmin C.", "Rehan S.", "Inaya B.", "Kareem L.", "Malak H.", "Samir J.", "Huda R.", "Nadia K.", "Uthman G.", "Rania M.", "Salman A."],
    skill: -2,
    board: "Kind",
    recite: false,
  },
  {
    id: "class-fiqh-teens",
    name: "Fiqh Teens",
    level: "Worship and Akhlaq",
    audience: "Mixed",
    teacherIds: ["staff-aisha"],
    sessions: [{ weekday: "Fri", start: "18:00", end: "19:30" }],
    subjects: ["Worship and practice", "Akhlaq and life in Britain", "Aqidah"],
    ages: ["D"],
    students: ["Arif Q.", "Bushra N.", "Ehsan T.", "Farah L.", "Haris U.", "Jannah W.", "Mikail D.", "Nafisa R.", "Qasim B.", "Sana Y.", "Waleed H.", "Zara K."],
    skill: 2,
    board: "Goal only",
    recite: false,
  },
  {
    id: "class-qaida-starters",
    name: "Qaida Starters",
    level: "Qaida",
    audience: "Mixed",
    teacherIds: ["staff-khadija", "staff-hamza"],
    sessions: [{ weekday: "Sun", start: "10:00", end: "11:30" }],
    subjects: ["Qaida", "Tajweed"],
    ages: ["A", "B"],
    students: ["Ayaan R.", "Hana B.", "Ismail Z.", "Maysa T.", "Rumi A.", "Sofia H.", "Yahya K.", "Zainab L.", "Eesa M."],
    skill: -6,
    board: "Kind",
    recite: true,
  },
]

/** Extra subjects for the existing class 3A, so Amina and her classmates have a fuller map. */
const class3aSubjects = ["Tajweed", "Aqidah", "Seerah", "Worship and practice"]

const surahs = [
  "Surah Al-Asr, ayah 1 to 3",
  "Surah Al-Kawthar",
  "Surah Al-Ikhlas",
  "Surah Al-Falaq",
  "Surah An-Nas",
  "Surah Al-Mulk, ayah 1 to 5",
  "Surah An-Naba, ayah 1 to 10",
]

const feedbackLines = [
  "Good effort, MashaAllah. Look again at the rule we practised in class.",
  "Excellent work. Keep revising so it stays strong.",
  "Nearly there. Listen to the example recitation once more.",
  "Well done for handing this in on time. Check question 2 again.",
]

/** FNV-1a hash mapped to [0, 1). Deterministic so ids and values never change between loads. */
function rand(key: string) {
  let hash = 2166136261
  for (let index = 0; index < key.length; index += 1) {
    hash ^= key.charCodeAt(index)
    hash = Math.imul(hash, 16777619)
  }
  return ((hash >>> 0) % 100000) / 100000
}

function clamp(value: number, low: number, high: number) {
  return Math.max(low, Math.min(high, value))
}

function usernameOf(displayName: string) {
  const [first = "student", last = ""] = displayName.toLowerCase().split(/\s+/)
  return `${first.replace(/[^a-z]/g, "")}${last.replace(/[^a-z]/g, "").slice(0, 1)}`
}

function dayOffset(base: string, days: number) {
  const date = new Date(`${base}T12:00:00Z`)
  date.setUTCDate(date.getUTCDate() + days)
  return date.toISOString().slice(0, 10)
}

/** Subtopics for a subject, in teaching order, capped to the first few. */
function subtopicsFor(data: Data, subjectName: string, cap: number) {
  const subject = data.subjects.find((item) => item.name.toLowerCase() === subjectName.toLowerCase() && !item.archived)
  if (!subject) return []
  const topics = data.topics
    .filter((item) => item.subjectId === subject.id && !item.archived)
    .sort((a, b) => a.order - b.order)
  return topics
    .flatMap((topic) =>
      data.subtopics
        .filter((item) => item.topicId === topic.id && !item.archived)
        .sort((a, b) => a.order - b.order),
    )
    .slice(0, cap)
}

function progressRow(studentId: string, subtopicId: string, mastery: number, evidenceCount: number, struggling: boolean, reviewDue: boolean, date: string, title: string): Progress {
  const confidence = Math.min(1, evidenceCount / 3)
  const band = statusBand(mastery, evidenceCount, confidence)
  const evidence = Array.from({ length: Math.min(evidenceCount, 2) }, (_, index) => {
    const after = index === 0 ? mastery : clamp(mastery - 10, 0, 100)
    return {
      id: `${studentId}-${subtopicId}-e${index + 1}`,
      date: index === 0 ? date : dayOffset(date, -7),
      title: index === 0 ? title : "Class check",
      score: `${after}%`,
      difficulty: "Medium",
      weight: 0.7,
      before: clamp(after - 12, 0, 100),
      after,
    }
  })
  return {
    id: `${studentId}-${subtopicId}`,
    studentId,
    subtopicId,
    mastery,
    evidenceCount,
    confidence,
    struggling,
    reviewDue,
    nextReview: reviewDue ? "2026-12-03" : mastery >= 70 ? "2026-12-17" : undefined,
    reviewBox: mastery >= 70 ? 1 + Math.floor(mastery / 40) : undefined,
    lastResultAt: date,
    bestBand: band,
    stars: starsForBand(band),
    evidence,
  }
}

function itemFor(question: Question, studentId: string, returned: boolean): SubmissionItem {
  const right = rand(`${studentId}-${question.id}-right`) < 0.72
  const base: SubmissionItem = {
    questionId: question.id,
    subtopicId: question.subtopicIds[0],
    prompt: question.text,
    answer: "",
    modelAnswer: question.modelAnswer,
    max: question.marks || 1,
  }
  if (question.options?.length && question.correctOption !== undefined) {
    const wrong = (question.correctOption + 1) % question.options.length
    return {
      ...base,
      answer: question.options[right ? question.correctOption : wrong] ?? "",
      auto: right ? "Right" : "Wrong",
      marks: right ? base.max : 0,
    }
  }
  if (question.trueAnswer !== undefined) {
    const answer = right ? question.trueAnswer : !question.trueAnswer
    return { ...base, answer: answer ? "True" : "False", auto: right ? "Right" : "Wrong", marks: right ? base.max : 0 }
  }
  return {
    ...base,
    answer: right ? question.modelAnswer ?? "I explained the rule with an example." : "I am not sure, I think it is about the sound.",
    marks: returned ? (right ? base.max : Math.floor(base.max / 2)) : undefined,
  }
}

type Built = {
  staff: Staff[]
  classes: ClassRoom[]
  students: Student[]
  scheme: SchemeRow[]
  progress: Progress[]
  assessments: Assessment[]
  assignments: Assignment[]
  submissions: Submission[]
  recordings: Recording[]
  focus: FocusPoint[]
  boards: BoardSettings[]
  hifzPlans: HifzPlan[]
  xpEntries: XpEntry[]
  notifications: Notification[]
}

/** Build every showcase record for this payload's curriculum and existing class 3A. */
export function buildShowcase(data: Data): Built {
  const out: Built = {
    staff: [],
    classes: [],
    students: [],
    scheme: [],
    progress: [],
    assessments: [],
    assignments: [],
    submissions: [],
    recordings: [],
    focus: [],
    boards: [],
    hifzPlans: [],
    xpEntries: [],
    notifications: [],
  }
  const takenUsernames = new Set(data.students.map((item) => item.username))

  for (const [id, fullName, email] of teachers) {
    out.staff.push({
      id,
      schoolId: SCHOOL,
      fullName,
      email,
      password: "sabaq",
      role: "Teacher",
      status: "Active",
      classIds: plans.filter((plan) => plan.teacherIds.includes(id)).map((plan) => plan.id),
    })
  }

  type Roster = { classId: string; name: string; students: Student[]; subjects: string[]; skill: number; recite: boolean; teacherId: string }
  const rosters: Roster[] = []

  for (const plan of plans) {
    out.classes.push({
      id: plan.id,
      schoolId: SCHOOL,
      name: plan.name,
      level: plan.level,
      audience: plan.audience,
      teacherIds: plan.teacherIds,
      sessions: plan.sessions,
    })
    const students: Student[] = []
    plan.students.forEach((displayName, index) => {
      const username = usernameOf(displayName)
      if (takenUsernames.has(username)) return
      takenUsernames.add(username)
      const key = `${plan.id}-${username}`
      students.push({
        id: `stu-${username}`,
        schoolId: SCHOOL,
        classId: plan.id,
        displayName,
        username,
        ageBand: plan.ages[index % plan.ages.length],
        pin: String(5000 + Math.floor(rand(`${key}-pin`) * 4000)),
        status: "Active",
        lastActive: dayOffset("2026-11-28", -Math.floor(rand(`${key}-seen`) * 9)),
        streak: Math.floor(rand(`${key}-streak`) * 10),
      })
    })
    // The login page advertises a Band A picture-password demo for "samia" (Star, Lantern, Dome).
    if (plan.id === "class-qaida-starters" && !takenUsernames.has("samia")) {
      takenUsernames.add("samia")
      students.push({
        id: "stu-samia",
        schoolId: SCHOOL,
        classId: plan.id,
        displayName: "Samia K.",
        username: "samia",
        ageBand: "A",
        pin: "5917",
        status: "Active",
        lastActive: "2026-11-28",
        streak: 3,
      })
    }
    out.students.push(...students)
    rosters.push({ classId: plan.id, name: plan.name, students, subjects: plan.subjects, skill: plan.skill, recite: plan.recite, teacherId: plan.teacherIds[0] })
    out.boards.push({
      classId: plan.id,
      mode: plan.board,
      tiers: false,
      line: "We learn to please Allah, not to beat each other.",
      goalPerStudent: 100,
      hideTerm: false,
      hideImproved: false,
      hideRace: false,
      hiddenStudentIds: [],
      awayStudentIds: [],
      pauseWeeks: [],
      weeklyXp: Object.fromEntries(students.map((student) => [student.id, 25 + Math.floor(rand(`${student.id}-weekly`) * 115)])),
      helperAwards: {},
    })
    if (plan.subjects.includes("Hifz")) {
      out.hifzPlans.push(
        ...students.map((student) => ({ studentId: student.id, unit: "Pages" as const, newLessonSize: 5, recentWindow: 7, oldCycle: 30 })),
      )
    }
  }

  const class3a = data.students.filter((item) => item.classId === "class-3a" && item.status !== "Archived")
  if (data.classes.some((item) => item.id === "class-3a") && class3a.length) {
    rosters.push({ classId: "class-3a", name: "3A", students: class3a, subjects: class3aSubjects, skill: 4, recite: true, teacherId: "staff-kamal" })
  }

  for (const roster of rosters) {
    const subtopics = roster.subjects.flatMap((subject) => subtopicsFor(data, subject, 6))
    if (!subtopics.length || !roster.students.length) continue
    const subtopicIds = new Set(subtopics.map((item) => item.id))

    subtopics.forEach((subtopic, index) => {
      out.scheme.push({ classId: roster.classId, subtopicId: subtopic.id, open: true, openedAt: dayOffset("2026-09-14", index * 5) })
    })

    const means = new Map<string, number[]>()
    for (const student of roster.students) {
      const ability = (rand(`${student.id}-ability`) - 0.5) * 44 + roster.skill + (student.username === "aminar" ? 22 : 0)
      subtopics.forEach((subtopic, index) => {
        const key = `${student.id}-${subtopic.id}`
        const late = index >= subtopics.length - 2
        if (rand(`${key}-covered`) > (late ? 0.55 : 0.95)) return
        const topic = data.topics.find((item) => item.id === subtopic.topicId)
        const subject = topic ? data.subjects.find((item) => item.id === topic.subjectId) : undefined
        const subjectBias = subject ? (rand(`${student.id}-${subject.id}`) - 0.5) * 38 : 0
        const ease = (rand(`${subtopic.id}-ease`) - 0.5) * 16
        const noise = (rand(`${key}-noise`) - 0.5) * 28
        const mastery = Math.round(clamp(64 + ability + subjectBias + ease + noise - (late ? 10 : 0), 8, 99))
        const evidenceCount = 1 + Math.floor(rand(`${key}-evidence`) * 4)
        const struggling = mastery < 42 && rand(`${key}-struggle`) < 0.6
        const reviewDue = mastery >= 70 && rand(`${key}-review`) < 0.3
        const date = dayOffset("2026-10-05", Math.min(53, index * 4 + Math.floor(rand(`${key}-day`) * 10)))
        out.progress.push(progressRow(student.id, subtopic.id, mastery, evidenceCount, struggling, reviewDue, date, roster.recite ? "Recitation mark" : "Homework quiz"))
        means.set(subtopic.id, [...(means.get(subtopic.id) ?? []), mastery])
      })
    }

    // Reteach focus points on the two weakest subtopics, plus one struggling student.
    const weakest = [...means.entries()]
      .map(([subtopicId, values]) => ({ subtopicId, mean: values.reduce((sum, value) => sum + value, 0) / values.length }))
      .sort((a, b) => a.mean - b.mean)
      .slice(0, roster.classId === "class-3a" ? 1 : 2)
    weakest.forEach((item, index) => {
      out.focus.push({
        id: `focus-demo-${roster.classId}-${index + 1}`,
        schoolId: SCHOOL,
        scope: "class",
        classId: roster.classId,
        subtopicId: item.subtopicId,
        kind: "Class",
        madeBy: "Rule",
        openedAt: "2026-11-24",
        pinned: index === 0,
        note: index === 0 ? "Several students are below 50 here. Try a short reteach." : "Worth a quick recap next lesson.",
        status: "Open",
      })
    })
    const strugglingRow = out.progress.find((row) => row.struggling && roster.students.some((student) => student.id === row.studentId))
    if (strugglingRow) {
      out.focus.push({
        id: `focus-demo-${roster.classId}-student`,
        schoolId: SCHOOL,
        scope: "student",
        classId: roster.classId,
        studentId: strugglingRow.studentId,
        subtopicId: strugglingRow.subtopicId,
        kind: "Struggling",
        madeBy: "Rule",
        openedAt: "2026-11-25",
        pinned: false,
        note: "",
        status: "Open",
      })
    }

    // Work: one overdue, one due this week, one later.
    const questions = data.questions.filter((question) => !question.archived && question.subtopicIds.some((id) => subtopicIds.has(id)))
    const pool = questions.length >= 3 ? questions : data.questions.filter((question) => !question.archived).slice(0, 6)
    const works = [
      { suffix: "overdue", opens: "2026-11-14T09:00:00Z", due: "2026-11-26T17:00:00Z", status: "Past due" as const, title: `${subtopics[0]?.name ?? roster.name} homework` },
      { suffix: "week", opens: "2026-11-24T09:00:00Z", due: "2026-12-02T17:00:00Z", status: "Open" as const, title: `${subtopics[Math.min(2, subtopics.length - 1)]?.name ?? roster.name} check` },
      { suffix: "later", opens: "2026-11-28T09:00:00Z", due: "2026-12-12T17:00:00Z", status: "Open" as const, title: `${subtopics[Math.min(4, subtopics.length - 1)]?.name ?? roster.name} quiz` },
    ]
    works.forEach((work, workIndex) => {
      const chosen = pool.slice((workIndex * 2) % Math.max(1, pool.length - 2), ((workIndex * 2) % Math.max(1, pool.length - 2)) + 3)
      if (!chosen.length) return
      const assessmentId = `assess-demo-${roster.classId}-${work.suffix}`
      const assignmentId = `work-demo-${roster.classId}-${work.suffix}`
      out.assessments.push({
        id: assessmentId,
        schoolId: SCHOOL,
        title: work.title,
        kind: "Homework",
        instructions: "Answer every question. Take your time and check your answers before you hand in.",
        questionIds: chosen.map((question) => question.id),
        marks: Object.fromEntries(chosen.map((question) => [question.id, question.marks || 1])),
        showAnswers: "After return",
        shuffle: false,
        paper: false,
        used: true,
      })
      out.assignments.push({
        id: assignmentId,
        schoolId: SCHOOL,
        assessmentId,
        classId: roster.classId,
        studentIds: roster.students.map((student) => student.id),
        opensAt: work.opens,
        dueAt: work.due,
        note: workIndex === 0 ? "Bring your notebook to the next lesson." : "",
        status: work.status,
      })
      roster.students.forEach((student) => {
        const roll = rand(`${assignmentId}-${student.id}-state`)
        let state: Submission["status"] | null
        if (student.username === "aminar") state = workIndex === 0 ? "Returned" : null
        else if (workIndex === 0) state = roll < 0.6 ? "Returned" : roll < 0.88 ? "Handed in" : "Not started"
        else if (workIndex === 1) state = roll < 0.45 ? "Handed in" : roll < 0.55 ? "Returned" : null
        else state = roll < 0.15 ? "Handed in" : null
        if (!state) return
        const returned = state === "Returned"
        out.submissions.push({
          id: `sub-demo-${roster.classId}-${work.suffix}-${student.username}`,
          assignmentId,
          studentId: student.id,
          status: state,
          handedInAt: state === "Not started" ? undefined : workIndex === 0 ? "2026-11-26T16:30:00Z" : "2026-11-28T18:15:00Z",
          late: workIndex === 0 && state !== "Not started" && roll > 0.5,
          feedback: returned ? feedbackLines[Math.floor(rand(`${student.id}-feedback`) * feedbackLines.length)] : "",
          savedForLater: false,
          items: state === "Not started" ? [] : chosen.map((question) => itemFor(question, student.id, returned)),
        })
      })
    })

    // Class 3A already has overdue Oak homework. Most of the class has done it, so record
    // returned or handed-in work for students who have no submission yet (never a second one).
    if (roster.classId === "class-3a") {
      const cutoff = new Date("2026-11-29T00:00:00Z").getTime()
      const existing = new Set(data.submissions.map((item) => `${item.assignmentId}|${item.studentId}`))
      data.assignments
        .filter((work) => work.classId === "class-3a" && !work.id.startsWith("work-demo-") && new Date(work.dueAt).getTime() < cutoff)
        .forEach((work) => {
          const assessment = data.assessments.find((item) => item.id === work.assessmentId)
          const questions = (assessment?.questionIds ?? [])
            .map((id) => data.questions.find((question) => question.id === id))
            .filter((question): question is Question => Boolean(question))
          roster.students
            .filter((student) => work.studentIds.includes(student.id) && !existing.has(`${work.id}|${student.id}`))
            .forEach((student) => {
              const roll = rand(`${work.id}-${student.id}-state`)
              const state = student.username === "aminar" || roll < 0.7 ? "Returned" : roll < 0.85 ? "Handed in" : null
              if (!state) return
              out.submissions.push({
                id: `sub-demo-${work.id}-${student.username}`,
                assignmentId: work.id,
                studentId: student.id,
                status: state,
                handedInAt: "2026-11-24T17:20:00Z",
                late: roll > 0.8,
                feedback: state === "Returned" ? feedbackLines[Math.floor(rand(`${work.id}-${student.id}-fb`) * feedbackLines.length)] : "",
                savedForLater: false,
                items: questions.map((question) => itemFor(question, student.id, state === "Returned")),
              })
            })
        })
    }

    if (roster.recite) {
      roster.students
        .filter((student) => rand(`${roster.classId}-${student.id}-recording`) < 0.3)
        .slice(0, 4)
        .forEach((student, index) => {
          out.recordings.push({
            id: `rec-demo-${roster.classId}-${student.username}`,
            studentId: student.id,
            classId: roster.classId,
            label: surahs[(index + roster.classId.length) % surahs.length],
            length: `0:${String(30 + Math.floor(rand(`${student.id}-len`) * 29)).padStart(2, "0")}`,
            handedInAt: `2026-11-${String(24 + index).padStart(2, "0")}T18:${String(10 + index * 7).padStart(2, "0")}:00Z`,
            daysLeft: 4 + Math.floor(rand(`${student.id}-days`) * 10),
            deleted: false,
            returned: false,
          })
        })
    }

    for (const student of roster.students) {
      const points = roster.classId === "class-3a" ? 0 : out.boards.find((board) => board.classId === roster.classId)?.weeklyXp[student.id] ?? 0
      if (!points) continue
      out.xpEntries.push({
        id: `xp-demo-${student.id}`,
        schoolId: SCHOOL,
        studentId: student.id,
        classId: roster.classId,
        kind: "homework",
        points,
        refId: `seed-week-${student.id}`,
        earnedAt: "2026-11-26T16:00:00Z",
        countsOnBoard: true,
        dayKey: "2026-11-26",
        weekStart: WEEK,
      })
    }
  }

  const waiting = out.submissions.filter((item) => item.status === "Handed in").length
  out.notifications.push(
    {
      id: "note-demo-marking",
      staffId: "staff-huda",
      text: `${waiting} submissions are waiting to be marked across your classes.`,
      href: "/teacher/marking",
      at: "2026-11-28T18:30:00Z",
      read: false,
      email: true,
    },
    {
      id: "note-demo-reteach",
      staffId: "staff-huda",
      text: "Reteach? Some students in 5B are finding an Aqidah topic hard.",
      href: "/teacher/classes/class-5b?tab=heatmap",
      at: "2026-11-27T17:05:00Z",
      read: false,
      email: false,
    },
    {
      id: "note-demo-recordings",
      staffId: "staff-huda",
      text: "New recitations are waiting from Hifz Circle and Tajweed 2.",
      href: "/teacher/recitation",
      at: "2026-11-26T19:00:00Z",
      read: false,
      email: false,
    },
  )

  return out
}

/**
 * Merge the showcase into a payload. Only records whose id (or key) is missing
 * are added; board XP is added only for students who have no entry yet.
 */
export function ensureDemoShowcase(data: Data): { data: Data; added: boolean } {
  const built = buildShowcase(data)
  let added = false

  function byId<T extends { id: string }>(existing: T[], extra: T[]) {
    const seen = new Set(existing.map((item) => item.id))
    const fresh = extra.filter((item) => !seen.has(item.id))
    if (!fresh.length) return existing
    added = true
    return [...existing, ...fresh]
  }

  function byKey<T>(existing: T[], extra: T[], key: (item: T) => string) {
    const seen = new Set(existing.map(key))
    const fresh = extra.filter((item) => !seen.has(key(item)))
    if (!fresh.length) return existing
    added = true
    return [...existing, ...fresh]
  }

  const students = byId(data.students, built.students)
  const known = new Set(students.map((item) => item.id))
  const classes = byId(data.classes, built.classes)
  const classIds = new Set(classes.map((item) => item.id))
  const ownStudent = <T extends { studentId: string }>(items: T[]) => items.filter((item) => known.has(item.studentId))
  const ownClass = <T extends { classId: string }>(items: T[]) => items.filter((item) => classIds.has(item.classId))

  const boards = byKey(data.boards, ownClass(built.boards), (item) => item.classId).map((board) => {
    const extra = built.boards.find((item) => item.classId === board.classId)
    if (!extra) return board
    const missing = Object.entries(extra.weeklyXp).filter(([studentId]) => known.has(studentId) && !(studentId in board.weeklyXp))
    if (!missing.length) return board
    added = true
    return { ...board, weeklyXp: { ...board.weeklyXp, ...Object.fromEntries(missing) } }
  })

  const next: Data = {
    ...data,
    staff: byId(data.staff, built.staff),
    classes,
    students,
    scheme: byKey(data.scheme, ownClass(built.scheme), (item) => `${item.classId}|${item.subtopicId}`),
    progress: byId(data.progress, ownStudent(built.progress)),
    assessments: byId(data.assessments, built.assessments),
    assignments: byId(data.assignments, ownClass(built.assignments)),
    submissions: byId(data.submissions, ownStudent(built.submissions)),
    recordings: byId(data.recordings, ownStudent(ownClass(built.recordings))),
    focus: byId(data.focus, ownClass(built.focus)),
    boards,
    hifzPlans: byKey(data.hifzPlans, ownStudent(built.hifzPlans), (item) => item.studentId),
    xpEntries: byId(data.xpEntries ?? [], ownStudent(built.xpEntries)),
    notifications: byId(data.notifications, built.notifications),
  }
  return { data: added ? next : data, added }
}
