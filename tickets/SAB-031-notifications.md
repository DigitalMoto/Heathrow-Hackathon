# SAB-031: Notifications

| Lane | Priority | Size | Target | Depends on |
|---|---|---|---|---|
| A Platform and learning model | P1 | M (1 to 2 h) | Day 2 | SAB-008 |

Feature: A-13. Spec: [02-teacher-app.md](../spec/02-teacher-app.md#a-13-staff-notifications-p1), [08-api-and-events.md](../spec/08-api-and-events.md#notifications-push-and-reports-a-13-c-17-a-19-b-20). Board: [BOARD.md](BOARD.md).

## Goal

NotificationRaised, the in-app store in Supabase, the live-stream push, and Mailpit email for staff invites and PIN resets.

## Build

- Server: the tables, Route Handlers and events for A-13, by their names in [07-data-model.md](../spec/07-data-model.md) and [08-api-and-events.md](../spec/08-api-and-events.md).
- Frontend: only what the linked spec section names.
- Tests: unit tests for the logic, and a scope test that a request from another school sees nothing.

## Acceptance criteria

- [ ] NotificationRaised, the in-app store in Supabase, the live-stream push, and Mailpit email for staff invites and PIN resets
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
