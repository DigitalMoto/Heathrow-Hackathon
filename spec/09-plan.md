# The 3-day plan

Three people, three lanes and 67 tickets in one priority order. The board is [tickets/BOARD.md](../tickets/BOARD.md). Each person builds the backend and the frontend of their lane (D-04).

## Lanes and owners

| Lane | Owner | Owns |
|---|---|---|
| A Platform and learning model | Person A | the repo and local stack, auth, tenant scope, the API contract, events and the worker, seed mode, auto-marking, the learning model, notifications, live updates, recordings, HTTPS on the local network |
| B Teacher app | Person B | the teacher area and its endpoints: classes and students, the curriculum tree, the class scheme, questions and lessons, assessments, set work, marking, recitation marking, heatmaps, a student's curriculum, the dashboard, board settings |
| C Student app and gamification | Person C | the student area and its endpoints: the shell and PWA, Next up cards, the player, exams, the recorder, my curriculum, my work, progress, XP, stars, boards, the class goal, achievements, streaks, the class screen |

## Priorities

- P0 (27 tickets): the demo loop. It works end to end in a thin form by the end of day 1, and is solid by midday on day 2.
- P1 (29 tickets): completes the demo. Day 2.
- P2 (7 tickets): depth. Day 3 morning.
- P3 (4 tickets): stretch. Only if time is left.

## Timeline and milestones

### Day 0, before the event

Everyone reads [01-product.md](01-product.md) and the spec files of their lane, and installs Docker, the Supabase CLI, Node 22.22 or later and mkcert. Nobody writes code before day 1 if the hackathon rules forbid it (OQ-1).

### Day 1 morning

Person A lands the skeleton by about midday: the local stack (SAB-001), CLAUDE.md (SAB-002), auth (SAB-003), the contract with stub endpoints (SAB-004) and tenant scope (SAB-005). Persons B and C build their shells against the stub contract (SAB-006, SAB-007).

Checkpoint at midday: staff and students can log in, and the shared types compile. If student PIN login does not work, lane A stays on it until it does.

### Day 1 afternoon and evening

The thin core loop: set work (B), do and hand in (C), auto-mark, evidence, mastery and Next up (A), then XP, stars and the weekly board (C).

Milestone at the end of day 1, "the loop": a teacher sets homework, a student does it on a phone, and the curriculum and the board change.

### Day 2

Finish P0, then build P1: marking, the heatmap, the student's curriculum, recitation, focus points, reviews, achievements, streaks, the class goal, the class screen, notifications, live updates and HTTPS on the local network.

Milestone at the end of day 2: the demo is feature complete.

### Day 3

P2, then P3, in priority order. Put the demo story into the seed data, rehearse twice, and freeze the code at a set time before judging (for example 3 hours before). After the freeze, fix bugs only.

## Critical path

SAB-001 (Repo and local stack), SAB-003 (Auth and roles), SAB-004 (API contract and shared types), SAB-012 (Question bank: core types), SAB-013 (Assessment builder), SAB-014 (Set work), SAB-015 (Do work: player and result screen), SAB-016 (Auto-marking at hand-in), SAB-017 (Evidence and mastery), SAB-018 (Next up), SAB-019 (XP, levels and stars engine), SAB-020 (Race to Good weekly board). If one of these slips, the other two people help before they start new work.

## Working agreements

- Work on main with short branches that merge several times a day.
- Each lane owns its folders: `lib/` and `scripts/` for lane A, `app/teacher` for lane B and `app/student` for lane C, plus the route handlers for that lane.
- Shared files (the shared types, the compose files, CLAUDE.md) change only through Person A, or after a message to the team.
- After any DTO change, update `lib/api/types.ts` in the same change.
- Every ticket names the files it touches. Two people never edit one file at the same time without a word first.

## Working with an AI agent on a ticket

1. Start a fresh agent session for each ticket.
2. Paste the ticket and the spec sections it links. CLAUDE.md (SAB-002) holds the conventions.
3. Ask the agent for a short plan first, then let it build.
4. Read the diff. Run the tests, and the house checker on new UI words.
5. Merge to main and set the ticket to Done on the board.

## Definition of done

- Every acceptance criterion of the ticket is ticked.
- Every query filters by schoolId, and a teacher reaches only their own classes.
- The app and the API build, and the tests pass.
- The change is on main, and the board says Done.

## The demo in 5 minutes

The teacher uses the laptop, the student uses a phone on the local network (D-38), and the class screen runs on the projector.

1. The teacher opens the class heatmap. One Seerah subtopic, The Hijrah, shows weak cells and a "Reteach?" marker.
2. The teacher sets homework on it for the whole class, and one individual task for one student.
3. On the phone, the student opens Next up. The homework is the first card, with its why line.
4. The student does the work and hands it in.
5. The result screen counts up the XP and lights a star.
6. On the projector, the class screen glides the board and lights a tile of the class goal mosaic.
7. The teacher marks a recitation recording (Hifz, Al-Ikhlas), which moves the student's Hifz progress.
8. The student's curriculum and Next up change, and the heatmap cell changes colour.

The seed data must hold: one demo class of 12 to 15 fictional students; 3 weeks of evidence in which The Hijrah is weak for at least 40% of the class; one recitation recording waiting to be marked; and a weekly board where one rank changes after the demo homework.

The demo uses The Hijrah (an Understand subject) for the homework, because Qaida reading, Tajweed and Hifz move only on listening results (D-28). The recitation step shows that rule.

## Cut lines

- Student login fails at the midday checkpoint on day 1: lane A stays on auth until a student can sign in. Lanes B and C keep building on the stub routes.
- The loop does not work by the end of day 1: the morning of day 2 goes to the loop only, and the classes heatmap, the term boards and the class screen move to day 3.
- P1 work is still open at the end of day 2: drop all of P3, and the P2 tickets for paper exam results, plan my week and cold start.
- After the code freeze on day 3: bug fixes and the demo only.

## Capacity

| Lane | P0 | P1 | P2 | P3 | All |
|---|---|---|---|---|---|
| A Platform and learning model | 20.25 | 9.75 | 3 | 1.5 | 34.5 |
| B Teacher app | 14.25 | 15.75 | 3.75 | 3 | 36.75 |
| C Student app and gamification | 12.75 | 17.25 | 1.5 | 3 | 34.5 |
| All lanes | 1.5 | 0 | 0 | 0 | 1.5 |
| Total | 48.75 | 42.75 | 8.25 | 7.5 | 107.25 |

Hours assume that an AI agent does most of the typing: S under 1 hour, M 1 to 2 hours, L 2 to 4 hours. Each person has about 10 working hours a day, so about 30 hours over the event. P0 and P1 fill that time; P2 and P3 happen only if the team is ahead.
