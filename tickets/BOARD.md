# Sabaq board

All 67 tickets in one priority order: 27 P0, 29 P1, 7 P2 and 4 P3. Work top to bottom inside your lane. When you start a ticket, set its status to Doing; when it meets its acceptance criteria and is merged, set it to Done. Sizes assume that an AI agent does most of the typing.

## All tickets in priority order

| Ticket | Title | Lane | Priority | Size | Target | Depends on | Status |
|---|---|---|---|---|---|---|---|
| [SAB-001](SAB-001-repo-and-local-stack.md) | Repo and local stack | A | P0 | L | Day 1 morning | none | To do |
| [SAB-002](SAB-002-claude-md-and-the-project-skill.md) | CLAUDE.md and the project skill | A | P0 | S | Day 1 morning | SAB-001 | To do |
| [SAB-003](SAB-003-auth-and-roles.md) | Auth and roles | A | P0 | L | Day 1 morning | SAB-001 | To do |
| [SAB-004](SAB-004-api-contract-and-generated-client.md) | API contract and generated client | A | P0 | M | Day 1 morning | SAB-001 | To do |
| [SAB-005](SAB-005-tenant-and-class-scope.md) | Tenant and class scope | A | P0 | M | Day 1 morning | SAB-003 | To do |
| [SAB-006](SAB-006-teacher-shell.md) | Teacher shell | B | P0 | M | Day 1 morning | SAB-004 | To do |
| [SAB-007](SAB-007-student-shell-pwa-and-login.md) | Student shell, PWA and login | C | P0 | M | Day 1 morning | SAB-004 | To do |
| [SAB-008](SAB-008-events-and-worker.md) | Events and worker | A | P0 | M | Day 1 afternoon | SAB-001 | To do |
| [SAB-009](SAB-009-seed-mode-the-demo-madrasah.md) | Seed mode: the demo madrasah | A | P0 | L | Day 1 afternoon | SAB-005 | To do |
| [SAB-010](SAB-010-classes-and-students.md) | Classes and students | B | P0 | M | Day 1 afternoon | SAB-006, SAB-005 | To do |
| [SAB-011](SAB-011-class-scheme-open-subtopics-for-a-class.md) | Class scheme: open subtopics for a class | B | P0 | S | Day 1 afternoon | SAB-010 | To do |
| [SAB-012](SAB-012-question-bank-core-types.md) | Question bank: core types | B | P0 | M | Day 1 afternoon | SAB-006 | To do |
| [SAB-013](SAB-013-assessment-builder.md) | Assessment builder | B | P0 | M | Day 1 afternoon | SAB-012 | To do |
| [SAB-014](SAB-014-set-work.md) | Set work | B | P0 | M | Day 1 afternoon | SAB-013 | To do |
| [SAB-015](SAB-015-do-work-player-and-result-screen.md) | Do work: player and result screen | C | P0 | L | Day 1 afternoon | SAB-007, SAB-014 | To do |
| [SAB-016](SAB-016-auto-marking-at-hand-in.md) | Auto-marking at hand-in | A | P0 | M | Day 1 afternoon | SAB-008 | To do |
| [SAB-017](SAB-017-evidence-and-mastery.md) | Evidence and mastery | A | P0 | L | Day 1 afternoon | SAB-016 | To do |
| [SAB-018](SAB-018-next-up.md) | Next up | A | P0 | M | Day 1 evening | SAB-017 | To do |
| [SAB-019](SAB-019-xp-levels-and-stars-engine.md) | XP, levels and stars engine | C | P0 | M | Day 1 evening | SAB-008, SAB-017 | To do |
| [SAB-020](SAB-020-race-to-good-weekly-board.md) | Race to Good weekly board | C | P0 | L | Day 1 evening | SAB-019 | To do |
| [SAB-021](SAB-021-home-next-up-cards.md) | Home: Next up cards | C | P0 | M | Day 2 morning | SAB-018, SAB-007 | To do |
| [SAB-022](SAB-022-my-curriculum.md) | My curriculum | C | P0 | M | Day 2 morning | SAB-017, SAB-007 | To do |
| [SAB-023](SAB-023-my-work-list.md) | My work list | C | P0 | S | Day 2 morning | SAB-015 | To do |
| [SAB-024](SAB-024-marking-queue.md) | Marking queue | B | P0 | M | Day 2 morning | SAB-016, SAB-014 | To do |
| [SAB-025](SAB-025-class-heatmap.md) | Class heatmap | B | P0 | L | Day 2 morning | SAB-017, SAB-006 | To do |
| [SAB-026](SAB-026-a-student-s-curriculum-for-teachers.md) | A student's curriculum for teachers | B | P0 | M | Day 2 morning | SAB-018, SAB-006 | To do |
| [SAB-027](SAB-027-demo-script-story-data-and-rehearsals.md) | Demo script, story data and rehearsals | X | P0 | M | Day 3 | SAB-009 | To do |
| [SAB-028](SAB-028-practice-sets.md) | Practice sets | A | P1 | M | Day 2 | SAB-018 | To do |
| [SAB-029](SAB-029-review-boxes-and-the-nightly-tick.md) | Review boxes and the nightly tick | A | P1 | M | Day 2 | SAB-017 | To do |
| [SAB-030](SAB-030-focus-points.md) | Focus points | A | P1 | M | Day 2 | SAB-017 | To do |
| [SAB-031](SAB-031-notifications.md) | Notifications | A | P1 | M | Day 2 | SAB-008 | To do |
| [SAB-032](SAB-032-live-hub.md) | Live hub | A | P1 | M | Day 2 | SAB-031 | To do |
| [SAB-033](SAB-033-https-on-the-local-network-and-pwa-install.md) | HTTPS on the local network and PWA install | A | P1 | S | Day 2 | SAB-007 | To do |
| [SAB-034](SAB-034-recording-storage-and-retention.md) | Recording storage and retention | A | P1 | M | Day 2 | SAB-008 | To do |
| [SAB-035](SAB-035-school-set-up-for-the-head.md) | School set-up for the head | B | P1 | M | Day 2 | SAB-010 | To do |
| [SAB-036](SAB-036-curriculum-tree-editor.md) | Curriculum tree editor | B | P1 | M | Day 2 | SAB-006 | To do |
| [SAB-037](SAB-037-student-exceptions.md) | Student exceptions | B | P1 | S | Day 2 | SAB-011 | To do |
| [SAB-038](SAB-038-question-bank-more-types.md) | Question bank: more types | B | P1 | L | Day 2 | SAB-012 | To do |
| [SAB-039](SAB-039-lessons.md) | Lessons | B | P1 | M | Day 2 | SAB-012 | To do |
| [SAB-040](SAB-040-recitation-marking.md) | Recitation marking | B | P1 | M | Day 2 | SAB-034, SAB-024 | To do |
| [SAB-041](SAB-041-classes-heatmap.md) | Classes heatmap | B | P1 | M | Day 2 | SAB-025 | To do |
| [SAB-042](SAB-042-student-curriculum-actions.md) | Student curriculum actions | B | P1 | M | Day 2 | SAB-026, SAB-030 | To do |
| [SAB-043](SAB-043-teacher-dashboard.md) | Teacher dashboard | B | P1 | M | Day 2 | SAB-024, SAB-030 | To do |
| [SAB-044](SAB-044-board-settings.md) | Board settings | B | P1 | M | Day 2 | SAB-020 | To do |
| [SAB-045](SAB-045-exams.md) | Exams | C | P1 | M | Day 2 | SAB-015 | To do |
| [SAB-046](SAB-046-recitation-recorder.md) | Recitation recorder | C | P1 | M | Day 2 | SAB-034, SAB-015 | To do |
| [SAB-047](SAB-047-agenda.md) | Agenda | C | P1 | S | Day 2 | SAB-023 | To do |
| [SAB-048](SAB-048-progress.md) | Progress | C | P1 | M | Day 2 | SAB-017 | To do |
| [SAB-049](SAB-049-term-board-most-improved-and-school-race.md) | Term board, Most improved and School race | C | P1 | M | Day 2 | SAB-020 | To do |
| [SAB-050](SAB-050-class-goal-mosaic.md) | Class goal mosaic | C | P1 | M | Day 2 | SAB-019 | To do |
| [SAB-051](SAB-051-achievements.md) | Achievements | C | P1 | L | Day 2 | SAB-019 | To do |
| [SAB-052](SAB-052-streaks.md) | Streaks | C | P1 | M | Day 2 | SAB-019 | To do |
| [SAB-053](SAB-053-home-xp-ring-streak-chain-and-class-goal.md) | Home: XP ring, streak chain and class goal | C | P1 | M | Day 2 | SAB-021, SAB-050, SAB-052 | To do |
| [SAB-054](SAB-054-class-screen.md) | Class screen | C | P1 | M | Day 2 | SAB-020, SAB-050 | To do |
| [SAB-055](SAB-055-live-board-updates.md) | Live board updates | C | P1 | S | Day 2 | SAB-032, SAB-020 | To do |
| [SAB-056](SAB-056-notifications-inbox.md) | Notifications inbox | C | P1 | S | Day 2 | SAB-031 | To do |
| [SAB-057](SAB-057-teacher-overrides-with-an-audit-log.md) | Teacher overrides with an audit log | A | P2 | M | Day 3 | SAB-017 | To do |
| [SAB-058](SAB-058-cold-start-placement-and-diagnostic.md) | Cold start: placement and diagnostic | A | P2 | M | Day 3 | SAB-017 | To do |
| [SAB-059](SAB-059-content-review-status.md) | Content review status | B | P2 | S | Day 3 | SAB-012 | To do |
| [SAB-060](SAB-060-attendance.md) | Attendance | B | P2 | M | Day 3 | SAB-010 | To do |
| [SAB-061](SAB-061-paper-exam-results.md) | Paper exam results | B | P2 | M | Day 3 | SAB-017 | To do |
| [SAB-062](SAB-062-plan-my-week.md) | Plan my week | C | P2 | S | Day 3 | SAB-047 | To do |
| [SAB-063](SAB-063-settings.md) | Settings | C | P2 | S | Day 3 | SAB-007 | To do |
| [SAB-064](SAB-064-web-push.md) | Web Push | A | P3 | M | Day 3, stretch | SAB-031, SAB-033 | To do |
| [SAB-065](SAB-065-printable-termly-report.md) | Printable termly report | B | P3 | M | Day 3, stretch | SAB-017 | To do |
| [SAB-066](SAB-066-create-a-school.md) | Create a school | B | P3 | M | Day 3, stretch | SAB-003 | To do |
| [SAB-067](SAB-067-young-learner-mode.md) | Young learner mode | C | P3 | L | Day 3, stretch | SAB-007 | To do |

