# SAB-056: Notifications inbox

| Lane | Priority | Size | Target | Depends on |
|---|---|---|---|---|
| C Student app and gamification | P1 | S (under 1 h) | Day 2 | SAB-031 |

Feature: C-17. Spec: [03-student-app.md](../spec/03-student-app.md#c-17-notifications-inbox-p1), [08-api-and-events.md](../spec/08-api-and-events.md#notifications-push-and-reports-a-13-c-17-a-19-b-20). Board: [BOARD.md](BOARD.md).

## Goal

The bell and the list of notifications in the student app.

## Build

- Server: the tables, Route Handlers, events and worker steps for C-17, by their names in [07-data-model.md](../spec/07-data-model.md) and [08-api-and-events.md](../spec/08-api-and-events.md).
- Frontend: the student screens in the linked section of [03-student-app.md](../spec/03-student-app.md), mobile first from 360 px wide.
- Tests: one check of the main path on a phone-sized window, and unit tests for any rule (XP, caps, stars, board order).

## Acceptance criteria

- [ ] The bell and the list of notifications in the student app
- [ ] It behaves as the linked spec section says, including its empty, loading and error states.
- [ ] Every query filters by schoolId, and a teacher reaches only their own classes.
- [ ] If a DTO changed, lib/api/types.ts is updated in the same change and the app builds.
- [ ] New UI words follow the glossary in [01-product.md](../spec/01-product.md) and pass the house checker.

## Files

- app/student/ (the screens of this feature)
- app/api/v1/ (the Route Handlers for this area) and lib/ (the worker consumer)

## Notes for your AI agent

- Read CLAUDE.md (SAB-002), then this ticket and the linked spec sections.
- Never write a Quran verse, a hadith, an Arabic dua or a ruling from memory. Quran text comes only from the Tanzil file, by surah and ayah.
- Demo people and places are fictional. Students earn achievements; a teacher opens a subtopic.
- Keep to the scope of this ticket. Name any gap you find in the spec instead of guessing.
