# SAB-057: Teacher overrides with an audit log

| Lane | Priority | Size | Target | Depends on |
|---|---|---|---|---|
| A Platform and learning model | P2 | M (1 to 2 h) | Day 3 | SAB-017 |

Feature: A-16. Spec: [02-teacher-app.md](../spec/02-teacher-app.md#a-16-overrides-and-the-audit-log-p2), [08-api-and-events.md](../spec/08-api-and-events.md#curriculum-tree-and-class-scheme-b-04-b-05-a-16), [08-api-and-events.md](../spec/08-api-and-events.md#focus-points-overrides-and-placement-a-12-a-16-a-17). Board: [BOARD.md](BOARD.md).

## Goal

Set a level, void evidence and exempt a subtopic, each written to the audit log with who, when and why.

## Build

- Server: the tables, Route Handlers and events for A-16, by their names in [07-data-model.md](../spec/07-data-model.md) and [08-api-and-events.md](../spec/08-api-and-events.md).
- Frontend: only what the linked spec section names.
- Tests: unit tests for the logic, and a scope test that a request from another school sees nothing.

## Acceptance criteria

- [ ] Set a level, void evidence and exempt a subtopic, each written to the audit log with who, when and why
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
