import fs from "node:fs"
import path from "node:path"
import type { Data, Subtopic, Subject, Topic } from "../lib/teacher/types"

function assertSubjects(items: Subject[]) {
  for (const s of items) {
    if (!s.id || !s.schoolId || !s.name) throw new Error(`Bad subject ${s.id}`)
    if (s.kind !== "Understand") throw new Error(`Subject ${s.id} must be Understand`)
  }
}

function assertTopics(items: Topic[], subjectIds: Set<string>) {
  for (const t of items) {
    if (!subjectIds.has(t.subjectId)) {
      throw new Error(`Topic ${t.id} unknown subject ${t.subjectId}`)
    }
  }
}

function assertSubtopics(
  items: Subtopic[],
  topicIds: Set<string>,
  ids: Set<string>,
) {
  for (const s of items) {
    if (!topicIds.has(s.topicId)) {
      throw new Error(`Subtopic ${s.id} unknown topic ${s.topicId}`)
    }
    if (s.importance < 1 || s.importance > 3) {
      throw new Error(`Subtopic ${s.id} importance out of range`)
    }
    for (const p of s.prerequisiteIds) {
      if (!ids.has(p)) throw new Error(`Subtopic ${s.id} missing prereq ${p}`)
    }
  }
}

function main() {
  const treePath = path.join(
    process.cwd(),
    "seed/content/oak-curriculum-tree.json",
  )
  const tree = JSON.parse(fs.readFileSync(treePath, "utf8")) as Pick<
    Data,
    "subjects" | "topics" | "subtopics"
  >

  const subjectIds = new Set(tree.subjects.map((s) => s.id))
  const topicIds = new Set(tree.topics.map((t) => t.id))
  const subtopicIds = new Set(tree.subtopics.map((s) => s.id))

  assertSubjects(tree.subjects)
  assertTopics(tree.topics, subjectIds)
  assertSubtopics(tree.subtopics, topicIds, subtopicIds)

  const metaPath = path.join(
    process.cwd(),
    "seed/content/oak-curriculum-meta.json",
  )
  const meta = JSON.parse(fs.readFileSync(metaPath, "utf8")) as {
    subtopics: Record<string, unknown>
  }
  for (const id of subtopicIds) {
    if (!meta.subtopics[id]) {
      throw new Error(`Meta missing row for ${id}`)
    }
  }

  console.log("Oak curriculum tree validates against lib/teacher/types shapes.")
}

main()