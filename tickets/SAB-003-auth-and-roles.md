# SAB-003: Auth and roles

| Lane | Priority | Size | Target | Depends on |
|---|---|---|---|---|
| A Platform and learning model | P0 | L (2 to 4 h) | Day 1 morning | SAB-001 |

Feature: A-02. Spec: [08-api-and-events.md](../spec/08-api-and-events.md#health-and-sign-in-a-01-a-02-b-03-b-21). Board: [BOARD.md](BOARD.md).

## Goal

FusionAuth kickstart with the roles SchoolAdmin, Teacher and Student. Staff log in with email and password; students log in with school code, username and PIN. The JWT carries schoolId and role, and the API locks a student out after 5 wrong tries. Checkpoint at midday on day 1: if student login fails, switch to plan B (our own JWT issuer).

## Build

- Backend: the collections, endpoints and events for A-02, by their names in [07-data-model.md](../spec/07-data-model.md) and [08-api-and-events.md](../spec/08-api-and-events.md).
- Frontend: only what the linked spec section names.
- Tests: unit tests for the logic, and a scope test that a request from another school sees nothing.

## Acceptance criteria

- [ ] FusionAuth kickstart with the roles SchoolAdmin, Teacher and Student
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
