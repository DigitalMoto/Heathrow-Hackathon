import type {
  Progress,
  Question,
  RecitationMark,
  Recording,
  SchemeRow,
  Subject,
  Subtopic,
  Topic,
} from "@/lib/teacher/types"

const schoolId = "school-demo"

export const RECITE_SUBJECT_IDS = new Set([
  "subject-qaida",
  "subject-tajweed",
  "subject-hifz",
])

const DEMO_CLASS_ID = "class-3a"
const OPENED_AT = "2026-11-03"

export const reciteSubjects: Subject[] = [
  { id: "subject-qaida", schoolId, name: "Qaida", arabicName: "قاعدة", kind: "Recite" },
  { id: "subject-tajweed", schoolId, name: "Tajweed", arabicName: "تجويد", kind: "Recite" },
  { id: "subject-hifz", schoolId, name: "Hifz", arabicName: "حفظ", kind: "Recite" },
]

export const reciteTopics: Topic[] = [
  { id: "topic-letters", subjectId: "subject-qaida", name: "Letters", order: 1 },
  {
    id: "topic-noon",
    subjectId: "subject-tajweed",
    name: "Noon sakinah and tanween",
    order: 1,
  },
  { id: "topic-throat", subjectId: "subject-tajweed", name: "Throat letters", order: 2 },
  { id: "topic-madd", subjectId: "subject-tajweed", name: "Madd", order: 3 },
  { id: "topic-short", subjectId: "subject-hifz", name: "Short surahs", order: 1 },
]

export const reciteSubtopics: Subtopic[] = [
  sub("sub-alif", "topic-letters", "Alif", "ألف", 1, [], 2),
  sub("sub-idgham", "topic-noon", "Idgham", "إدغام", 1, [], 3),
  sub("sub-ikhfa", "topic-noon", "Ikhfa", "إخفاء", 2, [], 2),
  sub("sub-iqlab", "topic-noon", "Iqlab", "إقلاب", 3, [], 2),
  sub("sub-izhar", "topic-noon", "Izhar", "إظهار", 4, [], 2),
  sub("sub-throat", "topic-throat", "Throat letters", "حروف الحلق", 1, [], 3),
  sub("sub-madd", "topic-madd", "Madd", "مد", 1, ["sub-throat"], 3),
  sub("sub-ikhlas", "topic-short", "Al-Ikhlas", "الإخلاص", 1, [], 3, true),
]

export const reciteOpenSubtopicIds = new Set([
  "sub-alif",
  "sub-idgham",
  "sub-ikhfa",
  "sub-izhar",
  "sub-throat",
  "sub-madd",
  "sub-ikhlas",
])

export const RECITE_SUBTOPIC_IDS = new Set(reciteSubtopics.map((item) => item.id))

export function buildReciteScheme(classIds: string[]): SchemeRow[] {
  return classIds.flatMap((classId) =>
    reciteSubtopics.map((item) => {
      const open = classId === DEMO_CLASS_ID && reciteOpenSubtopicIds.has(item.id)
      return {
        classId,
        subtopicId: item.id,
        open,
        openedAt: open ? OPENED_AT : undefined,
      }
    }),
  )
}

export function buildReciteDemoQuestions(
  review: (authorId: string, status?: Question["review"]["status"]) => Question["review"],
): Question[] {
  return [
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
  ]
}

export function buildReciteDemoProgress(
  classStudentIds: string[],
  struggling: Set<string>,
  row: (
    studentId: string,
    subtopicId: string,
    mastery: number,
    evidenceCount: number,
    strugglingFlag: boolean,
    lastResultAt: string,
  ) => Progress,
): Progress[] {
  const progress: Progress[] = []
  for (const studentId of classStudentIds) {
    const hard = struggling.has(studentId)
    progress.push(
      row(studentId, "sub-idgham", hard ? 34 : 82, hard ? 2 : 4, hard, "2026-11-21"),
      row(studentId, "sub-ikhfa", 58, 2, false, "2026-11-18"),
      row(studentId, "sub-throat", 76, 3, false, "2026-11-12"),
      row(
        studentId,
        "sub-madd",
        studentId === "stu-aminar" ? 88 : 46,
        2,
        false,
        "2026-11-19",
      ),
    )
  }
  return progress
}

export function buildReciteDemoRecitation(): RecitationMark[] {
  return [
    {
      id: "rec-amina",
      studentId: "stu-aminar",
      classId: DEMO_CLASS_ID,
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
  ]
}

export function buildReciteDemoRecordings(): Recording[] {
  return [
    {
      id: "rec-wait",
      studentId: "stu-aminar",
      classId: DEMO_CLASS_ID,
      label: "Al-Ikhlas",
      length: "0:42",
      handedInAt: "2026-11-27T19:00:00Z",
      daysLeft: 52,
      deleted: false,
      returned: false,
    },
  ]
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