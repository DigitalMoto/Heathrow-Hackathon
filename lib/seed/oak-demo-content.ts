import type { Lesson, Question, Subtopic } from "@/lib/teacher/types"

function review(authorId: string): Question["review"] {
  return {
    status: "Approved",
    authorId,
    reviewedBy: "staff-huda",
    reviewedAt: "2026-11-28",
    approvedBy: "staff-huda",
    approvedAt: "2026-11-28",
    demo: true,
  }
}

function lessonReview(authorId: string): Lesson["review"] {
  return {
    status: "Approved",
    authorId,
    reviewedBy: "staff-huda",
    reviewedAt: "2026-11-28",
    approvedBy: "staff-huda",
    approvedAt: "2026-11-28",
    demo: true,
  }
}

export function buildOakDemoLessons(
  schoolId: string,
  subtopics: Subtopic[],
): Lesson[] {
  return subtopics.map((sub) => ({
    id: `lesson-oak-${sub.id}`,
    schoolId,
    title: sub.name,
    blocks: [
      {
        type: "text",
        text: `Study focus: ${sub.name}. Class materials are from Oak National Academy (Open Government Licence v3.0). Slides and worksheets stay with your teacher until full import in a later phase.`,
      },
    ],
    subtopicIds: [sub.id],
    tradition: sub.tradition,
    review: lessonReview("staff-kamal"),
    used: true,
    updatedAt: "2026-11-28",
  }))
}

export function buildOakDemoQuestions(
  schoolId: string,
  subtopics: Subtopic[],
): Question[] {
  const decoys = [
    "Idgham with ghunnah",
    "Wudu steps",
    "Alif in Qaida",
    "Madd rules",
  ]
  const out: Question[] = []

  for (const sub of subtopics) {
    const options = [
      sub.name,
      ...decoys.filter((d) => d !== sub.name).slice(0, 3),
    ]
    while (options.length < 4) {
      options.push("Another Tajweed rule")
    }

    out.push(
      {
        id: `q-oak-${sub.id}-mc1`,
        schoolId,
        type: "Multiple choice",
        text: "Which title matches the lesson your teacher opened for you?",
        subtopicIds: [sub.id],
        difficulty: "Easy",
        marks: 1,
        tradition: "",
        review: review("staff-kamal"),
        used: true,
        updatedAt: "2026-11-28",
        options: options.slice(0, 4),
        correctOption: 0,
      },
      {
        id: `q-oak-${sub.id}-tf1`,
        schoolId,
        type: "True or false",
        text: "This subtopic is in the Understand curriculum (Islamic studies), not Qaida or Hifz memorisation.",
        subtopicIds: [sub.id],
        difficulty: "Easy",
        marks: 1,
        tradition: "",
        review: review("staff-kamal"),
        used: true,
        updatedAt: "2026-11-28",
        trueAnswer: true,
      },
      {
        id: `q-oak-${sub.id}-mc2`,
        schoolId,
        type: "Multiple choice",
        text: "Pick the lesson name for this practice set.",
        subtopicIds: [sub.id],
        difficulty: "Easy",
        marks: 1,
        tradition: "",
        review: review("staff-kamal"),
        used: true,
        updatedAt: "2026-11-28",
        options: [sub.name, "Throat letters", "Al-Ikhlas hifz", "Ikhfa"],
        correctOption: 0,
      },
    )
  }

  return out
}