# SAB-060: Attendance

| Lane | Priority | Size | Target | Depends on |
|---|---|---|---|---|
| B Teacher app | P2 | M (1 to 2 h) | Day 3 | SAB-010 |

Feature: B-18. Spec: [02-teacher-app.md](../spec/02-teacher-app.md#b-18-attendance-p2), [08-api-and-events.md](../spec/08-api-and-events.md#xp-boards-goals-settings-and-attendance-c-02-c-09-to-c-18-b-17-b-18). Board: [BOARD.md](BOARD.md).

## Goal

Mark present per class session. Attendance feeds XP and streaks.

## Build

- Server: the tables, Route Handlers and events for B-18, by their names in [07-data-model.md](../spec/07-data-model.md) and [08-api-and-events.md](../spec/08-api-and-events.md).
- Frontend: the teacher screens in the linked section of [02-teacher-app.md](../spec/02-teacher-app.md), with their empty, loading and error states.
- Tests: one check of the main path in the browser, and the scope test for the new endpoints.

## Acceptance criteria

- [ ] Mark present per class session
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
