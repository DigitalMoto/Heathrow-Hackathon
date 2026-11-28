import { execSync } from "node:child_process"
import fs from "node:fs"
import path from "node:path"
import classSchemeDemo from "../seed/content/class-scheme-demo.json"
import { oakCurriculumMeta, oakCurriculumTree } from "../lib/seed/oak-curriculum"

type DraftQuestion = {
  subtopicId: string
  sourcePdf: string
  rawText: string
  parseNote: string
}

function manifestEntryForSubtopic(subtopicId: string) {
  const meta = oakCurriculumMeta.subtopics[subtopicId]
  if (!meta) return null
  const manifest = JSON.parse(
    fs.readFileSync(
      path.join(process.cwd(), "research/oak-re/manifest.json"),
      "utf8",
    ),
  ) as {
    entries: {
      unitSlug: string
      zipPath: string
      lessons: { slug: string }[]
    }[]
  }
  const unit = manifest.entries.find(
    (entry) => entry.unitSlug === meta.oakUnitSlug,
  )
  if (!unit) return null
  return { unit, lessonSlug: meta.oakLessonSlug }
}

function main() {
  const openIds = classSchemeDemo.scheme
    .filter((row) => row.open)
    .map((row) => row.subtopicId)
  const drafts: DraftQuestion[] = []

  for (const subtopicId of openIds) {
    const hit = manifestEntryForSubtopic(subtopicId)
    const subtopic = oakCurriculumTree.subtopics.find(
      (item) => item.id === subtopicId,
    )
    if (!hit || !subtopic) continue

    const tmp = fs.mkdtempSync(path.join("/tmp", "oak-quiz-"))
    try {
      execSync(`unzip -q ${JSON.stringify(hit.unit.zipPath)} -d ${JSON.stringify(tmp)}`, {
        stdio: "pipe",
      })
      const lessonDir = path.join(tmp, hit.lessonSlug)
      const quizPath = path.join(lessonDir, "exit-quiz-questions.pdf")
      if (!fs.existsSync(quizPath)) continue
      const rawText = execSync(`pdftotext ${JSON.stringify(quizPath)} -`, {
        encoding: "utf8",
      })
      drafts.push({
        subtopicId,
        sourcePdf: quizPath,
        rawText,
        parseNote:
          "Unparsed Phase 2 input — teacher must review before import as Question rows.",
      })
    } finally {
      fs.rmSync(tmp, { recursive: true, force: true })
    }
  }

  const outPath = path.join(process.cwd(), "seed/content/oak-questions-draft.json")
  fs.writeFileSync(
    outPath,
    JSON.stringify(
      {
        license: "OGL-3.0",
        source: "Oak National Academy",
        status: "Draft",
        items: drafts,
      },
      null,
      2,
    ),
  )
  console.log(`Wrote ${drafts.length} draft extracts to seed/content/oak-questions-draft.json`)
}

main()