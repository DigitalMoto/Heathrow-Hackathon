"use client"

import { useMemo, useState } from "react"
import { XIcon } from "lucide-react"

import { CurriculumCourseMeta } from "@/components/teacher/curriculum-course-meta"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Field, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import {
  Popover,
  PopoverContent,
  PopoverDescription,
  PopoverHeader,
  PopoverTitle,
  PopoverTrigger,
} from "@/components/ui/popover"
import { topicCurriculumLabel } from "@/lib/teacher/curriculum-labels"
import { subjectTree, subtopicPath } from "@/lib/teacher/read"
import { useTeacher } from "@/lib/teacher/store"

type Props = {
  value: string[]
  onChange: (subtopicIds: string[]) => void
  max?: number
  disabled?: boolean
}

export function SubtopicTagField({ value, onChange, max = 3, disabled }: Props) {
  const teacher = useTeacher()
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState("")

  const rows = useMemo(() => {
    const schoolId = teacher.staff?.schoolId ?? ""
    return subjectTree(teacher.data, schoolId).flatMap((subject) =>
      subject.topics.flatMap((topic) =>
        topic.subtopics.map((subtopic) => ({
          id: subtopic.id,
          topicId: topic.id,
          name: subtopic.name,
          path: `${subject.name} · ${topic.name}`,
        })),
      ),
    )
  }, [teacher.data, teacher.staff?.schoolId])

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return rows.slice(0, 24)
    return rows
      .filter(
        (item) =>
          item.name.toLowerCase().includes(q) || item.path.toLowerCase().includes(q),
      )
      .slice(0, 24)
  }, [query, rows])

  function add(id: string) {
    if (value.includes(id) || value.length >= max) return
    onChange([...value, id])
    setOpen(false)
    setQuery("")
  }

  function remove(id: string) {
    onChange(value.filter((item) => item !== id))
  }

  return (
    <Field>
      <FieldLabel>Syllabus tags</FieldLabel>
      <p className="mb-2 text-xs text-muted-foreground">
        Link this to {max === 1 ? "one subtopic" : `one to ${max} subtopics`} on the curriculum tree.
      </p>
      <div className="flex flex-wrap items-center gap-2">
        {value.length === 0 ? (
          <span className="text-sm text-muted-foreground">No subtopic linked yet.</span>
        ) : (
          value.map((id) => {
            const path = subtopicPath(teacher.data, id)
            const name = path.subtopic?.name ?? id
            const crumb = [path.subject?.name, path.topic?.name].filter(Boolean).join(" · ")
            const audience = path.topic ? topicCurriculumLabel(teacher.data, path.topic.id) : null
            return (
              <Badge
                key={id}
                variant="secondary"
                className="flex max-w-full items-start gap-1 py-1.5 pr-1 pl-2 text-left"
              >
                <span className="flex min-w-0 flex-col gap-0.5">
                  <span className="text-sm leading-snug">{name}</span>
                  {crumb ? <span className="text-xs font-normal text-muted-foreground">{crumb}</span> : null}
                  <CurriculumCourseMeta label={audience} className="mt-0.5" />
                </span>
                {disabled ? null : (
                  <button
                    type="button"
                    className="rounded-sm p-0.5 hover:bg-muted"
                    aria-label={`Remove ${name}`}
                    onClick={() => remove(id)}
                  >
                    <XIcon className="size-3.5" />
                  </button>
                )}
              </Badge>
            )
          })
        )}
        {disabled || value.length >= max ? null : (
          <Popover open={open} onOpenChange={setOpen}>
            <PopoverTrigger
              render={<Button type="button" variant="outline" className="h-9" />}
            >
              Add tag
            </PopoverTrigger>
            <PopoverContent className="w-80 p-3" side="bottom" align="start">
              <PopoverHeader>
                <PopoverTitle>Pick a subtopic</PopoverTitle>
                <PopoverDescription>Search by name or subject.</PopoverDescription>
              </PopoverHeader>
              <Input
                className="h-9"
                placeholder="Search…"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                autoFocus
              />
              <ul className="max-h-56 overflow-y-auto">
                {filtered.length === 0 ? (
                  <li className="py-2 text-sm text-muted-foreground">No match.</li>
                ) : (
                  filtered.map((item) => {
                    const picked = value.includes(item.id)
                    return (
                      <li key={item.id}>
                        <button
                          type="button"
                          disabled={picked || value.length >= max}
                          className="flex w-full flex-col gap-0.5 rounded-md px-2 py-2 text-left text-sm hover:bg-muted disabled:opacity-50"
                          onClick={() => add(item.id)}
                        >
                          <span className="font-medium">{item.name}</span>
                          <span className="text-xs text-muted-foreground">{item.path}</span>
                          <CurriculumCourseMeta
                            label={topicCurriculumLabel(teacher.data, item.topicId)}
                            className="mt-0.5"
                          />
                        </button>
                      </li>
                    )
                  })
                )}
              </ul>
            </PopoverContent>
          </Popover>
        )}
      </div>
    </Field>
  )
}