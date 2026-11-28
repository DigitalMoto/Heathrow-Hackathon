import { execSync } from "node:child_process"
import fs from "node:fs"
import os from "node:os"
import path from "node:path"
import {
  ALL_OAK_ZIPS,
  OAK_BASE,
  OAK_CURRICULUM_META_ZIPS,
  OAK_UNIT_ZIPS,
  unitSlugFromZip,
  unitTitleFromSlug,
} from "./oak-zip-list"

type LessonFolder = {
  slug: string
  order: number
  assetTypes: string[]
  hasStarterQuiz: boolean
  hasExitQuiz: boolean
}

type ManifestEntry = {
  zipPath: string
  zipFile: string
  kind: "unit" | "curriculum-meta"
  unitTitle: string
  unitSlug: string
  lessonCount: number
  lessonSlugs: string[]
  lessons: LessonFolder[]
  estimatedQuizItems: number
  license: "OGL-3.0"
  source: "Oak National Academy"
  metaAssets?: string[]
}

const LESSON_DIR = /^\d+-/

function extOf(name: string): string {
  const i = name.lastIndexOf(".")
  return i >= 0 ? name.slice(i + 1).toLowerCase() : ""
}

function inventoryUnitZip(zipPath: string, zipFile: string): ManifestEntry {
  const unitSlug = unitSlugFromZip(zipFile)
  const unitTitle = humanUnitTitle(zipFile, unitSlug)
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "oak-inv-"))
  try {
    execSync(`unzip -q ${JSON.stringify(zipPath)} -d ${JSON.stringify(tmp)}`, {
      stdio: "pipe",
    })
    const top = fs.readdirSync(tmp, { withFileTypes: true })
    let lessonDirs = top
      .filter((d) => d.isDirectory() && LESSON_DIR.test(d.name))
      .map((d) => d.name)
      .sort((a, b) => lessonOrder(a) - lessonOrder(b))

    if (lessonDirs.length === 0) {
      const flat = top.filter((d) => d.isFile()).map((d) => d.name)
      const looksLikeLesson = flat.some(
        (f) =>
          f.includes("slide-deck") ||
          f.includes("slidedeck") ||
          f.includes("exit-quiz-questions"),
      )
      if (looksLikeLesson) {
        lessonDirs = [`1-${unitSlug}`]
        const singleDir = path.join(tmp, lessonDirs[0])
        fs.mkdirSync(singleDir)
        for (const name of flat) {
          fs.renameSync(path.join(tmp, name), path.join(singleDir, name))
        }
      }
    }

    const lessons: LessonFolder[] = lessonDirs.map((slug) => {
      const dir = path.join(tmp, slug)
      const files = fs.readdirSync(dir)
      const types = [...new Set(files.map((f) => extOf(f)).filter(Boolean))].sort()
      return {
        slug,
        order: lessonOrder(slug),
        assetTypes: types,
        hasStarterQuiz: files.some((f) => f.includes("starter-quiz-questions")),
        hasExitQuiz: files.some((f) => f.includes("exit-quiz-questions")),
      }
    })

    const quizFiles = lessonDirs.flatMap((slug) => {
      const dir = path.join(tmp, slug)
      return fs
        .readdirSync(dir)
        .filter(
          (f) =>
            f.includes("starter-quiz-questions") ||
            f.includes("exit-quiz-questions"),
        )
    })

    return {
      zipPath,
      zipFile,
      kind: "unit",
      unitTitle,
      unitSlug,
      lessonCount: lessonDirs.length,
      lessonSlugs: lessonDirs,
      lessons,
      estimatedQuizItems: quizFiles.length * 6,
      license: "OGL-3.0",
      source: "Oak National Academy",
    }
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true })
  }
}

