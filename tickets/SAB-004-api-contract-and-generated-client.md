# SAB-004: API contract and generated client

| Lane | Priority | Size | Target | Depends on |
|---|---|---|---|---|
| A Platform and learning model | P0 | M (1 to 2 h) | Day 1 morning | SAB-001 |

Feature: A-04. Spec: [06-architecture.md](../spec/06-architecture.md) (search for A-04). Board: [BOARD.md](BOARD.md).

## Goal

FastEndpoints.OpenApi, the generated TypeScript client, and stub endpoints with real DTOs for the loop, so lanes B and C build against stable types from the first half-day.

## Build

- Backend: the collections, endpoints and events for A-04, by their names in [07-data-model.md](../spec/07-data-model.md) and [08-api-and-events.md](../spec/08-api-and-events.md).
- Frontend: only what the linked spec section names.
- Tests: unit tests for the logic, and a scope test that a request from another school sees nothing.

## Acceptance criteria

- [ ] FastEndpoints.OpenApi, the generated TypeScript client, and stub endpoints with real DTOs for the loop, so lanes B and C build against stable types from the first half-day
- [ ] It behaves as the linked spec section says, including its empty, loading and error states.
- [ ] Every query filters by schoolId, and a teacher reaches only their own classes.
- [ ] If a DTO changed, the client is generated again and the app builds.
- [ ] New UI words follow the glossary in [01-product.md](../spec/01-product.md) and pass the house checker.

## Files

- backend/ (the feature folder for this area, its events and its tests)

## Notes for your AI agent

- Read CLAUDE.md (SAB-002), then this ticket and the linked spec sections.
- Never write a Quran verse, a hadith, an Arabic dua or a ruling from memory. Quran text comes only from the Tanzil file, by surah and ayah.
- Demo people and places are fictional. Students earn achievements; a teacher opens a subtopic.
- Keep to the scope of this ticket. Name any gap you find in the spec instead of guessing.
