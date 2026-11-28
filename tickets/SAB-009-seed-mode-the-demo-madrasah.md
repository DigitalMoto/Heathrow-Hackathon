# SAB-009: Seed mode: the demo madrasah

| Lane | Priority | Size | Target | Depends on |
|---|---|---|---|---|
| A Platform and learning model | P0 | L (2 to 4 h) | Day 1 afternoon | SAB-005 |

Feature: A-06. Spec: [06-architecture.md](../spec/06-architecture.md) (search for A-06). Board: [BOARD.md](BOARD.md).

## Goal

The fictional demo madrasah: the curriculum tree, classes, staff, students, lessons, questions, assessments, and 3 weeks of past evidence so that the heatmap and the boards look alive.

## Build

- Server: the tables, Route Handlers and events for A-06, by their names in [07-data-model.md](../spec/07-data-model.md) and [08-api-and-events.md](../spec/08-api-and-events.md).
- Frontend: only what the linked spec section names.
- Tests: unit tests for the logic, and a scope test that a request from another school sees nothing.

## Acceptance criteria

- [ ] The fictional demo madrasah: the curriculum tree, classes, staff, students, lessons, questions, assessments, and 3 weeks of past evidence so that the heatmap and the boards look alive
- [ ] It behaves as the linked spec section says, including its empty, loading and error states.
- [ ] Every query filters by schoolId, and a teacher reaches only their own classes.
- [ ] If a DTO changed, lib/api/types.ts is updated in the same change and the app builds.
- [ ] New UI words follow the glossary in [01-product.md](../spec/01-product.md) and pass the house checker.

## Files

- lib/, app/api/v1/ and tests/ (the Route Handlers, events and tests for this area)

## Notes for your AI agent

- Read CLAUDE.md (SAB-002), then this ticket and the linked spec sections.
- Never write a Quran verse, a hadith, an Arabic dua or a ruling from memory. Quran text comes only from the Tanzil file, by surah and ayah.
- Demo people and places are fictional. Students earn achievements; a teacher opens a subtopic.
- Keep to the scope of this ticket. Name any gap you find in the spec instead of guessing.
