export const OAK_BASE =
  "/Users/zain-m1max/Library/CloudStorage/Dropbox/Areas/Downloads"

export const OAK_UNIT_ZIPS = [
  "11th-century-islamic-worlds-how-similar-were-the-regions-of-the-islamic-world-1169.zip",
  "abraham-what-is-the-significance-of-covenants-for-jews-christians-and-muslims-4319.zip",
  "caring-how-do-stories-inspire-actions-4272.zip",
  "changing-world-how-should-the-earths-resources-be-used-4332.zip",
  "crime-and-punishment-5055.zip",
  "early-islamic-civilisation-essay-writing-769.zip",
  "early-islamic-civilisation-how-did-baghdad-become-the-city-of-peace-1340.zip",
  "early-islamic-civilisation-what-connected-baghdad-to-the-wider-world-1341.zip",
  "ethics-how-do-we-decide-what-is-good-4303.zip",
  "islam-beliefs-5079.zip",
  "islam-beliefs-and-teachings-5084.zip",
  "islam-practices--5086.zip",
  "islam-practices-5081.zip",
  "issues-of-good-and-evil-5066.zip",
  "jesus-how-do-abrahamic-faiths-view-jesus-differently-4325.zip",
  "knowing-god-does-religious-experience-prove-god-exists-4328.zip",
  "living-the-muslim-life-5053.zip",
  "muslim-beliefs-5052.zip",
  "muslims-how-does-prayer-and-fasting-help-muslims-find-harmony-4285.zip",
  "muslims-what-are-the-joys-and-challenges-of-being-muslim-in-britain-4299.zip",
  "peace-and-conflict-5054.zip",
  "pilgrimage-why-might-some-people-visit-jerusalem-karbala-or-makkah-4306.zip",
  "places-of-worship-what-makes-them-sacred-4275.zip",
  "prayer-is-it-possible-to-speak-to-god-4277.zip",
  "prophet-muhammad-how-does-he-inspire-muslims-today-4290.zip",
  "prophethood-how-are-abrahamic-faiths-connected-through-prophets-4320.zip",
  "religion-peace-and-conflict-4355.zip",
  "religious-law-what-is-the-social-context-and-relevance-today-4329.zip",
  "spirituality-how-do-music-and-silence-express-beliefs-4286.zip",
  "spirituality-how-is-art-used-in-religions-and-beliefs-4291.zip",
  "stories-how-do-different-people-find-deeper-meanings-4269.zip",
  "the-nature-and-importance-of-islamic-medicine-and-surgery-e84b4670.zip",
  "the-six-articles-of-faith-ead270a3.zip",
  "the-world-how-do-different-people-explain-how-it-started-4271.zip",
] as const

export const OAK_CURRICULUM_META_ZIPS = [
  "Curriculum-Religious-education-Primary.zip",
  "Curriculum-Religious-education-Secondary-AQA.zip",
  "Curriculum-Religious-education-Secondary-Core.zip",
  "Curriculum-Religious-education-Secondary-Edexcel B.zip",
  "Curriculum-Religious-education-Secondary-Eduqas.zip",
] as const

export const ALL_OAK_ZIPS = [
  ...OAK_CURRICULUM_META_ZIPS,
  ...OAK_UNIT_ZIPS,
] as const

export function unitSlugFromZip(filename: string): string {
  const base = filename.replace(/\.zip$/i, "")
  const m = base.match(/^(.+)-(\d{3,}|[a-f0-9]{8})$/i)
  return m ? m[1] : base
}

export function unitTitleFromSlug(slug: string): string {
  return slug
    .split("-")
    .map((w) => (w.length <= 3 && w !== "and" ? w.toUpperCase() : w))
    .join(" ")
    .replace(/\bAnd\b/g, "and")
    .replace(/\bOf\b/g, "of")
    .replace(/\bThe\b/g, "the")
    .replace(/^the /, "The ")
    .replace(/^(\w)/, (_, c) => c.toUpperCase())
}