## By lane

### A Platform and learning model

- [SAB-001](SAB-001-repo-and-local-stack.md) Repo and local stack (P0, L)
- [SAB-002](SAB-002-claude-md-and-the-project-skill.md) CLAUDE.md and the project skill (P0, S)
- [SAB-003](SAB-003-auth-and-roles.md) Auth and roles (P0, L)
- [SAB-004](SAB-004-api-contract-and-generated-client.md) API contract and generated client (P0, M)
- [SAB-005](SAB-005-tenant-and-class-scope.md) Tenant and class scope (P0, M)
- [SAB-008](SAB-008-events-and-worker.md) Events and worker (P0, M)
- [SAB-009](SAB-009-seed-mode-the-demo-madrasah.md) Seed mode: the demo madrasah (P0, L)
- [SAB-016](SAB-016-auto-marking-at-hand-in.md) Auto-marking at hand-in (P0, M)
- [SAB-017](SAB-017-evidence-and-mastery.md) Evidence and mastery (P0, L)
- [SAB-018](SAB-018-next-up.md) Next up (P0, M)
- [SAB-028](SAB-028-practice-sets.md) Practice sets (P1, M)
- [SAB-029](SAB-029-review-boxes-and-the-nightly-tick.md) Review boxes and the nightly tick (P1, M)
- [SAB-030](SAB-030-focus-points.md) Focus points (P1, M)
- [SAB-031](SAB-031-notifications.md) Notifications (P1, M)
- [SAB-032](SAB-032-live-hub.md) Live hub (P1, M)
- [SAB-033](SAB-033-https-on-the-local-network-and-pwa-install.md) HTTPS on the local network and PWA install (P1, S)
- [SAB-034](SAB-034-recording-storage-and-retention.md) Recording storage and retention (P1, M)
- [SAB-057](SAB-057-teacher-overrides-with-an-audit-log.md) Teacher overrides with an audit log (P2, M)
- [SAB-058](SAB-058-cold-start-placement-and-diagnostic.md) Cold start: placement and diagnostic (P2, M)
- [SAB-064](SAB-064-web-push.md) Web Push (P3, M)

