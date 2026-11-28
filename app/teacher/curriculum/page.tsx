"use client"

import { useState } from "react"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { subjectTree } from "@/lib/teacher/read"
import { useTeacher } from "@/lib/teacher/store"

export default function CurriculumPage() {
  const teacher = useTeacher()
  const head = teacher.staff?.role === "SchoolAdmin"
  const tree = subjectTree(teacher.data, teacher.staff?.schoolId ?? "")
  const [name, setName] = useState("")
  const [subjectId, setSubjectId] = useState(tree[0]?.id ?? "")
  const [topicId, setTopicId] = useState(tree[0]?.topics[0]?.id ?? "")

  return (
    <div className="flex flex-col gap-4">
      <h1 className="text-xl font-medium">Curriculum</h1>
      {head ? null : <p className="text-sm">Only the head can change the curriculum.</p>}
      <div className="grid gap-4 lg:grid-cols-3">
        <Column title="Subjects">
          {tree.map((subject) => (
            <button key={subject.id} type="button" className="flex h-11 items-center justify-between gap-2 text-left text-sm" onClick={() => setSubjectId(subject.id)}>
              <span>{subject.name}</span>
              {subject.arabicName ? <span lang="ar" dir="rtl" className="font-arabic">{subject.arabicName}</span> : null}
            </button>
          ))}
        </Column>
        <Column title="Topics">
          {(tree.find((item) => item.id === subjectId)?.topics ?? []).map((topic) => (
            <button key={topic.id} type="button" className="h-11 text-left text-sm" onClick={() => setTopicId(topic.id)}>{topic.name}</button>
          ))}
          {(tree.find((item) => item.id === subjectId)?.topics.length ?? 0) === 0 ? <p className="text-sm">No topics in this subject yet.</p> : null}
        </Column>
        <Column title="Subtopics">
          {(tree.find((item) => item.id === subjectId)?.topics.find((item) => item.id === topicId)?.subtopics ?? []).map((item) => (
            <div key={item.id} className="flex items-center justify-between gap-2 text-sm">
              <span>
                {item.name}
                {item.madrasahFit ? ` · ${item.madrasahFit}` : ""}
                {item.teacherLed ? " · Teacher-led" : ""}
                {item.tradition ? ` · ${item.tradition}` : ""}
              </span>
              {head ? <Button variant="outline" className="h-11" onClick={() => teacher.archiveSubtopic(item.id)}>Archive</Button> : null}
            </div>
          ))}
        </Column>
      </div>
      {head ? (
        <form
          className="max-w-md"
          onSubmit={(event) => {
            event.preventDefault()
            const result = teacher.saveCurriculum("topic", { subjectId, name, order: 9 })
            if (!result.ok) toast.error(result.error)
            else toast.success(result.message)
          }}
        >
          <FieldGroup>
            <Field>
              <FieldLabel htmlFor="topic-name">Add topic</FieldLabel>
              <Input id="topic-name" className="h-11" value={name} onChange={(event) => setName(event.target.value)} />
            </Field>
          </FieldGroup>
          <Button type="submit" className="mt-3 h-11">Add topic</Button>
        </form>
      ) : null}
    </div>
  )
}

function Column({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-2 border p-3">
      <h2 className="text-sm font-medium">{title}</h2>
      {children}
    </div>
  )
}
