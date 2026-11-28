# SAB-020: Race to Good weekly board

| Lane | Priority | Size | Target | Depends on |
|---|---|---|---|---|
| C Student app and gamification | P0 | L (2 to 4 h) | Day 1 evening | SAB-019 |

Feature: C-10. Spec: [03-student-app.md](../spec/03-student-app.md#c-10-race-to-good-p0), [08-api-and-events.md](../spec/08-api-and-events.md#weekly-board-close-c-10-c-14). Board: [BOARD.md](BOARD.md).

## Goal

The weekly class board in the kind view (the top 10, your own row and the two rows above it, never the bottom), with the podium, rank glide and count-up animations.

## Build

- Server: the tables, Route Handlers, events and worker steps for C-10, by their names in [07-data-model.md](../spec/07-data-model.md) and [08-api-and-events.md](../spec/08-api-and-events.md).
- Frontend: the student screens in the linked section of [03-student-app.md](../spec/03-student-app.md), mobile first from 360 px wide.
- Tests: one check of the main path on a phone-sized window, and unit tests for any rule (XP, caps, stars, board order).

## Acceptance criteria

- [ ] The weekly class board in the kind view (the top 10, your own row and the two rows above it, never the bottom), with the podium, rank glide and count-up animations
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