### B Teacher app

- [SAB-006](SAB-006-teacher-shell.md) Teacher shell (P0, M)
- [SAB-010](SAB-010-classes-and-students.md) Classes and students (P0, M)
- [SAB-011](SAB-011-class-scheme-open-subtopics-for-a-class.md) Class scheme: open subtopics for a class (P0, S)
- [SAB-012](SAB-012-question-bank-core-types.md) Question bank: core types (P0, M)
- [SAB-013](SAB-013-assessment-builder.md) Assessment builder (P0, M)
- [SAB-014](SAB-014-set-work.md) Set work (P0, M)
- [SAB-024](SAB-024-marking-queue.md) Marking queue (P0, M)
- [SAB-025](SAB-025-class-heatmap.md) Class heatmap (P0, L)
- [SAB-026](SAB-026-a-student-s-curriculum-for-teachers.md) A student's curriculum for teachers (P0, M)
- [SAB-035](SAB-035-school-set-up-for-the-head.md) School set-up for the head (P1, M)
- [SAB-036](SAB-036-curriculum-tree-editor.md) Curriculum tree editor (P1, M)
- [SAB-037](SAB-037-student-exceptions.md) Student exceptions (P1, S)
- [SAB-038](SAB-038-question-bank-more-types.md) Question bank: more types (P1, L)
- [SAB-039](SAB-039-lessons.md) Lessons (P1, M)
- [SAB-040](SAB-040-recitation-marking.md) Recitation marking (P1, M)
- [SAB-041](SAB-041-classes-heatmap.md) Classes heatmap (P1, M)
- [SAB-042](SAB-042-student-curriculum-actions.md) Student curriculum actions (P1, M)
- [SAB-043](SAB-043-teacher-dashboard.md) Teacher dashboard (P1, M)
- [SAB-044](SAB-044-board-settings.md) Board settings (P1, M)
- [SAB-059](SAB-059-content-review-status.md) Content review status (P2, S)
- [SAB-060](SAB-060-attendance.md) Attendance (P2, M)
- [SAB-061](SAB-061-paper-exam-results.md) Paper exam results (P2, M)
- [SAB-065](SAB-065-printable-termly-report.md) Printable termly report (P3, M)
- [SAB-066](SAB-066-create-a-school.md) Create a school (P3, M)

