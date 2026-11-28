# Oak RE → Sabaq curriculum mapping (Phase 1)

## Recite vs Understand

Sabaq keeps **Recite** subjects (`Qaida`, `Tajweed`, `Hifz`) as the madrasah’s own oral tradition. Oak National Academy **Religious Education** content is entirely **Understand**: reading, discussion, and exam-style knowledge. Oak does not replace letter drill, tajweed rules, or hifz memorisation loops.

## Subject scheme chosen

We added six **Understand** subjects rather than a single umbrella subject, so teachers can mirror how madrasahs already split Islamic studies:

| Sabaq subject id | Name | Oak content |
| --- | --- | --- |
| `subject-oak-aqidah` | Aqidah | Muslim beliefs, Islam GCSE belief units, six articles of faith |
| `subject-oak-worship` | Worship and practice | Islam practices, prayer/fasting, pilgrimage (Hajj-focused lessons) |
| `subject-oak-seerah` | Seerah | Prophet Muhammad inspiration unit |
| `subject-oak-history` | Islamic history | Baghdad, 11th-century worlds, Islamic medicine |
| `subject-oak-akhlaq` | Akhlaq and life in Britain | Living the Muslim life, crime/justice, good and evil, British Muslim experience |
| `subject-oak-comparative` | Comparative RE | Abrahamic comparisons, Jesus, peace/conflict RE, spirituality/art, creation stories |

**Topic** = one Oak unit zip (`topic-oak-{unit-slug}`).

**Subtopic** = one numbered lesson folder (`sub-oak-{unit-slug}-{lesson-slug}`), chained with `prerequisiteIds` inside the unit.

All imported rows use `kind: Understand` at subject level. `teacherLed` is `true` when content is comparative, doctrinally sensitive (e.g. Shia roots, Karbala), or GCSE philosophy.

## Oak curriculum sequencing (meta zips)

From Oak **Curriculum-plan-explainer** (Primary + Secondary Core):

- KS1–KS3: ~1 lesson per week (40–60 minutes).
- KS4 Core: ~2 hours/week split between religion beliefs/practices (Year 10) and thematic units (Year 11).
- Oak **threads** group units: authority and influence; continuity, change and diversity; expressing belief; meaning and purpose; nature of religion; values and morality.

Our unit zips span KS3 thematic units (e.g. ethics, pilgrimage, Prophet Muhammad) and KS4 Islam/ethics exam strands (e.g. `muslim-beliefs`, `living-the-muslim-life`, `crime-and-punishment`). Sabaq does not copy Oak’s full 5-year ladder; we import only the 34 listed unit archives.

Primary explainer notes that a **Year 4 Muhammad** depth study exists in Oak’s national sequence — our `prophet-muhammad-how-does-he-inspire-muslims-today` unit aligns with that strand for ages 8–13 (`bandHint` B–D).

## Madrasah filtering

Per-subtopic tags live in `seed/content/oak-curriculum-meta.json`:

- **yes** — default for core Islamic units (beliefs, worship, seerah, history, Muslim life).
- **optional** — multi-faith GCSE RE, philosophy of religion, Shia doctrinal lessons, death penalty, Karbala lesson.
- **exclude** — e.g. Christian-only pilgrimage lesson in the Jerusalem unit.

Reasons are plain English for heads and teachers. `tradition` on subtopics stays `""` unless a future head flags madhab-specific framing (`traditionHeadReview` in meta).

## Demo class (`class-3a`)

`seed/content/class-scheme-demo.json` opens **11** subtopics in term 1: Seerah (2), Baghdad (2), Muslim beliefs (3), prayer/fasting (2), living the Muslim life (2) — matching the existing demo class age band C.

## Included vs optional (summary)

**Strong madrasah demo set:** `prophet-muhammad-*`, `early-islamic-civilisation-how-did-baghdad-*`, `muslim-beliefs` (lessons 1–8), `muslims-how-does-prayer-and-fasting-*`, `living-the-muslim-life`.

**Optional comparison units (catalogued, not in demo scheme):** `abraham-*`, `jesus-*`, `prophethood-how-are-abrahamic-*`, `religion-peace-and-conflict`, `knowing-god-*`, `spirituality-*`, `stories-*`, `the-world-*`, most of `subject-oak-comparative`.

Regenerate tree files after rule changes: `npm run oak:build`.

**Ingested in app (Phase 1 complete):** `createSeed()` merges Oak tree, madrasah fields on subtopics, demo lessons/questions for term‑1 open subtopics, scheme rows, and `ensureOakCurriculum` patches older Supabase payloads on load. Real Oak quiz text: `npm run oak:extract-quiz` → `seed/content/oak-questions-draft.json` (teacher review before approval).