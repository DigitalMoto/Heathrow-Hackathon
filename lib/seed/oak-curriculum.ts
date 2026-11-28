import type { Subtopic, Subject, Topic } from "@/lib/teacher/types"
import tree from "../../seed/content/oak-curriculum-tree.json"
import meta from "../../seed/content/oak-curriculum-meta.json"

export type OakCurriculumTree = {
  subjects: Subject[]
  topics: Topic[]
  subtopics: Subtopic[]
}

export type OakSubtopicMeta = {
  oakUnitSlug: string
  oakLessonSlug: string
  zipLessonFolder: string
  bandHint: ("A" | "B" | "C" | "D")[]
  includedForMadrasah: "yes" | "optional" | "exclude"
  madrasahReason: string
  traditionHeadReview: boolean
}

export type OakCurriculumMeta = {
  schoolId: string
  source: string
  license: string
  subtopics: Record<string, OakSubtopicMeta>
}

export const oakCurriculumTree = tree as OakCurriculumTree
export const oakCurriculumMeta = meta as OakCurriculumMeta