### C Student app and gamification

- [SAB-007](SAB-007-student-shell-pwa-and-login.md) Student shell, PWA and login (P0, M)
- [SAB-015](SAB-015-do-work-player-and-result-screen.md) Do work: player and result screen (P0, L)
- [SAB-019](SAB-019-xp-levels-and-stars-engine.md) XP, levels and stars engine (P0, M)
- [SAB-020](SAB-020-race-to-good-weekly-board.md) Race to Good weekly board (P0, L)
- [SAB-021](SAB-021-home-next-up-cards.md) Home: Next up cards (P0, M)
- [SAB-022](SAB-022-my-curriculum.md) My curriculum (P0, M)
- [SAB-023](SAB-023-my-work-list.md) My work list (P0, S)
- [SAB-045](SAB-045-exams.md) Exams (P1, M)
- [SAB-046](SAB-046-recitation-recorder.md) Recitation recorder (P1, M)
- [SAB-047](SAB-047-agenda.md) Agenda (P1, S)
- [SAB-048](SAB-048-progress.md) Progress (P1, M)
- [SAB-049](SAB-049-term-board-most-improved-and-school-race.md) Term board, Most improved and School race (P1, M)
- [SAB-050](SAB-050-class-goal-mosaic.md) Class goal mosaic (P1, M)
- [SAB-051](SAB-051-achievements.md) Achievements (P1, L)
- [SAB-052](SAB-052-streaks.md) Streaks (P1, M)
- [SAB-053](SAB-053-home-xp-ring-streak-chain-and-class-goal.md) Home: XP ring, streak chain and class goal (P1, M)
- [SAB-054](SAB-054-class-screen.md) Class screen (P1, M)
- [SAB-055](SAB-055-live-board-updates.md) Live board updates (P1, S)
- [SAB-056](SAB-056-notifications-inbox.md) Notifications inbox (P1, S)
- [SAB-062](SAB-062-plan-my-week.md) Plan my week (P2, S)
- [SAB-063](SAB-063-settings.md) Settings (P2, S)
- [SAB-067](SAB-067-young-learner-mode.md) Young learner mode (P3, L)

