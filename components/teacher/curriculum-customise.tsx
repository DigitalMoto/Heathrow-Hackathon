"use client"

import { useEffect, useState } from "react"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { LessonCustomisationPicker } from "@/components/teacher/lesson-customisation-picker"
import {
  sanitiseAdaptationIds,
  sanitisePreferenceIds,
  type LessonAdaptationId,
  type LessonPreferenceId,
} from "@/lib/learning/lesson-customisation"
import type { Subject, Subtopic, Topic } from "@/lib/teacher/types"
import { useTeacher } from "@/lib/teacher/store"

type Props = {
  subject: Subject | undefined
  topic: Topic | undefined
  subtopic: Subtopic | undefined
  topicCount: number
  embedded?: boolean
}

export function CurriculumCustomise({
  subject,
  topic,
  subtopic,
  topicCount,
  embedded,
}: Props) {
  const teacher = useTeacher()
  const head = teacher.staff?.role === "SchoolAdmin"
  const [notes, setNotes] = useState("")
  const [topicName, setTopicName] = useState("")
  const [subtopicName, setSubtopicName] = useState("")
  const [lessonPreferences, setLessonPreferences] = useState<LessonPreferenceId[]>([])
  const [lessonAdaptations, setLessonAdaptations] = useState<LessonAdaptationId[]>([])

  const level = subtopic ? "subtopic" : topic ? "topic" : subject ? "subject" : null
  const levelLabel =
    level === "subtopic"
      ? subtopic!.name
      : level === "topic"
        ? topic!.name
        : level === "subject"
          ? subject!.name
          : ""

  useEffect(() => {
    if (subtopic) setNotes(subtopic.notes ?? "")
    else if (topic) setNotes(topic.notes ?? "")
    else if (subject) setNotes(subject.notes ?? "")
    else setNotes("")
  }, [subject, topic, subtopic])

  useEffect(() => {
    if (subtopic) {
      setLessonPreferences(sanitisePreferenceIds(subtopic.lessonPreferences))
      setLessonAdaptations(sanitiseAdaptationIds(subtopic.lessonAdaptations))
    } else {
      setLessonPreferences([])
      setLessonAdaptations([])
    }
  }, [subtopic])

  function saveLessonCustomisation() {
    if (!subtopic) return
    const result = teacher.saveCurriculum("subtopic", {
      ...subtopic,
      lessonPreferences,
      lessonAdaptations,
    })
    if (!result.ok) toast.error(result.error)
    else toast.success("Lesson customisation saved for this syllabus point")
  }

  function saveNotes() {
    if (!level) return
    if (subtopic) {
      const result = teacher.saveCurriculum("subtopic", {
        ...subtopic,
        notes,
        lessonPreferences,
        lessonAdaptations,
      })
      if (!result.ok) toast.error(result.error)
      else toast.success("Teaching notes saved")
      return
    }
    if (topic) {
      const result = teacher.saveCurriculum("topic", { ...topic, notes })
      if (!result.ok) toast.error(result.error)
      else toast.success("Topic notes saved")
      return
    }
    if (subject) {
      const result = teacher.saveCurriculum("subject", { ...subject, notes })
      if (!result.ok) toast.error(result.error)
      else toast.success("Subject notes saved")
    }
  }

  function addTopic(event: React.FormEvent) {
    event.preventDefault()
    if (!subject || !topicName.trim()) return
    const order = topicCount > 0 ? topicCount + 1 : 1
    const result = teacher.saveCurriculum("topic", {
      subjectId: subject.id,
      name: topicName.trim(),
      order,
    })
    if (!result.ok) toast.error(result.error)
    else {
      toast.success("Topic added")
      setTopicName("")
    }
  }

  function addSubtopic(event: React.FormEvent) {
    event.preventDefault()
    if (!topic || !subtopicName.trim()) return
    const siblings = teacher.data.subtopics.filter((item) => item.topicId === topic.id)
    const order = siblings.length > 0 ? Math.max(...siblings.map((item) => item.order)) + 1 : 1
    const result = teacher.saveCurriculum("subtopic", {
      topicId: topic.id,
      name: subtopicName.trim(),
      order,
      prerequisiteIds: [],
      importance: 2,
      tradition: "",
      teacherLed: false,
      honorific: "",
    })
    if (!result.ok) toast.error(result.error)
    else {
      toast.success("Subtopic added")
      setSubtopicName("")
    }
  }

  return (
    <div className={embedded ? "flex flex-col gap-6" : "flex max-w-2xl flex-col gap-6 border p-4"}>
      {embedded ? null : (
        <div>
          <h2 className="text-sm font-medium">Bespoke for your madrasah</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Add topics and subtopics and write teaching notes your students can see.{" "}
            {head
              ? "You can also archive nodes from the tree above."
              : "Only the head can archive nodes or change prerequisites."}
          </p>
        </div>
      )}
      {level ? (
        <FieldGroup>
          <Field>
            <FieldLabel htmlFor="curriculum-notes">
              Notes for {levelLabel}
              {level === "subtopic" ? " (shown on the student subtopic screen)" : ""}
            </FieldLabel>
            <Textarea
              id="curriculum-notes"
              className="min-h-24 text-sm"
              value={notes}
              onChange={(event) => setNotes(event.target.value)}
              placeholder="What to cover, local emphasis, homework hints, age adjustments…"
            />
          </Field>
          <Button type="button" className="h-11 w-fit" onClick={saveNotes}>
            Save notes
          </Button>
        </FieldGroup>
      ) : (
        <p className="text-sm text-muted-foreground">Select a subject, topic or subtopic to add notes.</p>
      )}
      {subtopic ? (
        <section className="flex flex-col gap-3 border-t border-border pt-4">
          <LessonCustomisationPicker
            preferences={lessonPreferences}
            adaptations={lessonAdaptations}
            onPreferencesChange={setLessonPreferences}
            onAdaptationsChange={setLessonAdaptations}
          />
          <Button type="button" className="h-11 w-fit" onClick={saveLessonCustomisation}>
            Save lesson customisation
          </Button>
        </section>
      ) : null}
      {embedded ? null : (
        <>
      <form className="flex flex-col gap-3" onSubmit={addTopic}>
        <Field>
          <FieldLabel htmlFor="new-topic-name">Add topic in {subject?.name ?? "this subject"}</FieldLabel>
          <Input
            id="new-topic-name"
            className="h-11"
            value={topicName}
            onChange={(event) => setTopicName(event.target.value)}
            disabled={!subject}
            placeholder="Topic name"
          />
        </Field>
        <Button type="submit" className="h-11 w-fit" disabled={!subject || !topicName.trim()}>
          Add topic
        </Button>
      </form>
      <form className="flex flex-col gap-3" onSubmit={addSubtopic}>
        <Field>
          <FieldLabel htmlFor="new-subtopic-name">Add subtopic in {topic?.name ?? "this topic"}</FieldLabel>
          <Input
            id="new-subtopic-name"
            className="h-11"
            value={subtopicName}
            onChange={(event) => setSubtopicName(event.target.value)}
            disabled={!topic}
            placeholder="Subtopic name"
          />
        </Field>
        <Button type="submit" className="h-11 w-fit" disabled={!topic || !subtopicName.trim()}>
          Add subtopic
        </Button>
      </form>
        </>
      )}
    </div>
  )
}