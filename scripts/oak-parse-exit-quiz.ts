import { execSync } from "node:child_process"
import fs from "node:fs"
import os from "node:os"
import path from "node:path"

import { oakCurriculumMeta } from "../lib/seed/oak-curriculum"
import type { OakSubtopicMeta } from "../lib/seed/oak-curriculum"
import type { Question, QuestionType, Tradition } from "../lib/teacher/types"

const SCHOOL_ID = "school-demo"
const LICENSE = "OGL-3.0"
const OAK_FOOTER = /© Oak National Academy|Licensed on the Open Government Licence|See Oak terms|\f|\u000c/gi

type Manifest = {
  entries: { unitSlug: string; zipPath: string; lessons: { slug: string }[] }[]
}

type ParsedItem = {
  subtopicId: string
  lessonSlug: string
  index: number
  type: QuestionType
  text: string
  options?: string[]
  gapText?: string
  gapWords?: string[]
  orderItems?: string[]
  answerHint?: string
}

function loadManifest(): Manifest {
  return JSON.parse(
    fs.readFileSync(
      path.join(process.cwd(), "research/oak-re/manifest.json"),
      "utf8",
    ),
  ) as Manifest
}

function cleanText(raw: string): string {
  return raw
    .replace(OAK_FOOTER, "")
    .replace(/^Name:\s*/m, "")
    .replace(/^\s*Exit quiz\s*$/gm, "")
    .replace(/\s+/g, " ")
    .trim()
}

function stripTickHints(line: string): string {
  return line
    .replace(/\s*\(Tick\s+\d+\s+correct answers?\)\s*/gi, "")
    .replace(/\s*Tick\s+\d+\s+correct answer\s*/gi, "")
    .trim()
}

type QuizSource = "exit" | "starter" | "exit-then-starter"

function extractQuizText(
  zipPath: string,
  lessonSlug: string,
  source: QuizSource = "exit-then-starter",
): string {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "oak-parse-"))
  try {
    execSync(`unzip -q ${JSON.stringify(zipPath)} -d ${JSON.stringify(tmp)}`, {
      stdio: "pipe",
    })
    const base = path.join(tmp, lessonSlug)
    const read = (name: string) => {
      const pick = path.join(base, name)
      if (!fs.existsSync(pick)) return ""
      return execSync(`pdftotext ${JSON.stringify(pick)} -`, { encoding: "utf8" })
    }
    const exit =
      read("exit-quiz-answers.pdf") || read("exit-quiz-questions.pdf")
    const starter =
      read("starter-quiz-answers.pdf") || read("starter-quiz-questions.pdf")
    if (source === "starter") return starter
    if (source === "exit") return exit
    return exit.trim() ? exit : starter
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true })
  }
}

function skipSubtopicImport(subtopicId: string, meta: OakSubtopicMeta): boolean {
  if (meta.includedForMadrasah === "exclude") return true
  const slug = meta.oakLessonSlug.toLowerCase()
  if (slug.includes("five-roots-of-shia") || slug.includes("karbala-a-shia")) {
    return true
  }
  if (
    slug.includes("shia-islam") ||
    slug.includes("shia-shrines") ||
    slug.includes("shia-distinctions") ||
    slug.includes("duties-of-shia") ||
    slug.includes("imamate-in-shia")
  ) {
    return true
  }
  if (subtopicId.includes("five-roots-of-shia") || subtopicId.includes("10-the-imamah")) {
    return true
  }
  return false
}