### All lanes

- [SAB-027](SAB-027-demo-script-story-data-and-rehearsals.md) Demo script, story data and rehearsals (P0, M)

## By day

- Day 1 morning: SAB-001 Repo and local stack; SAB-002 CLAUDE.md and the project skill; SAB-003 Auth and roles; SAB-004 API contract and generated client; SAB-005 Tenant and class scope; SAB-006 Teacher shell; SAB-007 Student shell, PWA and login
- Day 1 afternoon: SAB-008 Events and worker; SAB-009 Seed mode: the demo madrasah; SAB-010 Classes and students; SAB-011 Class scheme: open subtopics for a class; SAB-012 Question bank: core types; SAB-013 Assessment builder; SAB-014 Set work; SAB-015 Do work: player and result screen; SAB-016 Auto-marking at hand-in; SAB-017 Evidence and mastery
- Day 1 evening: SAB-018 Next up; SAB-019 XP, levels and stars engine; SAB-020 Race to Good weekly board
- Day 2 morning: SAB-021 Home: Next up cards; SAB-022 My curriculum; SAB-023 My work list; SAB-024 Marking queue; SAB-025 Class heatmap; SAB-026 A student's curriculum for teachers
- Day 2: SAB-028 Practice sets; SAB-029 Review boxes and the nightly tick; SAB-030 Focus points; SAB-031 Notifications; SAB-032 Live hub; SAB-033 HTTPS on the local network and PWA install; SAB-034 Recording storage and retention; SAB-035 School set-up for the head; SAB-036 Curriculum tree editor; SAB-037 Student exceptions; SAB-038 Question bank: more types; SAB-039 Lessons; SAB-040 Recitation marking; SAB-041 Classes heatmap; SAB-042 Student curriculum actions; SAB-043 Teacher dashboard; SAB-044 Board settings; SAB-045 Exams; SAB-046 Recitation recorder; SAB-047 Agenda; SAB-048 Progress; SAB-049 Term board, Most improved and School race; SAB-050 Class goal mosaic; SAB-051 Achievements; SAB-052 Streaks; SAB-053 Home: XP ring, streak chain and class goal; SAB-054 Class screen; SAB-055 Live board updates; SAB-056 Notifications inbox
- Day 3: SAB-027 Demo script, story data and rehearsals; SAB-057 Teacher overrides with an audit log; SAB-058 Cold start: placement and diagnostic; SAB-059 Content review status; SAB-060 Attendance; SAB-061 Paper exam results; SAB-062 Plan my week; SAB-063 Settings
- Day 3, stretch: SAB-064 Web Push; SAB-065 Printable termly report; SAB-066 Create a school; SAB-067 Young learner mode

## Critical path

The loop depends on these tickets, in this order: SAB-001 (Repo and local stack), SAB-003 (Auth and roles), SAB-004 (API contract and generated client), SAB-012 (Question bank: core types), SAB-013 (Assessment builder), SAB-014 (Set work), SAB-015 (Do work: player and result screen), SAB-016 (Auto-marking at hand-in), SAB-017 (Evidence and mastery), SAB-018 (Next up), SAB-019 (XP, levels and stars engine), SAB-020 (Race to Good weekly board). If one of them slips, the people in the other lanes help with it before they start new work.

## Hours by lane and priority

| Lane | P0 | P1 | P2 | P3 | All |
|---|---|---|---|---|---|
| A Platform and learning model | 20.25 | 9.75 | 3 | 1.5 | 34.5 |
| B Teacher app | 14.25 | 15.75 | 3.75 | 3 | 36.75 |
| C Student app and gamification | 12.75 | 17.25 | 1.5 | 3 | 34.5 |
| All lanes | 1.5 | 0 | 0 | 0 | 1.5 |
| Total | 48.75 | 42.75 | 8.25 | 7.5 | 107.25 |

Each person has about 10 working hours a day, so about 30 hours in all. P0 and P1 fill that time. P2 and P3 happen only if the team is ahead.
