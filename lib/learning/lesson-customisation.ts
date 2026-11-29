export const LESSON_PREFERENCES = [
  {
    id: "visual",
    label: "Visual",
    lessonOptions:
      "Diagrams, illustrations, maps, timelines and demonstrations",
  },
  {
    id: "auditory",
    label: "Auditory",
    lessonOptions: "Spoken explanations, discussion, narration and audio resources",
  },
  {
    id: "reading_writing",
    label: "Reading and writing",
    lessonOptions: "Written explanations, articles, notes and written exercises",
  },
  {
    id: "practical",
    label: "Practical / hands-on",
    lessonOptions: "Experiments, models, manipulatives and real tasks",
  },
  {
    id: "movement",
    label: "Movement-based",
    lessonOptions: "Acting out processes, movement breaks and physical activities",
  },
  {
    id: "discussion",
    label: "Discussion-based",
    lessonOptions: "Debate, questioning, explaining ideas to others",
  },
  {
    id: "reflective",
    label: "Reflective",
    lessonOptions: "Thinking time, journals and opportunities to revisit answers",
  },
  {
    id: "mixed",
    label: "Mixed formats",
    lessonOptions: "Combinations of text, images, audio and practical work",
  },
] as const

export const LESSON_ADAPTATIONS = [
  {
    id: "dyslexia",
    label: "Dyslexia",
    adaptation: "Accessible text, audio support and explicit reading instruction where needed",
  },
  {
    id: "dyscalculia",
    label: "Dyscalculia",
    adaptation: "Concrete objects, visual number models and carefully sequenced practice",
  },
  {
    id: "dysgraphia",
    label: "Dysgraphia / significant writing difficulties",
    adaptation: "Typing, speech-to-text or alternative responses",
  },
  {
    id: "dyspraxia",
    label: "Dyspraxia / developmental coordination difficulties",
    adaptation: "Reduce unnecessary copying and adapt practical tasks",
  },
  {
    id: "adhd",
    label: "ADHD / attention regulation needs",
    adaptation: "Clear task goals, manageable chunks, movement opportunities and feedback",
  },
  {
    id: "working_memory",
    label: "Working-memory difficulties",
    adaptation: "Keep instructions visible; reduce the number of steps held in mind",
  },
  {
    id: "slower_processing",
    label: "Slower processing",
    adaptation: "More thinking time and fewer unnecessary time pressures",
  },
  {
    id: "planning",
    label: "Planning and organisation difficulties",
    adaptation: "Checklists, task breakdowns and progress prompts",
  },
  {
    id: "transfer_learning",
    label: "Difficulty transferring learning",
    adaptation: "Practise the same idea across different examples and contexts",
  },
  {
    id: "moderate_ld",
    label: "Moderate or severe learning difficulties",
    adaptation: "Individually sequenced teaching, concrete examples and supported practice",
  },
  {
    id: "profound_pmd",
    label: "Profound and multiple learning disabilities",
    adaptation: "Individual goals, accessible communication and specialist support",
  },
] as const

export type LessonPreferenceId = (typeof LESSON_PREFERENCES)[number]["id"]
export type LessonAdaptationId = (typeof LESSON_ADAPTATIONS)[number]["id"]

const preferenceIds = new Set(LESSON_PREFERENCES.map((item) => item.id))
const adaptationIds = new Set(LESSON_ADAPTATIONS.map((item) => item.id))

export function sanitisePreferenceIds(values: unknown): LessonPreferenceId[] {
  if (!Array.isArray(values)) return []
  return values.filter((item): item is LessonPreferenceId => typeof item === "string" && preferenceIds.has(item as LessonPreferenceId))
}

export function sanitiseAdaptationIds(values: unknown): LessonAdaptationId[] {
  if (!Array.isArray(values)) return []
  return values.filter((item): item is LessonAdaptationId => typeof item === "string" && adaptationIds.has(item as LessonAdaptationId))
}

export function promptLinesForCustomisation(
  preferences: LessonPreferenceId[],
  adaptations: LessonAdaptationId[],
): string[] {
  const lines: string[] = []
  if (preferences.length) {
    lines.push("Preferred lesson formats (use several; tag each block with pedagogy id):")
    for (const id of preferences) {
      const row = LESSON_PREFERENCES.find((item) => item.id === id)
      if (row) lines.push(`- ${row.label} (${row.id}): ${row.lessonOptions}`)
    }
  }
  if (adaptations.length) {
    lines.push("Learner needs and adaptations (weave into lesson and questions):")
    for (const id of adaptations) {
      const row = LESSON_ADAPTATIONS.find((item) => item.id === id)
      if (row) lines.push(`- ${row.label}: ${row.adaptation}`)
    }
  }
  return lines
}
