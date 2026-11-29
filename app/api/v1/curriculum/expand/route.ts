import { NextResponse } from "next/server"

import { expandCurriculumContent } from "@/lib/ai/expand-curriculum"
import { readStaffSession } from "@/lib/auth/session"
import { sanitiseAdaptationIds, sanitisePreferenceIds } from "@/lib/learning/lesson-customisation"
import { loadTeacherData } from "@/lib/teacher/repository"
import { subtopicPath } from "@/lib/teacher/read"

export async function POST(request: Request) {
  const session = await readStaffSession()
  if (!session) {
    return NextResponse.json({ error: "Sign in again." }, { status: 401 })
  }

  const body = (await request.json()) as {
    subtopicId?: string
    focus?: string
    questionCount?: number
    includeLesson?: boolean
    learningPreferences?: string[]
    lessonAdaptations?: string[]
    studentId?: string
  }
  const subtopicId = body.subtopicId?.trim()
  if (!subtopicId) {
    return NextResponse.json({ error: "Pick a subtopic." }, { status: 400 })
  }

  const questionCount = Math.min(Math.max(body.questionCount ?? 4, 1), 8)
  const includeLesson = body.includeLesson !== false

  try {
    const { data } = await loadTeacherData()
    if (!data.subjects.some((item) => item.schoolId === session.schoolId)) {
      return NextResponse.json({ error: "School not found." }, { status: 404 })
    }
    const path = subtopicPath(data, subtopicId)
    if (!path.subtopic || !path.topic || !path.subject) {
      return NextResponse.json({ error: "Subtopic not found." }, { status: 404 })
    }
    if (path.subject.schoolId !== session.schoolId) {
      return NextResponse.json({ error: "Not allowed." }, { status: 403 })
    }

    const existingLesson = data.lessons.find(
      (item) =>
        item.schoolId === session.schoolId &&
        !item.archived &&
        item.subtopicIds.includes(subtopicId),
    )

    const student = body.studentId?.trim()
      ? data.students.find((item) => item.id === body.studentId?.trim() && item.schoolId === session.schoolId)
      : undefined
    const preferences = [
      ...new Set([
        ...sanitisePreferenceIds(
          body.learningPreferences !== undefined
            ? body.learningPreferences
            : path.subtopic.lessonPreferences,
        ),
        ...sanitisePreferenceIds(student?.learningPreferences),
      ]),
    ]
    const adaptations = [
      ...new Set([
        ...sanitiseAdaptationIds(
          body.lessonAdaptations !== undefined ? body.lessonAdaptations : path.subtopic.lessonAdaptations,
        ),
        ...sanitiseAdaptationIds(student?.learningNeeds),
      ]),
    ]

    const result = await expandCurriculumContent({
      subjectName: path.subject.name,
      topicName: path.topic.name,
      subtopicName: path.subtopic.name,
      teacherNotes: path.subtopic.notes ?? path.topic.notes,
      existingLessonTitle: existingLesson?.title,
      focus: body.focus?.trim() || undefined,
      questionCount,
      includeLesson,
      learningPreferences: preferences,
      lessonAdaptations: adaptations,
    })

    return NextResponse.json(result)
  } catch (error) {
    const message = error instanceof Error ? error.message : "Could not generate content."
    const status = message.includes("GEMINI_API_KEY") ? 503 : 500
    return NextResponse.json({ error: message }, { status })
  }
}