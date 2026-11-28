# SAB-017: Evidence and mastery

| Lane | Priority | Size | Target | Depends on |
|---|---|---|---|---|
| A Platform and learning model | P0 | L (2 to 4 h) | Day 1 afternoon | SAB-016 |

Feature: A-08. Spec: [06-architecture.md](../spec/06-architecture.md#calculator-unit-tests-a-08), [08-api-and-events.md](../spec/08-api-and-events.md#curriculum-views-next-up-and-progress-a-08-a-09-a-10-c-06-c-08-b-15). Board: [BOARD.md](BOARD.md).

## Goal

Evidence events, the replay calculator as a pure function with the worked example as its unit test, the status bands, the Struggling flag and the roll-up to topics and subjects.

## Build

- Server: the tables, Route Handlers and events for A-08, by their names in [07-data-model.md](../spec/07-data-model.md) and [08-api-and-events.md](../spec/08-api-and-events.md).
- Frontend: only what the linked spec section names.
- Tests: unit tests for the logic, and a scope test that a request from another school sees nothing.

## Acceptance criteria

- [ ] Evidence events, the replay calculator as a pure function with the worked example as its unit test, the status bands, the Struggling flag and the roll-up to topics and subjects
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