const SHIA_CONTENT =
  /shi['\u2019\u2018]?a|shia\b|imamate|usul ad-din|five roots of|successorship of ali|divinely chosen leader|first five imams|karbala/i

function isShiaQuestion(item: ParsedItem): boolean {
  const blob = `${item.text} ${item.options?.join(" ") ?? ""} ${item.answerHint ?? ""}`
  return SHIA_CONTENT.test(blob)
}

function parseExitQuiz(raw: string, lessonTitle: string): ParsedItem[] {
  const lines = raw
    .split("\n")
    .map((line) => line.trim())
    .filter((line) => line.length > 0 && !line.match(/^(\d+)$/))
    .filter((line) => !line.startsWith("© Oak"))
    .filter((line) => !line.includes("Open Government Licence"))

  const items: ParsedItem[] = []
  let i = 0
  while (i < lines.length) {
    const head = lines[i]
    const qMatch = head.match(/^(\d+)\s+(.*)$/)
    if (!qMatch) {
      i += 1
      continue
    }
    const index = parseInt(qMatch[1], 10)
    let stem = qMatch[2]
    i += 1

    while (
      i < lines.length &&
      !lines[i].match(/^\d+\s+/) &&
      /\(Tick\s*$/i.test(stem) &&
      !/\(Tick\s+\d+/i.test(stem)
    ) {
      stem = `${stem} ${lines[i]}`.trim()
      i += 1
    }

    const optionLines: string[] = []
    while (i < lines.length && !lines[i].match(/^\d+\s+/)) {
      const line = lines[i]
      if (line === lessonTitle || line === "Exit quiz") {
        i += 1
        continue
      }
      if (line.match(/^Starter quiz|^Exit quiz$/)) break
      if (line.match(/^correct answer\)?$/i)) {
        i += 1
        continue
      }
      optionLines.push(line)
      i += 1
    }

    const lowerStem = stem.toLowerCase()
    const fullStem = [stem, ...optionLines.filter((l) => !l.match(/^[a-d]$/i) && l.length < 80 && !l.includes("Tick"))]
      .join(" ")
      .trim()

    if (lowerStem.includes("fill in the blank") || lowerStem.includes("fill in the")) {
      const joined = optionLines.join(" ")
      const filled = joined.match(/both\s+(\w+)\s+and\s+(\w+)/i)
      if (filled) {
        items.push({
          subtopicId: "",
          lessonSlug: "",
          index,
          type: "Fill the gap",
          text: stripTickHints(stem),
          gapText: "Muslims believe that Allah is both ____ and ____.",
          gapWords: [filled[1].toLowerCase(), filled[2].toLowerCase()],
          answerHint: joined,
        })
        continue
      }
      const word = optionLines.find((l) => l.length > 2 && !l.includes("?"))
      items.push({
        subtopicId: "",
        lessonSlug: "",
        index,
        type: "Fill the gap",
        text: stripTickHints(stem),
        gapText: stripTickHints(stem).replace(/fill in the blank/i, "____"),
        gapWords: word ? [word.replace(/\s*\.\s*$/, "")] : undefined,
        answerHint: optionLines.join(" "),
      })
      continue
    }

    if (lowerStem.includes("order the") || lowerStem.includes("chronologically") || lowerStem.includes("correct order")) {
      const orderItems = optionLines.filter((l) => l.length > 8)
      if (orderItems.length >= 2) {
        items.push({
          subtopicId: "",
          lessonSlug: "",
          index,
          type: "Ordering",
          text: stripTickHints(stem),
          orderItems,
          answerHint: "Teacher to confirm order from Oak mark scheme.",
        })
      }
      continue
    }

    if (lowerStem.includes("match the")) {
      continue
    }

    const tickMulti = /tick\s+2/i.test(stem) || /tick\s+2/i.test(fullStem)
    if (tickMulti) continue

    const mcOptions = optionLines
      .map(stripTickHints)
      .filter((l) => l.length > 1 && !l.match(/^[a-d]$/i))
      .filter((l) => !/^correct answer/i.test(l))
      .slice(0, 6)

    if (mcOptions.length < 2) {
      if (stem.endsWith("...") || stem.endsWith("…")) {
        const next = optionLines[0]
        if (next) {
          items.push({
            subtopicId: "",
            lessonSlug: "",
            index,
            type: "Short answer",
            text: stripTickHints(stem),
            answerHint: next,
          })
        }
      }
      continue
    }

    let stemClean = stripTickHints(stem)
    stemClean = stemClean.replace(/\s*\(Tick\s*\d*[^)]*$/i, "").trim()
    if (!stemClean.endsWith("?") && !stemClean.endsWith(".")) {
      stemClean = `${stemClean}?`
    }
    items.push({
      subtopicId: "",
      lessonSlug: "",
      index,
      type: "Multiple choice",
      text: stemClean,
      options: mcOptions,
    })
  }

  return items
}

const ANSWER_KEY: Record<string, Record<number, number>> = {
  "sub-oak-prophet-muhammad-how-does-he-inspire-muslims-today-1-the-childhood-of-prophet-muhammad":
    { 1: 2, 2: 2, 3: 0, 4: 2 },
  "sub-oak-prophet-muhammad-how-does-he-inspire-muslims-today-2-the-early-life-of-prophet-muhammad":
    { 2: 1, 3: 1, 5: 0 },
  "sub-oak-early-islamic-civilisation-how-did-baghdad-become-the-city-of-peace-1-muhammad-the-quran-and-the-rise-of-islam":
    { 1: 1, 5: 0, 6: 0 },
  "sub-oak-early-islamic-civilisation-how-did-baghdad-become-the-city-of-peace-2-the-early-success-of-islam":
    { 2: 0, 5: 3 },
  "sub-oak-muslim-beliefs-2-allahs-nature": { 1: 1, 2: 0, 3: 3, 5: 1, 6: 0 },
  "sub-oak-muslim-beliefs-3-prophethood": { 3: 0, 4: 2, 5: 1, 6: 0 },
  "sub-oak-muslims-how-does-prayer-and-fasting-help-muslims-find-harmony-1-allah-and-harmony":
    { 2: 1, 3: 2, 4: 2, 5: 1 },
  "sub-oak-muslims-how-does-prayer-and-fasting-help-muslims-find-harmony-2-the-shahadah-harmony-through-faith":
    { 1: 2, 2: 1, 3: 0, 4: 1, 5: 2 },
  "sub-oak-living-the-muslim-life-1-shahadah-as-one-of-the-five-pillars":
    { 2: 2, 3: 1, 4: 2, 5: 2, 6: 1 },
  "sub-oak-living-the-muslim-life-2-salah-as-one-of-the-five-pillars":
    { 1: 3, 3: 0, 5: 1 },
  "sub-oak-muslim-beliefs-1-the-six-beliefs-of-sunni-islam": { 1: 2, 2: 2, 3: 1 },
}

function reviewDraft(): Question["review"] {
  return {
    status: "Draft",
    authorId: "staff-kamal",
    demo: false,
  }
}

function reviewApproved(): Question["review"] {
  return {
    status: "Approved",
    authorId: "staff-kamal",
    reviewedBy: "staff-huda",
    reviewedAt: "2026-11-29",
    approvedBy: "staff-huda",
    approvedAt: "2026-11-29",
    demo: true,
  }
}

function toQuestion(
  subtopicId: string,
  item: ParsedItem,
  tradition: Tradition = "",
  quizKind: "exit" | "starter" = "exit",
): Question | null {
  const slug = subtopicId.replace(/^sub-oak-/, "").slice(0, 40)
  const typeSlug =
    item.type === "Multiple choice"
      ? "mc"
      : item.type === "Fill the gap"
        ? "gap"
        : item.type === "Ordering"
          ? "ord"
          : "short"
  const id = `q-oak-${quizKind}-${slug}-${item.index}-${typeSlug}`
  const base = {
    id,
    schoolId: SCHOOL_ID,
    text: item.text,
    subtopicIds: [subtopicId],
    difficulty: "Easy" as const,
    marks: 1,
    tradition,
    used: false,
    updatedAt: "2026-11-29",
  }

  if (item.type === "Multiple choice" && item.options && item.options.length >= 2) {
    const key = ANSWER_KEY[subtopicId]?.[item.index]
    const review = key !== undefined ? reviewApproved() : reviewDraft()
    return {
      ...base,
      type: "Multiple choice",
      options: item.options,
      correctOption: key ?? 0,
      review,
    }
  }

  if (item.type === "Fill the gap" && item.gapText && item.gapWords?.length) {
    return {
      ...base,
      type: "Fill the gap",
      gapText: item.gapText,
      gapWords: item.gapWords,
      distractors: ["multiple gods", "angels", "idols"],
      review: reviewDraft(),
    }
  }

  if (item.type === "Ordering" && item.orderItems) {
    return {
      ...base,
      type: "Ordering",
      marks: 2,
      orderItems: item.orderItems,
      review: reviewDraft(),
    }
  }

  if (item.type === "Short answer" && item.answerHint) {
    return {
      ...base,
      type: "Short answer",
      marks: 2,
      modelAnswer: item.answerHint,
      review: reviewDraft(),
    }
  }

  return null
}

function lessonTitleFromSlug(slug: string): string {
  const rest = slug.replace(/^\d+-/, "")
  return rest
    .split("-")
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(" ")
}

const SIX_BELIEFS_SUBTOPIC =
  "sub-oak-muslim-beliefs-1-the-six-beliefs-of-sunni-islam"

function curatedSixBeliefsSunniExit(): Question[] {
  const review = reviewApproved()
  const base = {
    schoolId: SCHOOL_ID,
    subtopicIds: [SIX_BELIEFS_SUBTOPIC],
    difficulty: "Easy" as const,
    marks: 1,
    tradition: "" as Tradition,
    review,
    used: true,
    updatedAt: "2026-11-29",
  }
  return [
    {
      ...base,
      id: "q-oak-exit-muslim-beliefs-sunni-articles-1",
      type: "Multiple choice",
      text: "Which of these is one of the six articles of faith in Sunni Islam?",
      options: [
        "Belief in angels",
        "Belief in reincarnation",
        "Belief in many gods",
        "Belief in idols",
      ],
      correctOption: 0,
    },
    {
      ...base,
      id: "q-oak-exit-muslim-beliefs-sunni-articles-2",
      type: "Multiple choice",
      text: "Sunni Muslims believe in holy books revealed by Allah. Which is an example?",
      options: ["The Qur'an", "The Vedas", "The Tripitaka", "The Guru Granth Sahib"],
      correctOption: 0,
    },
    {
      ...base,
      id: "q-oak-exit-muslim-beliefs-sunni-articles-3",
      type: "Multiple choice",
      text: "What is the Shahadah?",
      options: [
        "The declaration of faith in Islam",
        "A type of prayer mat",
        "A month of fasting",
        "A special festival meal",
      ],
      correctOption: 0,
    },
    {
      ...base,
      id: "q-oak-exit-muslim-beliefs-sunni-articles-4",
      type: "Multiple choice",
      text: "Belief that Allah knows and has power over all that happens is often called …",
      options: ["Qadar (divine decree)", "Zakat", "Hajj", "Wudu"],
      correctOption: 0,
    },
  ]
}

function main() {
  const manifest = loadManifest()
  const subtopicIds = Object.keys(oakCurriculumMeta.subtopics).sort()

  const questions: Question[] = []
  const parseLog: { subtopicId: string; parsed: number; skipped: string[] }[] = []

  for (const subtopicId of subtopicIds) {
    const meta = oakCurriculumMeta.subtopics[subtopicId]
    if (!meta) continue
    if (skipSubtopicImport(subtopicId, meta)) {
      parseLog.push({ subtopicId, parsed: 0, skipped: ["shia-lesson-skip"] })
      continue
    }
    const unit = manifest.entries.find((e) => e.unitSlug === meta.oakUnitSlug)
    if (!unit) {
      parseLog.push({ subtopicId, parsed: 0, skipped: ["no unit in manifest"] })
      continue
    }
    if (!fs.existsSync(unit.zipPath)) {
      parseLog.push({ subtopicId, parsed: 0, skipped: ["zip missing"] })
      continue
    }

    const quizSource: QuizSource =
      subtopicId === SIX_BELIEFS_SUBTOPIC ? "starter" : "exit-then-starter"
    const quizKind: "exit" | "starter" =
      subtopicId === SIX_BELIEFS_SUBTOPIC ? "starter" : "exit"

    const raw = extractQuizText(unit.zipPath, meta.oakLessonSlug, quizSource)
    if (!raw.trim()) {
      parseLog.push({ subtopicId, parsed: 0, skipped: ["no pdf"] })
      continue
    }

    const parsed = parseExitQuiz(raw, lessonTitleFromSlug(meta.oakLessonSlug))
    const skipped: string[] = []
    let kept = 0
    for (const item of parsed) {
      if (isShiaQuestion(item)) {
        skipped.push(`q${item.index}:shia`)
        continue
      }
      const q = toQuestion(subtopicId, item, "", quizKind)
      if (q) {
        questions.push(q)
        kept += 1
      } else skipped.push(`q${item.index}:${item.type}`)
    }
    parseLog.push({ subtopicId, parsed: kept, skipped })
  }

  questions.push(...curatedSixBeliefsSunniExit())

  const unique = new Map<string, Question>()
  for (const q of questions) {
    if (!unique.has(q.id)) unique.set(q.id, q)
  }
  questions.length = 0
  questions.push(...unique.values())

  const bySubtopic = new Map<string, string[]>()
  for (const q of questions) {
    const sid = q.subtopicIds[0]
    const list = bySubtopic.get(sid) ?? []
    list.push(q.id)
    bySubtopic.set(sid, list)
  }

  const assessments = [...bySubtopic.entries()].map(([subtopicId, questionIds]) => {
    const approved = questionIds.filter((id) => {
      const q = questions.find((item) => item.id === id)
      return q?.review.status === "Approved"
    })
    const useIds = approved.length >= 3 ? approved.slice(0, 6) : questionIds.slice(0, 6)
    const slug = subtopicId.replace(/^sub-oak-/, "").slice(0, 40)
    return {
      id: `assess-oak-exit-${slug}`,
      schoolId: SCHOOL_ID,
      title: `Oak exit quiz (${slug.replace(/-/g, " ")})`,
      kind: "Homework" as const,
      instructions:
        "Answer from your class notes. Questions adapted from Oak National Academy (OGL v3.0).",
      questionIds: useIds,
      marks: Object.fromEntries(useIds.map((id) => [id, 1])),
      showAnswers: "After hand-in" as const,
      shuffle: true,
      paper: false,
      used: true,
    }
  })

  const outDir = path.join(process.cwd(), "seed/content")
  fs.writeFileSync(
    path.join(outDir, "oak-questions-import.json"),
    JSON.stringify(
      {
        license: LICENSE,
        source: "Oak National Academy",
        generatedAt: new Date().toISOString(),
        questions,
        parseLog,
      },
      null,
      2,
    ),
  )
  fs.writeFileSync(
    path.join(outDir, "oak-assessments-import.json"),
    JSON.stringify(
      {
        license: LICENSE,
        source: "Oak National Academy",
        assessments,
      },
      null,
      2,
    ),
  )
  fs.writeFileSync(
    path.join(process.cwd(), "research/oak-re/quiz-import-notes.md"),
    [
      "# Oak quiz import",
      "",
      `${questions.length} questions from exit/starter quizzes across all Oak subtopics (Shia-only lessons skipped; Shia stems filtered).`,
      "",
      "Items with answer keys in `scripts/oak-parse-exit-quiz.ts` are **Approved** (demo).",
      "Ordering, matching, multi-select, and gaps are **Draft** for teacher review.",
      "",
      "Muslim beliefs lesson 1 uses the **starter** quiz (Sunni) plus curated Sunni exit items; the Oak exit PDF for that lesson is Shi'a-only and is ignored.",
      "",
      "| Subtopic | Parsed |",
      "| --- | --- |",
      ...parseLog.map(
        (row) =>
          `| \`${row.subtopicId}\` | ${row.parsed} (${row.skipped.join(", ") || "ok"}) |`,
      ),
    ].join("\n"),
  )

  console.log(
    `Wrote ${questions.length} questions and ${assessments.length} assessments`,
  )
}

main()