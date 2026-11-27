# Sabaq

Sabaq is a learning platform for UK evening and weekend madrasahs. Teachers set and mark work, and each student's curriculum, Next up list, stars and boards update from the results.

This folder is the team pack for the 3-day hackathon: a PDF briefing, the spec, the plan, 67 tickets and the research behind them.

## What is where

| Path | What it holds |
|---|---|
| product-overview/sabaq-overview.pdf | The team briefing in 7 pages. Start here. |
| product-overview/source/ | The HTML source of the PDF and the command that renders it again. |
| spec/01-product.md | What Sabaq is, roles and permissions, the core loop, principles, scope, glossary, decisions log, open questions. |
| spec/02-teacher-app.md | Every teacher screen, with user stories and acceptance criteria. |
| spec/03-student-app.md | Every student screen, with user stories and acceptance criteria, and the PWA rules. |
| spec/04-learning-model.md | The adaptive model: evidence, mastery, bands, Next up, focus points, reviews, overrides, parameters. |
| spec/05-gamification.md | XP, levels, stars, the 34 achievements, boards, the class goal, streaks, animations. |
| spec/06-architecture.md | The stack, Docker Compose, repo layout, backend conventions, auth, scope, frontend, local development. |
| spec/07-data-model.md | Every MongoDB collection with its fields and indexes, and what seed mode creates. |
| spec/08-api-and-events.md | Every endpoint, event, scheduler job and live message. |
| spec/09-plan.md | Lanes, timeline, milestones, the demo script, cut lines, capacity. |
| tickets/BOARD.md | All tickets in priority order, by lane and by day, with hours. |
| tickets/SAB-*.md | One file per ticket. |
| research/ | The three research reports, with their sources. |

## Reading order for a new teammate

1. The PDF.
2. spec/01-product.md.
3. The spec files of your lane: 04, 06, 07 and 08 for lane A; 02 for lane B; 03 and 05 for lane C.
4. spec/09-plan.md and tickets/BOARD.md.

## Taking a ticket to an AI agent

Start a fresh session for each ticket. Paste the ticket and the spec sections it links; CLAUDE.md (SAB-002) holds the conventions. Ask for a short plan, let the agent build, read the diff, run the tests, merge, and set the ticket to Done.

## Open questions for the owner

- OQ-1: What is the hackathon's rule on code written before the event? It decides whether the team may copy BlueWave code and do set-up before day 1.
- OQ-2: Which phone runs the demo, iPhone or Android? An iPhone needs the mkcert root certificate installed as a profile, and iOS installs a PWA only from Safari.
- spec/01-product.md lists the open questions that the spec writers added.

## Limits of this pack

- Three writers wrote the spec files at the same time, and the planned cross-check did not run before the deadline. Where two spec files disagree, 07-data-model.md and 08-api-and-events.md win for data and routes, and 04-learning-model.md and 05-gamification.md win for model and game numbers.
- The worked example in 04-learning-model.md comes from the research and uses Tajweed subtopic names with quiz and homework results. Under D-28, Tajweed moves only on listening results, so read that example as arithmetic only.
- The tickets come from the feature list in the spec. Their links point at the spec sections that carry the detail.
- Demo people and places are fictional. Religious demo content needs review by a qualified teacher.

## Credits

Quran text: the Tanzil project (tanzil.net), CC BY 3.0, used without changes. The research reports in research/ list their sources.
