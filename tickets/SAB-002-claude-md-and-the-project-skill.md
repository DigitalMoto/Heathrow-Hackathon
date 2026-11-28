# SAB-002: CLAUDE.md and the project skill

| Lane | Priority | Size | Target | Depends on |
|---|---|---|---|---|
| A Platform and learning model | P0 | S (under 1 h) | Day 1 morning | SAB-001 |

Feature: A-20. Spec: [06-architecture.md](../spec/06-architecture.md) (search for A-20). Board: [BOARD.md](BOARD.md).

## Goal

Write CLAUDE.md and a short project skill from the conventions in spec/06-architecture.md, so that every AI agent writes code in one style.

## Build

- Server: the tables, Route Handlers and events for A-20, by their names in [07-data-model.md](../spec/07-data-model.md) and [08-api-and-events.md](../spec/08-api-and-events.md).
- Frontend: only what the linked spec section names.
- Tests: unit tests for the logic, and a scope test that a request from another school sees nothing.

## Acceptance criteria

- [ ] Write CLAUDE.md and a short project skill from the conventions in spec/06-architecture.md, so that every AI agent writes code in one style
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
