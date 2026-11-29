"use client"

import Link from "next/link"
import { useEffect, useMemo, useState } from "react"

import { Pill } from "@/components/meta"
import { CurriculumCustomise } from "@/components/teacher/curriculum-customise"
import { CurriculumExpand } from "@/components/teacher/curriculum-expand"
import { LessonBlocks } from "@/components/teacher/lesson-blocks"
import { Button } from "@/components/ui/button"
import { hasContent, subjectTree } from "@/lib/teacher/read"
import { useTeacher } from "@/lib/teacher/store"

export default function CurriculumPage() {
  const teacher = useTeacher()
  const head = teacher.staff?.role === "SchoolAdmin"
  const tree = subjectTree(teacher.data, teacher.staff?.schoolId ?? "")
  const [subjectId, setSubjectId] = useState(tree[0]?.id ?? "")
  const [topicId, setTopicId] = useState(tree[0]?.topics[0]?.id ?? "")
  const [subtopicId, setSubtopicId] = useState(
    tree[0]?.topics[0]?.subtopics[0]?.id ?? "",
  )

  const subject = tree.find((item) => item.id === subjectId)
  const topic = subject?.topics.find((item) => item.id === topicId)
  const subtopics = topic?.subtopics ?? []
  const subtopic = subtopics.find((item) => item.id === subtopicId)

  useEffect(() => {
    if (!subject && tree[0]) setSubjectId(tree[0].id)
  }, [subject, tree])

  useEffect(() => {
    if (!topic && subject?.topics[0]) setTopicId(subject.topics[0].id)
  }, [topic, subject])

  useEffect(() => {
    if (!subtopic && subtopics[0]) setSubtopicId(subtopics[0].id)
  }, [subtopic, subtopics])

  const content = useMemo(() => {
    if (!subtopic) return null
    const lessons = teacher.data.lessons.filter(
      (item) =>
        item.schoolId === teacher.staff?.schoolId &&
        !item.archived &&
        item.subtopicIds.includes(subtopic.id),
    )
    const questions = teacher.data.questions.filter(
      (item) =>
        item.schoolId === teacher.staff?.schoolId &&
        !item.archived &&
        item.subtopicIds.includes(subtopic.id),
    )
    const approvedLessons = lessons.filter((item) => item.review.status === "Approved")
    const approvedQuestions = questions.filter((item) => item.review.status === "Approved")
    return { lessons, questions, approvedLessons, approvedQuestions }
  }, [subtopic, teacher.data, teacher.staff?.schoolId])

  return (
    <div className="flex flex-col gap-4">
      <h1 className="font-heading text-[1.75rem] leading-none">Curriculum</h1>
      {head ? null : <p className="text-sm">Only the head can change the curriculum.</p>}
      <div className="grid gap-4 xl:grid-cols-4 lg:grid-cols-2">
        <Column title="Subjects">
          {tree.map((item) => (
            <button
              key={item.id}
              type="button"
              className={`flex h-11 items-center justify-between gap-2 text-left text-sm ${item.id === subjectId ? "font-medium" : ""}`}
              onClick={() => {
                setSubjectId(item.id)
                const first = item.topics[0]
                setTopicId(first?.id ?? "")
                setSubtopicId(first?.subtopics[0]?.id ?? "")
              }}
            >
              <span>{item.name}</span>
              {item.arabicName ? (
                <span lang="ar" dir="rtl" className="font-arabic">
                  {item.arabicName}
                </span>
              ) : null}
            </button>
          ))}
        </Column>
        <Column title="Topics">
          {(subject?.topics ?? []).length === 0 ? (
            <p className="text-sm">No topics in this subject yet.</p>
          ) : null}
          {(subject?.topics ?? []).map((item) => (
            <button
              key={item.id}
              type="button"
              className={`h-11 text-left text-sm ${item.id === topicId ? "font-medium" : ""}`}
              onClick={() => {
                setTopicId(item.id)
                setSubtopicId(item.subtopics[0]?.id ?? "")
              }}
            >
              {item.name}
            </button>
          ))}
        </Column>
        <Column title="Subtopics">
          {subtopics.map((item) => {
            const ready = hasContent(teacher.data, item.id)
            return (
              <div key={item.id} className="flex flex-col gap-1 border-b border-border pb-2 last:border-0">
                <button
                  type="button"
                  className={`text-left text-sm ${item.id === subtopicId ? "font-medium" : ""}`}
                  onClick={() => setSubtopicId(item.id)}
                >
                  <span className="flex flex-wrap items-center gap-1">
                    {item.name}
                    {item.teacherLed ? <Pill>Teacher-led</Pill> : null}
                    {item.tradition ? <Pill>{item.tradition}</Pill> : null}
                  </span>
                </button>
                <p className="text-xs text-muted-foreground">
                  {ready ? "Lesson or questions linked" : "No content yet"}
                  {item.notes ? " · Your notes" : ""}
                </p>
                {head ? (
                  <Button
                    variant="outline"
                    className="h-9 w-fit"
                    onClick={() => teacher.archiveSubtopic(item.id)}
                  >
                    Archive
                  </Button>
                ) : null}
              </div>
            )
          })}
        </Column>
        <Column title="Content">
          {!subtopic ? (
            <p className="text-sm text-muted-foreground">Pick a subtopic to see lessons and questions.</p>
          ) : (
            <div className="flex flex-col gap-3 text-sm">
              {subtopic.madrasahReason ? (
                <p className="text-muted-foreground">{subtopic.madrasahReason}</p>
              ) : null}
              {subtopic.notes ? (
                <p>
                  <span className="font-medium">Your notes: </span>
                  {subtopic.notes}
                </p>
              ) : null}
              {subtopic.lessonPreferences?.length || subtopic.lessonAdaptations?.length ? (
                <p className="text-muted-foreground">
                  <span className="font-medium text-foreground">Lesson customisation: </span>
                  {[...(subtopic.lessonPreferences ?? []), ...(subtopic.lessonAdaptations ?? [])].length} tag
                  {[...(subtopic.lessonPreferences ?? []), ...(subtopic.lessonAdaptations ?? [])].length === 1
                    ? ""
                    : "s"}{" "}
                  set on this syllabus point
                </p>
              ) : null}
              {topic?.notes ? (
                <p className="text-muted-foreground">
                  <span className="font-medium text-foreground">Topic: </span>
                  {topic.notes}
                </p>
              ) : null}
              {content?.approvedLessons[0] ? (
                <section className="flex flex-col gap-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-medium">{content.approvedLessons[0].title}</span>
                    <Link
                      className="text-xs underline"
                      href={`/teacher/lessons/${content.approvedLessons[0].id}`}
                    >
                      Edit lesson
                    </Link>
                  </div>
                  <LessonBlocks blocks={content.approvedLessons[0].blocks} />
                  {content.approvedLessons.length > 1 ? (
                    <p className="text-xs text-muted-foreground">
                      +{content.approvedLessons.length - 1} more lesson
                      {content.approvedLessons.length > 2 ? "s" : ""} in Lessons
                    </p>
                  ) : null}
                </section>
              ) : (
                <p className="text-muted-foreground">
                  No approved lesson yet. Oak slide decks are not imported in Phase 1; add a lesson in
                  Content → Lessons.
                </p>
              )}
              {content && content.approvedQuestions.length > 0 ? (
                <div className="flex flex-col gap-2">
                  <p className="font-medium">
                    Questions ({content.approvedQuestions.length} approved)
                  </p>
                  <ul className="list-inside list-disc gap-1">
                    {content.approvedQuestions.slice(0, 5).map((item) => (
                      <li key={item.id} className="text-muted-foreground">
                        {item.text}
                      </li>
                    ))}
                  </ul>
                  {content.approvedQuestions.length > 5 ? (
                    <Link className="text-xs underline" href="/teacher/questions">
                      View all in Question bank
                    </Link>
                  ) : (
                    <Link className="text-xs underline" href="/teacher/questions">
                      Open Question bank
                    </Link>
                  )}
                </div>
              ) : null}
            </div>
          )}
        </Column>
      </div>
      <CurriculumCustomise
        subject={subject}
        topic={topic}
        subtopic={subtopic}
        topicCount={subject?.topics.length ?? 0}
      />
      <CurriculumExpand subtopic={subtopic} />
    </div>
  )
}

function Column({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-2 rounded-xl border p-3">
      <h2 className="text-sm font-medium">{title}</h2>
      {children}
    </div>
  )
}