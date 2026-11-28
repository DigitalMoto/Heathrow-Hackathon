# SAB-033: HTTPS on the local network and PWA install

| Lane | Priority | Size | Target | Depends on |
|---|---|---|---|---|
| A Platform and learning model | P1 | S (under 1 h) | Day 2 | SAB-007 |

Feature: A-15. Spec: [03-student-app.md](../spec/03-student-app.md#a-15-install-p1), [06-architecture.md](../spec/06-architecture.md#pwa-c-01-a-15), [06-architecture.md](../spec/06-architecture.md#https-on-the-local-network-d-38-a-15). Board: [BOARD.md](BOARD.md).

## Goal

A trusted local certificate (mkcert), so that the phone can install the PWA and use the microphone over the local network.

## Build

- Server: the tables, Route Handlers and events for A-15, by their names in [07-data-model.md](../spec/07-data-model.md) and [08-api-and-events.md](../spec/08-api-and-events.md).
- Frontend: only what the linked spec section names.
- Tests: unit tests for the logic, and a scope test that a request from another school sees nothing.

## Acceptance criteria

- [ ] A trusted local certificate (mkcert), so that the phone can install the PWA and use the microphone over the local network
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
