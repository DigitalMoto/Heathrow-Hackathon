# Phase 2 — Oak assets to Sabaq lessons and questions (stub)

## Scope

Phase 1 delivers the curriculum **tree** only. Phase 2 turns Oak lesson folders into `Lesson` and `Question` rows in the `Data` blob, still under OGL attribution.

## Questions from exit (and starter) quiz PDFs

1. For each subtopic, read `starter-quiz-questions.pdf` and `exit-quiz-questions.pdf` from the manifest path (lesson folder on disk).
2. Parse MCQ stems and options. Oak quizzes are usually short factual checks — map to `Question.type = "Multiple choice"` where structure allows; otherwise `Short answer` or `True or false`.
3. Set `review.status = "Draft"`, `authorId` to importing staff, `used = false` until a qualified teacher approves per `spec/07`.
4. Tag every question with `subtopicIds: [sub-oak-…]` and `difficulty: "Easy"` until reviewed.
5. Do **not** auto-approve theological or comparative items; keep `teacherLed` subtopics manual-only for set work.

## Lessons without importing PPTX

1. Do not commit `slidedeck.pptx` / `slide-deck.pptx` to git.
2. Build `Lesson.blocks` from:
   - Worksheet PDF text (objectives and activities) → `text` blocks.
   - `additional-materials.docx` excerpts → `text` (teacher-facing notes in review).
   - Optional: link block pointing to Oak-hosted or school-licensed copy (URL stored in lesson metadata later).
3. One `Lesson` per subtopic, title aligned with subtopic `name`, `review` same Draft workflow as questions.
4. Phase 2 worker should idempotent upsert by `lesson-oak-{subtopic-id}`.

## Assessments and set work

- Bundle 3–6 draft questions per homework `Assessment` (`kind: "Homework"`).
- Respect class scheme: only subtopics with `open: true` (or student exceptions) receive assignments.
- Auto-mark applies only to approved MCQ/T/F after review.

## Tooling sketch

- `scripts/oak-extract-quiz.ts` — PDF text extraction (pdftotext or pdf-parse), emit `seed/content/oak-questions-draft.json`.
- `scripts/oak-lesson-outline.ts` — worksheet/additional materials → block JSON.
- Merge step in `repository.ts` or seed loader, gated by env `OAK_CONTENT=1`.