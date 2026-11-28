# SAB-034: Recording storage and retention

| Lane | Priority | Size | Target | Depends on |
|---|---|---|---|---|
| A Platform and learning model | P1 | M (1 to 2 h) | Day 2 | SAB-008 |

Feature: A-18. Spec: [08-api-and-events.md](../spec/08-api-and-events.md#recitation-and-recordings-b-12-c-05-a-18), [08-api-and-events.md](../spec/08-api-and-events.md#nightly-tick-a-11-a-18), [08-api-and-events.md](../spec/08-api-and-events.md#playback-a-18-b-12). Board: [BOARD.md](BOARD.md).

## Goal

Recordings in Supabase Storage, playback for the class's teachers with range requests, and deletion after 60 days in the nightly tick.

## Build

- Server: the tables, Route Handlers and events for A-18, by their names in [07-data-model.md](../spec/07-data-model.md) and [08-api-and-events.md](../spec/08-api-and-events.md).
- Frontend: only what the linked spec section names.
- Tests: unit tests for the logic, and a scope test that a request from another school sees nothing.

## Acceptance criteria

- [ ] Recordings in Supabase Storage, playback for the class's teachers with range requests, and deletion after 60 days in the nightly tick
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
