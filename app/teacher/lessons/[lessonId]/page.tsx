"use client"

import { useParams, useRouter } from "next/navigation"
import { useState } from "react"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import { Field, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { useTeacher } from "@/lib/teacher/store"
import type { Lesson } from "@/lib/teacher/types"

export default function LessonEditorPage() {
  const params = useParams<{ lessonId: string }>()
  const router = useRouter()
  const teacher = useTeacher()
  const existing = teacher.data.lessons.find((item) => item.id === params.lessonId)
  const [draft, setDraft] = useState<Lesson>(
    existing ?? {
      id: "new",
      schoolId: teacher.staff?.schoolId ?? "",
      title: "",
      blocks: [{ type: "text", text: "" }],
      subtopicIds: [],
      tradition: "",
      review: { status: "Draft", authorId: teacher.staff?.id ?? "" },
      used: false,
      updatedAt: "",
    },
  )
  const [link, setLink] = useState("https://")
  const [error, setError] = useState<string | null>(null)
  const text = draft.blocks.find((block) => block.type === "text")

  return (
    <form
      className="flex max-w-xl flex-col gap-4"
      onSubmit={(event) => {
        event.preventDefault()
        const result = teacher.saveLesson(draft)
        if (!result.ok) {
          setError(result.error)
          return
        }
        toast.success(result.message)
        router.push("/teacher/lessons")
      }}
    >
      <h1 className="font-heading text-[1.75rem] leading-none">Lesson</h1>
      <FieldGroup>
        <Field data-invalid={error ? true : undefined}>
          <FieldLabel htmlFor="title">Title</FieldLabel>
          <Input id="title" className="h-11" value={draft.title} onChange={(event) => setDraft({ ...draft, title: event.target.value })} />
          {error ? <FieldError>{error}</FieldError> : null}
        </Field>
        <Field>
          <FieldLabel htmlFor="body">Text</FieldLabel>
          <Textarea id="body" value={text && text.type === "text" ? text.text : ""} onChange={(event) => setDraft({ ...draft, blocks: [{ type: "text", text: event.target.value }, ...draft.blocks.filter((block) => block.type !== "text")] })} />
        </Field>
        <Field>
          <FieldLabel htmlFor="link">Link</FieldLabel>
          <Input id="link" className="h-11" value={link} onChange={(event) => setLink(event.target.value)} />
          <Button type="button" variant="outline" className="h-11" onClick={() => setDraft({ ...draft, blocks: [...draft.blocks, { type: "link", href: link, label: "Outside link" }] })}>Add link</Button>
        </Field>
        <Field>
          <FieldLabel>Tags</FieldLabel>
          <div className="flex flex-wrap gap-2">
            {teacher.data.subtopics.map((item) => (
              <Button key={item.id} type="button" variant={draft.subtopicIds.includes(item.id) ? "default" : "outline"} className="h-11" onClick={() => setDraft({ ...draft, subtopicIds: draft.subtopicIds.includes(item.id) ? draft.subtopicIds.filter((id) => id !== item.id) : [...draft.subtopicIds, item.id].slice(0, 3) })}>{item.name}</Button>
            ))}
          </div>
        </Field>
      </FieldGroup>
      <div className="flex gap-2">
        <Button type="submit" className="h-11">Save</Button>
        <Button type="button" variant="outline" className="h-11" onClick={() => {
          const result = teacher.markReviewed("lesson", draft.id)
          if (!result.ok) toast.error(result.error)
          else toast.success("Marked as reviewed")
        }}>Mark as reviewed</Button>
        {teacher.staff?.role === "SchoolAdmin" ? <Button type="button" variant="outline" className="h-11" onClick={() => teacher.approveContent("lesson", draft.id)}>Approve</Button> : null}
      </div>
    </form>
  )
}