function inventoryMetaZip(zipPath: string, zipFile: string): ManifestEntry {
  const unitSlug = zipFile.replace(/\.zip$/i, "").toLowerCase()
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "oak-meta-"))
  let metaAssets: string[] = []
  try {
    execSync(`unzip -q ${JSON.stringify(zipPath)} -d ${JSON.stringify(tmp)}`, {
      stdio: "pipe",
    })
    metaAssets = walkFiles(tmp)
      .filter((f) => /\.(pdf|docx)$/i.test(f))
      .map((f) => path.relative(tmp, f))
      .sort()
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true })
  }
  return {
    zipPath,
    zipFile,
    kind: "curriculum-meta",
    unitTitle: zipFile.replace(/\.zip$/i, "").replace(/-/g, " "),
    unitSlug,
    lessonCount: 0,
    lessonSlugs: [],
    lessons: [],
    estimatedQuizItems: 0,
    license: "OGL-3.0",
    source: "Oak National Academy",
    metaAssets,
  }
}

function walkFiles(root: string): string[] {
  const out: string[] = []
  for (const ent of fs.readdirSync(root, { withFileTypes: true })) {
    const p = path.join(root, ent.name)
    if (ent.isDirectory()) out.push(...walkFiles(p))
    else out.push(p)
  }
  return out
}

function lessonOrder(slug: string): number {
  const m = slug.match(/^(\d+)-/)
  return m ? parseInt(m[1], 10) : 0
}

function humanUnitTitle(zipFile: string, slug: string): string {
  const special: Record<string, string> = {
    "islam-practices--5086": "Islam: practices",
    "crime-and-punishment-5055": "Crime and punishment",
    "peace-and-conflict-5054": "Peace and conflict",
    "issues-of-good-and-evil-5066": "Issues of good and evil",
    "living-the-muslim-life-5053": "Living the Muslim life",
    "muslim-beliefs-5052": "Muslim beliefs",
    "islam-beliefs-5079": "Islam: beliefs",
    "islam-beliefs-and-teachings-5084": "Islam: beliefs and teachings",
    "islam-practices-5081": "Islam: practices",
    "the-six-articles-of-faith-ead270a3": "The six articles of faith",
    "early-islamic-civilisation-essay-writing-769":
      "Early Islamic civilisation: essay writing",
    "prophet-muhammad-how-does-he-inspire-muslims-today-4290":
      "Prophet Muhammad: how does he inspire Muslims today?",
    "pilgrimage-why-might-some-people-visit-jerusalem-karbala-or-makkah-4306":
      "Pilgrimage: Jerusalem, Karbala, and Makkah",
    "the-nature-and-importance-of-islamic-medicine-and-surgery-e84b4670":
      "The nature and importance of Islamic medicine and surgery",
  }
  const base = zipFile.replace(/\.zip$/i, "")
  if (special[base]) return special[base]
  const fromSlug = unitTitleFromSlug(slug)
  return fromSlug.charAt(0).toUpperCase() + fromSlug.slice(1)
}

function main() {
  const entries: ManifestEntry[] = []
  for (const zipFile of ALL_OAK_ZIPS) {
    const zipPath = path.join(OAK_BASE, zipFile)
    if (!fs.existsSync(zipPath)) {
      throw new Error(`Missing zip: ${zipPath}`)
    }
    const isMeta = (OAK_CURRICULUM_META_ZIPS as readonly string[]).includes(
      zipFile,
    )
    entries.push(
      isMeta
        ? inventoryMetaZip(zipPath, zipFile)
        : inventoryUnitZip(zipPath, zipFile),
    )
  }

  const outDir = path.join(process.cwd(), "research/oak-re")
  fs.mkdirSync(outDir, { recursive: true })
  const manifest = {
    generatedAt: new Date().toISOString(),
    baseDirectory: OAK_BASE,
    zipCount: entries.length,
    unitZipCount: OAK_UNIT_ZIPS.length,
    entries,
  }
  fs.writeFileSync(
    path.join(outDir, "manifest.json"),
    JSON.stringify(manifest, null, 2),
  )
  console.log(`Wrote ${entries.length} entries to research/oak-re/manifest.json`)
}

main()