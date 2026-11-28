# SAB-027: Demo script, story data and rehearsals

| Lane | Priority | Size | Target | Depends on |
|---|---|---|---|---|
| All lanes | P0 | M (1 to 2 h) | Day 3 | SAB-009 |

Feature: X-01. Spec: [09-plan.md](../spec/09-plan.md) (search for X-01). Board: [BOARD.md](BOARD.md).

## Goal

The 5-minute demo script in spec/09-plan.md, the story in the seed data, a reset command, and two rehearsals before the code freeze.

## Build

- Seed: the story data that the demo script needs.
- Script: the steps, the devices and who clicks what.
- Tests: two full rehearsals.

## Acceptance criteria

- [ ] The 5-minute demo script in spec/09-plan.md, the story in the seed data, a reset command, and two rehearsals before the code freeze
- [ ] It behaves as the linked spec section says, including its empty, loading and error states.
- [ ] Every query filters by schoolId, and a teacher reaches only their own classes.
- [ ] If a DTO changed, lib/api/types.ts is updated in the same change and the app builds.
- [ ] New UI words follow the glossary in [01-product.md](../spec/01-product.md) and pass the house checker.

## Files

- scripts/seed.ts and seed/ (seed mode)
- spec/09-plan.md (the demo script)

## Notes for your AI agent

- Read CLAUDE.md (SAB-002), then this ticket and the linked spec sections.
- Never write a Quran verse, a hadith, an Arabic dua or a ruling from memory. Quran text comes only from the Tanzil file, by surah and ayah.
- Demo people and places are fictional. Students earn achievements; a teacher opens a subtopic.
- Keep to the scope of this ticket. Name any gap you find in the spec instead of guessing.
