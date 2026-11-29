"use client"

import Link from "next/link"
import { useEffect, useMemo, useState } from "react"
import { cn } from "cn"

import { Pill } from "@/components/meta"
import { CurriculumCourseMeta } from "@/components/teacher/curriculum-course-meta"
import { CurriculumSubtopicPanel } from "@/components/teacher/curriculum-subtopic-panel"
import { LessonBlocks } from "@/components/teacher/lesson-blocks"
import { Button } from "@/components/ui/button"
import { topicCurriculumLabel } from "@/lib/teacher/curriculum-labels"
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
  const [panelOpen, setPanelOpen] = useState(false)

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

  function selectSubtopic(id: string) {
    setSubtopicId(id)
    setPanelOpen(true)
  }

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

  const customTagCount = subtopic
    ? (subtopic.lessonPreferences?.length ?? 0) + (subtopic.lessonAdaptations?.length ?? 0)
    : 0

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-heading text-[1.75rem] leading-none">Curriculum</h1>
          {subtopic && subject && topic ? (
            <p className="mt-2 text-sm text-muted-foreground">
              <span className="text-foreground">{subject.name}</span>
              <span aria-hidden> → </span>
              <span className="text-foreground">{topic.name}</span>
              <span aria-hidden> → </span>
              <span className="font-medium text-foreground">{subtopic.name}</span>
            </p>
          ) : (
            <p className="mt-2 text-sm text-muted-foreground">Pick a subtopic to see content and customise lessons.</p>
          )}
        </div>
        {subtopic ? (
          <Button type="button" className="h-11 w-fit shrink-0" onClick={() => setPanelOpen(true)}>
            Customise lessons
          </Button>
        ) : null}
      </div>
      {head ? null : <p className="text-sm">Only the head can change the curriculum.</p>}
      <div className="grid gap-4 xl:grid-cols-4 lg:grid-cols-2">
        <Column title="Subjects">
          {tree.map((item) => (
            <button
              key={item.id}
              type="button"
              className={cn(
                "flex h-11 items-center justify-between gap-2 rounded-lg px-2 text-left text-sm transition-colors",
                item.id === subjectId ? "bg-muted font-medium" : "hover:bg-muted/60",
              )}
              onClick={() => {
                setSubjectId(item.id)
                const first = item.topics[0]
                setTopicId(first?.id ?? "")
                setSubtopicId(first?.subtopics[0]?.id ?? "")
                setPanelOpen(false)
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
          {(subject?.topics ?? []).map((item) => {
            const label = topicCurriculumLabel(teacher.data, item.id)
            return (
              <button
                key={item.id}
                type="button"
                className={cn(
                  "min-h-11 rounded-lg px-2 py-2 text-left text-sm transition-colors",
                  item.id === topicId ? "bg-muted font-medium" : "hover:bg-muted/60",
                )}
                onClick={() => {
                  setTopicId(item.id)
                  setSubtopicId(item.subtopics[0]?.id ?? "")
                  setPanelOpen(false)
                }}
              >
                <span className="block leading-snug">{item.name}</span>
                <CurriculumCourseMeta label={label} className="mt-1.5" />
              </button>
            )
          })}
        </Column>
        <Column title="Subtopics">
          {subtopics.map((item) => {
            const ready = hasContent(teacher.data, item.id)
            const selected = item.id === subtopicId
            const tags =
              (item.lessonPreferences?.length ?? 0) + (item.lessonAdaptations?.length ?? 0)
            return (
              <p key={item.id} className="m-0">
                <button
                  type="button"
                  aria-current={selected ? "true" : undefined}
                  className={cn(
                    "flex w-full flex-col gap-1.5 rounded-xl border px-3 py-3 text-left text-sm transition-colors",
                    selected
                      ? "border-primary/30 bg-primary/5 ring-1 ring-primary/20"
                      : "border-border hover:bg-muted/40",
                  )}
                  onClick={() => selectSubtopic(item.id)}
                >
                  <span className="flex flex-wrap items-center gap-1 font-medium leading-snug">
                    {item.name}
                    {item.teacherLed ? <Pill>Teacher-led</Pill> : null}
                    {item.tradition ? <Pill>{item.tradition}</Pill> : null}
                  </span>
                  <span className="text-xs text-muted-foreground">
                    {ready ? "Lesson or questions linked" : "No content yet"}
                    {item.notes ? " · Notes" : ""}
                    {tags > 0 ? ` · ${tags} lesson tag${tags === 1 ? "" : "s"}` : ""}
                  </span>
                </button>
                {head && selected ? (
                  <Button
                    variant="outline"
                    className="mt-2 h-9 w-fit"
                    onClick={() => teacher.archiveSubtopic(item.id)}
                  >
                    Archive
                  </Button>
                ) : null}
              </p>
            )
          })}
        </Column>
        <Column title={subtopic ? subtopic.name : "Content"}>
          {!subtopic ? (
            <p className="text-sm text-muted-foreground">Pick a subtopic to see lessons and questions.</p>
          ) : (
            <div className="flex flex-col gap-3 text-sm">
              <div className="flex flex-wrap items-center gap-2">
                <Button type="button" variant="outline" className="h-9" onClick={() => setPanelOpen(true)}>
                  Notes &amp; formats
                </Button>
                {customTagCount > 0 ? (
                  <span className="text-xs text-muted-foreground">
                    {customTagCount} customisation tag{customTagCount === 1 ? "" : "s"}
                  </span>
                ) : null}
              </div>
              {subtopic.madrasahReason ? (
                <p className="text-muted-foreground">{subtopic.madrasahReason}</p>
              ) : null}
              {subtopic.notes ? (
                <p>
                  <span className="font-medium">Your notes: </span>
                  {subtopic.notes}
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
                  No approved lesson yet. Open <strong className="font-medium text-foreground">Customise lessons</strong>{" "}
                  to add notes, set formats, or generate a draft.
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
      <CurriculumSubtopicPanel
        open={panelOpen}
        onOpenChange={setPanelOpen}
        subject={subject}
        topic={topic}
        subtopic={subtopic}
        topicCount={subject?.topics.length ?? 0}
      />
    </div>
  )
}

function Column({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-2 rounded-xl border p-3">
      <h2 className="text-sm font-medium">{title}</h2>
      <div className="flex flex-col gap-2">{children}</div>
    </div>
  )
}