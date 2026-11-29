"use client"

import { CurriculumCustomise } from "@/components/teacher/curriculum-customise"
import { CurriculumExpand } from "@/components/teacher/curriculum-expand"
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import type { Subject, Subtopic, Topic } from "@/lib/teacher/types"

type Props = {
  open: boolean
  onOpenChange: (open: boolean) => void
  subject: Subject | undefined
  topic: Topic | undefined
  subtopic: Subtopic | undefined
  topicCount: number
}

export function CurriculumSubtopicPanel({
  open,
  onOpenChange,
  subject,
  topic,
  subtopic,
  topicCount,
}: Props) {
  if (!subtopic) return null

  const tagCount =
    (subtopic.lessonPreferences?.length ?? 0) + (subtopic.lessonAdaptations?.length ?? 0)

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="right" className="w-full gap-0 p-0 sm:max-w-xl">
        <SheetHeader className="border-b border-border px-5 py-4 text-left">
          <p className="text-xs text-muted-foreground">
            {subject?.name ?? "Subject"} · {topic?.name ?? "Topic"}
          </p>
          <SheetTitle className="text-base leading-snug">{subtopic.name}</SheetTitle>
          <SheetDescription>
            Bespoke notes, lesson formats and AI drafts for this syllabus point.
            {tagCount > 0 ? ` ${tagCount} customisation tag${tagCount === 1 ? "" : "s"} saved.` : ""}
          </SheetDescription>
        </SheetHeader>
        <Tabs defaultValue="customise" className="flex min-h-0 flex-1 flex-col px-5 pt-3">
          <TabsList className="w-full">
            <TabsTrigger value="customise">Customise</TabsTrigger>
            <TabsTrigger value="generate">Generate draft</TabsTrigger>
          </TabsList>
          <TabsContent value="customise" className="max-h-[calc(100vh-12rem)] overflow-y-auto pb-6">
            <CurriculumCustomise
              embedded
              subject={subject}
              topic={topic}
              subtopic={subtopic}
              topicCount={topicCount}
            />
          </TabsContent>
          <TabsContent value="generate" className="max-h-[calc(100vh-12rem)] overflow-y-auto pb-6">
            <p className="mb-4 text-sm text-muted-foreground">
              Draft lessons and questions follow the tags on the Customise tab. Review in Content before
              students see anything.
            </p>
            <CurriculumExpand embedded subtopic={subtopic} />
          </TabsContent>
        </Tabs>
      </SheetContent>
    </Sheet>
  )
}