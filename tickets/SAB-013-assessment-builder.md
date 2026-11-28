# SAB-013: Assessment builder

| Lane | Priority | Size | Target | Depends on |
|---|---|---|---|---|
| B Teacher app | P0 | M (1 to 2 h) | Day 1 afternoon | SAB-012 |

Feature: B-09. Spec: [02-teacher-app.md](../spec/02-teacher-app.md#b-09-assessment-builder-p0), [08-api-and-events.md](../spec/08-api-and-events.md#assessments-and-set-work-b-09-b-10). Board: [BOARD.md](BOARD.md).

## Goal

Pick questions into an assessment, and set its kind (homework, exam, practice or diagnostic), the marks, and a time limit for exams.

## Build

- Server: the tables, Route Handlers and events for B-09, by their names in [07-data-model.md](../spec/07-data-model.md) and [08-api-and-events.md](../spec/08-api-and-events.md).
- Frontend: the teacher screens in the linked section of [02-teacher-app.md](../spec/02-teacher-app.md), with their empty, loading and error states.
- Tests: one check of the main path in the browser, and the scope test for the new endpoints.

## Acceptance criteria

- [ ] Pick questions into an assessment, and set its kind (homework, exam, practice or diagnostic), the marks, and a time limit for exams
- [ ] It behaves as the linked spec section says, including its empty, loading and error states.
- [ ] Every query filters by schoolId, and a teacher reaches only their own classes.
- [ ] If a DTO changed, lib/api/types.ts is updated in the same change and the app builds.
- [ ] New UI words follow the glossary in [01-product.md](../spec/01-product.md) and pass the house checker.

## Files

- app/teacher/ (the screens of this feature)
- app/api/v1/ and lib/ (the Route Handlers for this area)

## Notes for your AI agent

- Read CLAUDE.md (SAB-002), then this ticket and the linked spec sections.
- Never write a Quran verse, a hadith, an Arabic dua or a ruling from memory. Quran text comes only from the Tanzil file, by surah and ayah.
- Demo people and places are fictional. Students earn achievements; a teacher opens a subtopic.
- Keep to the scope of this ticket. Name any gap you find in the spec instead of guessing.
