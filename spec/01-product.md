# Sabaq: the product

Decisions are cited as D-nn and listed in [section 8](#8-decisions-log). Features are cited as A-nn, B-nn, C-nn and X-01 and listed in [section 6](#6-scope). The teacher app is specified in [02-teacher-app.md](02-teacher-app.md) and the student app in [03-student-app.md](03-student-app.md).

## 1. Sabaq in brief

Sabaq is a multi-tenant web platform for UK evening and weekend madrasahs (Islamic supplementary schools), whose students are aged 5 to 16 (D-02). Staff use a teacher app on a laptop or tablet. They tag lessons and questions to a curriculum tree, set and mark work, mark recitation by listening, and read a heatmap of what each class has learned. Students use a phone-first PWA with a Next up list of five things to do, each with a plain reason, their own curriculum with stars, and class boards that reward effort. A calculation-based model with no AI turns marked work into mastery per subtopic, and a teacher can open any number to see why. We build it because madrasah software today handles attendance, fees and parent messages: none of it serves the child between classes or shows a teacher what a class has not learned. The name is the hifz word for the new lesson (D-01). Three developers build it in a 3-day hackathon and run it locally (D-03, D-20).

## 2. The problem

A UK madrasah runs like this today. Sources are linked; the rest is in [research/domain.md](../research/domain.md) section 1.

- Classes run after school and at weekends. One mosque runs Monday to Thursday with hifz classes until 19:30 ([timetable](https://greenlanemasjid.org/?p=8214)); a London weekend school runs Saturday 10:00 to 13:00 for ages 5 to 17 ([page](https://sites.google.com/alhikmah.uk/al-hikmah-school/weekend-school)); a Sunday hifz class ran as an eight-session block ([listing](https://www.zeffy.com/en-GB/ticketing/madrasah-weekend-tuition-may-july--26)). A child gets about 3 to 10 hours a week.
- Ages mix and children sit by level. Many madrasahs have little formal curriculum ([handbook](https://beaconmosque.com/?p=743)), and Qaida, Juz 'Amma and Quran with tajweed are the core ([class page](https://dev2.wimbledonmosque.org/education/children-quran-classes-madresa)). No national syllabus exists, so Sabaq ships an editable seed tree of nine subjects and 53 topics (domain.md section 2).
- The mosque with the timetable above caps Islamic Studies groups at 25. One editorial estimates up to 250,000 pupils at about 2,000 UK madrasahs, aged 4 to 15 ([editorial](https://islamicacademy.ac.uk/journals/Journal-25%20%283%264%29%20pdf/1Editorial1-4.pdf)); that is an estimate, not a census.
- Reading, Tajweed and hifz are oral and one to one: the teacher listens to one child and the result is pass or repeat. Teachers are imams, huffaz, alims, alimahs and volunteers, often part-time (practice, not confirmed). Marking one child must take two or three taps.
- Terms are school terms or blocks of about eight sessions ([example](https://madinahcollege.uk/madrasah)). Ramadan and Eid move about 11 days earlier each year, so the madrasah sets those dates (D-37).
- Records: one product sold to madrasahs covers attendance, fees and parent messaging, with homework "under development" ([site](https://ibeuk.org/)); a private beta covers attendance, assessments and report cards ([site](https://ourmadrasah.pages.dev/)); another offers a hifz tracker with a parent portal (one blog's claim); a fourth logs daily recitation ([article](https://en.dailypakistan.com.pk/15-Nov-2024/quranrecord-for-mosque-madrassa-and-quran-students)). All are vendor claims. Paper cards, WhatsApp groups and spreadsheets are widely assumed and not confirmed.

The research found no product with a student-facing curriculum or gamification. That leaves three gaps:

1. Between classes, nothing tells a child what to practise next, or why.
2. A teacher cannot see which subtopics a class, or one child, has not learned, and recitation results sit in notebooks apart from quiz results.
3. A result does not change what the child is asked to do next.

Sabaq closes all three with one mechanism: every lesson, question and recitation mark carries subtopic tags, and one model reads those tags for the heatmap, the curriculum and Next up.

## 3. Users and roles

| Role | Auth role | Who | Signs in with | Sees |
|---|---|---|---|---|
| Head | `SchoolAdmin` | Runs one madrasah: settings, terms, staff, classes and the curriculum tree. Often teaches too. | Email and password | Every class (D-22) |
| Teacher | `Teacher` | Teaches one or more classes. A class can have several teachers, for example one for Quran and one for Islamic Studies. | Email and password | Own classes only (D-34) |
| Student | `Student` | A child aged 5 to 16, in one class at a time (D-50). | School code, username and 4-digit PIN (D-24) | Own work, curriculum and progress, and the class boards |

Staff means heads and teachers together. Parents have no login (D-26); the printable termly report is their channel (B-20). Sabaq has no platform operator role: B-21 lets a head create a school.

Sabaq stores an age band, never a date of birth (D-25):

| Band | Ages | What changes |
|---|---|---|
| A | 5 to 7 | The class board starts at goal only (D-31). Young learner mode: bigger targets, fewer words, picture password (C-19). Hifz amounts in lines (D-71). |
| B | 8 to 10 | Stars and band words, no mastery numbers (D-59). Hifz amounts in lines. |
| C | 11 to 13 | Adds the mastery number on subtopic detail and Progress (D-59). Hifz amounts in pages. |
| D | 14 to 16 | As band C. |

Web Push (A-19) stays off for every student until a teacher turns it on, which covers the research's rule for children under 13 (domain.md section 7).

Permissions. "Own classes" means the classes a teacher is assigned to. The API enforces every cell (A-03); hiding a button is never the control.

| What | Head | Teacher | Student |
|---|---|---|---|
| Curriculum tree | Structure and archive (D-52) | Add topics, subtopics, notes | Sees open items and subtopic notes in their curriculum |
| Class scheme and student exceptions | Every class | Own classes | None |
| Questions, lessons, assessments | Create, edit, approve | Create, edit, mark reviewed (B-08) | Approved items in work set to them |
| Set work, mark, give feedback | Every class | Own classes | Does own work, reads own feedback |
| A student's curriculum, trace, focus points and Next up | Every student | Students in own classes | Own only |
| Overrides and placement | Every class | Own classes | None |
| Class heatmap and classes heatmap | All classes | Own classes | None |
| Boards | Full list, every class | Full list, own classes | Top 10, own row and the two rows above it (D-06) |
| Board settings | Every class | Own classes | Leave the boards (C-18) |
| Marks and scores | Every class | Own classes | Own only |
| Recordings | Classes the head teaches (D-08, D-53) | Own classes | Records and plays back before hand-in only |
| School settings, terms, staff | Edit | None | None |
| Students: add, edit, reset PIN | Every class, plus move and archive | Own classes | None |
| Attendance | Every class | Own classes | None |
| Audit log | Read | None | None |

## 4. The core loop

1. A teacher opens subtopics for the class in the class scheme (B-05). The seed opens the demo class's subtopics (A-06).
2. A teacher sets work: an assessment whose questions carry subtopic tags, set to the class or to chosen students with an open date and a due date (B-09, B-10).
3. On the student's phone, Next up puts the work first as a Due work card with its why line, for example "Due Thursday: Idgham homework. It practises Idgham." (A-09, C-02).
4. The student does the work in the player, which saves every answer, and hands it in (C-03). The API raises `SubmissionHandedIn`.
5. The API marks objective questions at hand-in (A-07). Homework and practice with only objective questions are returned at once; an exam always waits for a teacher to return it (08). Work with short answers, teacher checks or recitation waits until a teacher marks it and presses "Return to student" (B-11, B-12). Marks count from return (D-54), which raises `SubmissionMarked`; a listening result, in class or on a recording, raises `RecitationMarked`.
6. The worker writes one evidence event per submission per subtopic, replays mastery from that student's evidence, sets the status band and the Struggling flag, rolls progress up to topics and subjects, and runs the focus point rules (A-08, A-12). It raises `ProgressChanged`.
7. The worker awards XP within the caps, updates stars, checks achievements and updates board totals (C-09, C-13). It raises `XpAwarded`, `AchievementAwarded` and `BoardChanged`.
8. The live hub pushes the changes (A-14, C-16): the result screen counts up XP and lights stars, the board glides and the class goal mosaic lights a tile (C-10, C-12, C-15). `NotificationRaised` puts a notification in the inbox (A-13, C-17).
9. Next up is computed again on the student's next read, so the finished card is gone and new cards follow the new mastery (A-09).
10. The class heatmap reads the new progress. The cell changes colour, and when at least 40% of the class, and at least three students, is Struggling on one subtopic, a "Reteach?" marker appears (B-13, A-12).
11. The teacher acts on the heatmap (sets work, pins a focus point or sets a level) and the loop starts again at step 2.

The model's formulas are in [04-learning-model.md](04-learning-model.md), XP and boards in [05-gamification.md](05-gamification.md), and the event payloads in [08-api-and-events.md](08-api-and-events.md).

## 5. Principles

### Faith fit

- Quran text comes only from the Tanzil file, by surah and ayah, unchanged. Nobody types or generates it, AI agents included. Gaps and shuffles happen at render time (D-36). Quran text never sits on a game tile or under confetti, and the distractors in a Quran question are real words from the same file (domain.md section 5).
- Content that differs by madhhab carries a tradition tag; untagged content is the neutral core. Demo fiqh says "pray as your teacher shows you" where traditions differ (D-10). Practices that divide communities stay out of the seed, and so does Shia content (domain.md sections 2 and 5).
- Every content item has a review status, and students see approved items only (D-35).
- Avatars, badges, confetti and animations use geometric shapes, lanterns, books, pens, plants, stars and moon phases, never people or animals (D-33).
- Sound is off by default, and the app plays no music (D-33).
- The weekly board is called "Race to Good", from Quran 2:148, "So race to [all that is] good" (Sahih International). Under it, a default line that the teacher can edit says "We learn to please Allah, not to beat each other." (B-17).
- Hifz has no board (D-29). The app never logs prayers, because that records religious practice and invites showing off (domain.md section 4).
- The Prophet Muhammad ﷺ, other prophets and Companions are named with their honorifics, set once on the curriculum node and added by the UI (D-85).
- The madrasah sets its own terms and moon-dependent dates (D-37).

### Children's data and safeguarding

The madrasah is the controller and Sabaq its processor. The ICO's [edtech guidance](https://ico.org.uk/for-organisations/uk-gdpr-guidance-and-resources/childrens-information/childrens-code-guidance-and-resources/the-children-s-code-and-education-technologies-edtech/) (updated 30 May 2023) says the [Children's code](https://ico.org.uk/for-organisations/uk-gdpr-guidance-and-resources/childrens-information/childrens-code-guidance-and-resources/age-appropriate-design-a-code-of-practice-for-online-services/) may not bind a provider that only follows a school's instructions. Sabaq takes the code as its design standard anyway, because every student is a child and meeting it costs little:

| Code standard | What it means in Sabaq |
|---|---|
| Data minimisation | A student record holds a display name (a first name and initial, or a nickname the teacher approves), a username, an age band and an avatar tile from a fixed set. It holds no email, photo, date of birth or gender (D-25, D-67). |
| Default settings | High privacy by default. Boards show display name, tile, level and weekly XP only; no board shows mastery, stars, marks or the Struggling flag (D-07). Web Push is off until a teacher turns it on. |
| Profiling | Next up and focus points are profiling. They stay on because they are the service, they explain themselves (a why line on every card, a trace for staff), and a teacher can override them (A-16). The model never sets a grade alone. |
| Nudge techniques | The app sends no streak-loss messages, countdowns or "someone overtook you" alerts. Streaks have grace passes, and boards never show the bottom (D-06). |
| Data sharing and detrimental use | Child data is never used for analytics, advertising or product improvement. Fonts are self-hosted and the app makes no third-party requests, which would expose a child's IP address. |
| Parental controls | There is no parent login (D-26); the termly report goes home on paper (B-20). |

Safeguarding follows D-34: no messages between students, no private chat, feedback attached to the work, teachers limited to their classes, and every staff view of a student's curriculum written to the audit log (D-77). Students sign in with a PIN that a teacher sets, and nobody signs up alone (D-24). A recording lasts 60 seconds at most, reaches only the class's teachers and is deleted after 60 days (D-08).

Religion is special category data under UK GDPR Article 9. Before a real school uses Sabaq, write a data protection impact assessment, read the DfE [code of practice for out-of-school settings](https://www.gov.uk/government/publications/keeping-children-safe-in-out-of-school-settings-code-of-practice) and take advice on whether the code binds (domain.md section 7). OQ-3 asks whether to add a "Tell my teacher" button.

### An explainable model

- The model uses no machine learning and no language model (D-27). Mastery is replayed from stored evidence with fixed parameters from a config file, so a re-mark is safe and every number can be rebuilt.
- Every number has a trace: "Why this number?" shows the last eight steps behind a subtopic's mastery (B-13, B-15).
- Next up uses six fixed tiers and fixed why lines. Students never see the word "Struggling", and the starting prior is never shown (A-09).
- A teacher can set a level, void evidence or exempt a subtopic, with a reason that goes to the audit log (A-16). Overrides never remove earned XP.
- In Recite subjects, only a teacher's listening result moves mastery (D-28).

### Effort over rank

- Boards rank capped effort XP. Stars show mastery privately and never appear on a board (D-07).
- Students see the top 10 and their own row with the two rows above it, never the bottom (D-06).
- Each class has a board mode, and a class with a student under 8 starts at goal only (D-31).
- A class goal sits beside every board, because a meta-analysis of gamification suggests that mixing competition with cooperation helps (learning-design.md section 2.1).
- The term board counts the best two thirds of a term's weeks (8 of 12) and Most improved rewards progress, so a student who was away or finds the work hard can still lead ([05-gamification.md](05-gamification.md)).
- The app gives no prizes for rank (D-32). A teacher can hide a student, and a student can leave the boards (B-17, C-18).

## 6. Scope

Lane A is the platform and learning model, lane B the teacher app, lane C the student app and gamification (D-04). P0 is the demo loop, P1 completes the demo, P2 adds depth and P3 is stretch. A ticket may split a feature; no feature is dropped.

| Id | Feature | Lane | Priority |
|---|---|---|---|
| A-01 | Repo and local stack: Docker Compose, Supabase local, one Next.js app, Makefile, .env.example | A | P0 |
| A-02 | Auth and roles: Supabase Auth, staff and student login, JWT with schoolId and role, lockout | A | P0 |
| A-03 | Tenant and class scope, with architecture tests | A | P0 |
| A-04 | API contract: shared TypeScript types, stub Route Handlers | A | P0 |
| A-05 | Events and worker: Pub/Sub sender and receiver, idempotent consumers | A | P0 |
| A-06 | Seed mode: the demo madrasah with 3 weeks of past evidence | A | P0 |
| A-07 | Auto-marking of objective questions at hand-in | A | P0 |
| A-08 | Evidence and mastery: replay calculator, status bands, Struggling flag, roll-up | A | P0 |
| A-09 | Next up: six tiers, why lines, five cards, computed on read | A | P0 |
| A-10 | Practice sets for Next up cards | A | P1 |
| A-11 | Review boxes and the nightly tick | A | P1 |
| A-12 | Focus points, including the class focus point ("Reteach?") | A | P1 |
| A-13 | Notifications: in-app store in Supabase, live push, Mailpit email | A | P1 |
| A-14 | Live hub for boards and notifications | A | P1 |
| A-15 | HTTPS on the local network (mkcert) and PWA install | A | P1 |
| A-16 | Teacher overrides with an audit log | A | P2 |
| A-17 | Cold start: placement and a diagnostic quiz | A | P2 |
| A-18 | Recording storage, playback and deletion after 60 days | A | P1 |
| A-19 | Web Push for the installed PWA | A | P3 |
| A-20 | CLAUDE.md and a project skill, written in the first hour | A | P0 |
| B-01 | Teacher shell | B | P0 |
| B-02 | Classes and students | B | P0 |
| B-03 | School set-up for the head | B | P1 |
| B-04 | Curriculum tree | B | P1 (the seed provides the tree for P0) |
| B-05 | Class scheme | B | P0 for the class, P1 for one student |
| B-06 | Question bank | B | P0 for multiple choice, true or false and short answer; P1 for the other types |
| B-07 | Lessons | B | P1 |
| B-08 | Content review status | B | P2 |
| B-09 | Assessment builder | B | P0 |
| B-10 | Set work | B | P0 |
| B-11 | Marking queue | B | P0 |
| B-12 | Recitation marking | B | P1 |
| B-13 | Class heatmap | B | P0 |
| B-14 | Classes heatmap | B | P1 |
| B-15 | A student's curriculum for teachers | B | P0 view, P1 actions |
| B-16 | Teacher dashboard | B | P1 |
| B-17 | Board settings | B | P1 |
| B-18 | Attendance | B | P2 |
| B-19 | Paper exam results | B | P2 |
| B-20 | Printable termly report for parents | B | P3 |
| B-21 | Create a school | B | P3 |
| C-01 | Student shell and PWA, with student login | C | P0 |
| C-02 | Home | C | P0 Next up; P1 level ring, streak chain and class goal |
| C-03 | Do work: the player and the result screen | C | P0 |
| C-04 | Exams | C | P1 |
| C-05 | Recitation recorder | C | P1 |
| C-06 | My curriculum | C | P0 |
| C-07 | My work and schedule | C | P0 due and done; P1 agenda; P2 plan my week |
| C-08 | Progress | C | P1 |
| C-09 | XP, levels and stars engine in the worker | C | P0 |
| C-10 | Race to Good, the weekly class board | C | P0 |
| C-11 | Term board, Most improved and the School race | C | P1 |
| C-12 | Class goal mosaic | C | P1 |
| C-13 | Achievements | C | P1 |
| C-14 | Streaks | C | P1 |
| C-15 | Class screen | C | P1 |
| C-16 | Live board updates | C | P1 |
| C-17 | Notifications inbox | C | P1 |
| C-18 | Settings | C | P2 |
| C-19 | Young learner mode for band A | C | P3 |
| X-01 | Demo: script, story in the seed, reset command, two rehearsals | All | P0 on day 3 |

Out of scope:

| Item | Why |
|---|---|
| Parent login and parent messages | D-26. The printable report (B-20) is the parent channel. |
| Fees, payments and billing | Existing products cover them, and they are not the gap. |
| AI of any kind, speech recognition included | The owner asked for a calculation-based model; a teacher marks recitation (D-28). |
| Cloud hosting, deployments and a marketing site | The owner's brief: local only (D-20, D-38). |
| Messaging and comments | D-34. |
| Quran translations | D-73. |
| Prayer logging | It records religious practice and invites showing off (domain.md section 4). |
| A hifz board | D-29. |
| Prizes for rank | D-32. |
| Offline work and native apps | The PWA caches the app shell only and keeps no work on the device ([03-student-app.md](03-student-app.md#pwa-rules)). |
| Staff password reset | D-76. |
| A dark theme and UI languages other than English | D-74. |

## 7. Glossary

These words are used exactly, in prose, UI copy and code names.

| Term | Meaning |
|---|---|
| School | One madrasah, the tenant. Every tenant row carries `schoolId`. |
| Head, teacher, student, staff | Users with the `SchoolAdmin`, `Teacher` and `Student` roles. Staff means heads and teachers. |
| Term, break week | A block of weeks the school sets; a week with no classes inside a term. |
| Class | A group of students with one or more teachers, a level, an optional audience label (boys, girls, mixed) and weekly class sessions. |
| Class session | One weekly slot of a class, for example Monday 17:00 to 18:30. Attendance is marked per class session and date. |
| Age band | A (5 to 7), B (8 to 10), C (11 to 13), D (14 to 16). |
| Subject, topic, subtopic | The curriculum tree. |
| Tag | A subtopic id on a lesson or a question. The model, the heatmap and the curriculum read the same tags. |
| Subject kind | Recite (Qaida to Quran, Tajweed, Hifz: only listening results move mastery) or Understand (all other subjects: marked work moves mastery). |
| Tradition tag | An optional label on content for madhhab or school differences. Untagged content is the neutral core. |
| Teacher-led subtopic | A subtopic hidden from students until a teacher sets work on it (D-68). |
| Class scheme | The subtopics a teacher opened for a class. |
| Student exception | One subtopic a teacher opened or locked for one student, against the class scheme. |
| Lesson | A teaching resource (text, Arabic terms, Quran references by surah and ayah, links) tagged with subtopics. |
| Question | One item in the school's question bank, tagged with one to three subtopics, with a type and a difficulty (easy, medium, hard). |
| Question types | Multiple choice, true or false, matching, ordering, fill the gap, short answer (the teacher marks it), recitation (the student records audio and the teacher marks it), teacher check (the teacher marks something seen in class). |
| Assessment | A named set of questions with a kind: homework, exam, practice or diagnostic. |
| Assignment, set work | An assessment set to a class or chosen students with an open date and a due date. To set work is to create an assignment. |
| Submission | One student's answers to one assignment. Status: not started, in progress, handed in, marked, returned. |
| Practice set | Up to five approved questions on one subtopic that the app picks for a Next up card (a recording task for a Recite subtopic, D-58). It makes a practice submission. |
| Recitation mark | A teacher's listening result for one student: portion, part, rating 1 to 5, five mistake counts, the Tajweed rubric of four criteria and a note, from class or from a recording. |
| Part | New lesson (sabaq), recent revision (sabqi) or old revision (manzil). |
| Hifz plan | A student's hifz amounts: unit, new lesson size, recent revision window and old revision cycle (D-71). |
| Recording | A student's audio of up to 60 seconds for a recitation question, deleted after 60 days. |
| Evidence event | One record per submission (or recitation mark, placement or override) per subtopic. It feeds the model. |
| Mastery, confidence | 0 to 100, and 0 to 1, per student per subtopic. |
| Status band | Not started, Learning, Practising, Secure, Mastered. Students see the child words "Not started", "Getting going", "Practising", "Got it", "Mastered". |
| Struggling | A flag on a subtopic. Only staff see the word. |
| Subtopic, topic, subject progress | The model's stored results for each student. |
| Next up | The student's ordered list of cards, five shown. Card kinds in tier order: Due work, Focus point, Practise, Review, Build up, New. Each card has a why line. |
| Focus point | A subtopic marked for extra attention for one student or a whole class, made by a rule or by a teacher. A teacher can pin it. |
| Curriculum | The student's own view of their subjects, topics and subtopics, with stars, status, focus points, upcoming work and Next up. Only the student, the class's teachers and the head see it. |
| Heatmap, classes heatmap | A grid of mastery for a class (students by subjects, then topics, then subtopics), and a grid of classes by subjects and topics. |
| Placement | A teacher's starting level for a student in one subject: Beginner, Some knowledge, Confident. |
| XP, board XP, level | Points for effort; the XP that counts on boards (capped at 600 a week); a level from total XP. |
| Stars | 0 to 3 per subtopic (Practising 1, Secure 2, Mastered 3), rolled up to topics and subjects. A star shows the best band ever reached and dims when the work is stale. |
| Achievement | A badge earned by a rule, in tiers bronze, silver and gold. |
| Streak, grace pass | Weeks in a row with enough activity; a pass that covers a missed week. |
| Board | A leaderboard. "Race to Good" is the weekly class board; the others are the term board, Most improved and the School race. |
| Board mode | Per class: goal only, kind or full. |
| Class goal | A weekly XP target for the whole class, shown as a mosaic of 36 tiles. |
| Class screen | The full-screen board view for a projector. |
| Notification | An in-app message to one user, also pushed live. |

## 8. Decisions log

Source "Owner" means the owner's answer on 27 November 2026. "Research" means a default the main session took from the named report, which the team can change. "Spec" means a default set in this spec, detailed in the file named, which the team can change.

| Id | Decision | Source |
|---|---|---|
| D-01 | Product name Sabaq, a working name. The word is also the hifz term for the new lesson, so hifz records say "new lesson (sabaq)". | Owner |
| D-02 | Students are children and teens aged 5 to 16 at a UK evening or weekend madrasah, with classes 2 to 5 times a week after school and at weekends. | Owner |
| D-03 | A 3-day hackathon by three developers who use AI coding agents heavily. Tickets cover everything in priority order, and the team aims to build them all. | Owner |
| D-04 | All three developers are full-stack, so lanes are by feature: A platform and learning model, B teacher app, C student app and gamification. Each person builds the backend and the frontend of their lane. | Owner |
| D-05 | Tickets are Markdown files in the folder with one BOARD.md; there is no ticket tool. The team spec is Markdown in the folder. | Owner |
| D-06 | Every class has boards, and the madrasah can switch on a school board (on in the demo). Students see the top 10 and their own row with the two rows above it, never the bottom of the list. Teachers see the full list and can hide a student. | Owner |
| D-07 | The main board ranks effort XP, with daily and weekly caps. Stars show mastery separately and never appear on a board. | Owner |
| D-08 | Recitation recording is in, with limits: up to 60 seconds, visible only to the class's teachers, deleted after 60 days, marked with a short Tajweed rubric of four criteria. | Owner |
| D-09 | The teacher opens subtopics for the whole class, and can open or lock one subtopic for one student. | Owner |
| D-10 | Fiqh and salah duas use a neutral core with tradition tags. Demo content covers only the steps all traditions share and says "pray as your teacher shows you" for the rest. | Owner |
| D-11 | One Next.js app, with a /student area and a /teacher area, and one PWA manifest. Route Handlers in the same app are the API. | Owner, 28 November 2026 |
| D-12 | Notifications use the event pattern without Novu: an event, then the worker, then the channels. In-app notifications live in Supabase and are pushed over Server-Sent Events; email goes to Mailpit; Web Push is the last ticket and optional. | Owner, 28 November 2026 |
| D-13 | The PDF is a team briefing of about eight pages (what we build and why, the core loop, the architecture and the plan), with diagrams and no screen mockups. | Owner |
| D-14 | The owner ordered no extras now (CLAUDE.md or skill files, screen mockups, demo data files, a starter repo). Tickets may give these jobs to the team during the hackathon. | Owner |
| D-20 | Next.js for the UI and the API. Supabase local for Postgres and Storage. The Google Pub/Sub emulator, with the worker, scheduler and seed as Node scripts in the same repo. Local only; no cloud. | Owner, 28 November 2026. Research: stack.md |
| D-21 | Supabase Postgres replaces MongoDB. Search uses Postgres full text. Recordings use Supabase Storage. Embedded children that never live alone are jsonb. | Owner, 28 November 2026. Research: stack.md |
| D-22 | Every query filters by schoolId, as BlueWave filters by BusinessId. Global reference data (the Quran text) has no schoolId. One scope step limits a teacher to their own classes; the head sees every class. | Research: stack.md |
| D-23 | Supabase Auth, started with the local stack. Roles: SchoolAdmin, Teacher, Student, stored in app_metadata with schoolId. Students sign in with school code, username and PIN. There is no second issuer. | Owner, 28 November 2026. Research: stack.md |
| D-24 | Student login: school code, username and a 4-digit PIN that the teacher sets. No email and no self sign-up. Lockout after five wrong tries; the teacher resets it. A picture password for ages 5 to 7 is a stretch item. | Research: domain.md, stack.md |
| D-25 | Student data is minimal: no email, photo or date of birth. Store an age band: A 5 to 7, B 8 to 10, C 11 to 13, D 14 to 16. The display name is a first name and an initial, or a nickname the teacher approves. | Research: domain.md |
| D-26 | Product roles: head (SchoolAdmin), teacher, student. Parents get no login. A printable termly report for parents is a stretch item. | Research: domain.md |
| D-27 | The adaptive model is learning-design.md Part 1: evidence events, mastery 0 to 100 replayed from evidence, five status bands, a Struggling flag, Leitner review boxes, Next up with six tiers and fixed why lines, focus points, teacher overrides and a cold start by placement. | Research: learning-design.md |
| D-28 | Progress in Qaida reading, Tajweed and Hifz moves only on a teacher's listening result (in class or from a recording). All other subjects move on marked quizzes, homework and exams. | Research: domain.md |
| D-29 | Hifz records: new lesson (sabaq), recent revision (sabqi) and old revision (manzil), with an amount for each student and five mistake counts. Hifz has no leaderboard. | Research: domain.md |
| D-30 | Gamification is learning-design.md Part 2: capped effort XP, levels, stars that never go down (a stale star dims and makes a review card), weekly streaks with two grace passes a term, 34 achievements, and the main board title "Race to Good". | Research: learning-design.md |
| D-31 | Each class has a board mode: goal only, kind (the top 10 view) or full. A class whose youngest student is under 8 starts in goal only. The teacher can change the mode. | Research: learning-design.md |
| D-32 | No prizes for rank in the app. Recognition stays inside the app. | Research: learning-design.md |
| D-33 | No images of people or animals in avatars, badges, confetti or animations. Sound is off by default. The app follows the device's reduced-motion setting and has a motion setting: Auto, Calm, Full. | Research: domain.md, learning-design.md |
| D-34 | No messages between students and no private chat between a teacher and a student. Teacher feedback sits on the piece of work. Teachers see only their classes; the head sees all. | Research: domain.md |
| D-35 | Content has a review status: draft, reviewed, approved. Students see approved items only. Demo content carries "Demo content, not yet reviewed by a scholar". | Research: domain.md |
| D-36 | Quran text comes from the Tanzil Uthmani text (CC BY 3.0, no changes allowed), loaded by surah and ayah, with a Tanzil credit in the app footer. Fonts: Amiri Quran for ayat and Noto Naskh Arabic for other Arabic, both self-hosted. Gaps and shuffles happen at render time; the stored text never changes. | Research: domain.md |
| D-37 | The madrasah sets its terms and the moon-dependent dates (Ramadan, Eid). The app never hard-codes them. | Research: domain.md |
| D-38 | The demo runs the student app on a real phone on the local network with a trusted local certificate (mkcert), and the teacher app on a laptop. During the build, infrastructure runs in Docker and the apps run on the host with hot reload. | Research: stack.md |
| D-39 | Frontend and API libraries: Next.js, React 19, Tailwind CSS 4, TanStack Query 5, Motion, canvas-confetti, Recharts, @serwist/next, and shared TypeScript types in the same app. The heatmap is a CSS grid built by hand. Exact versions are in stack.md section 3. | Owner, 28 November 2026. Research: stack.md |
| D-40 | Tenancy and the event worker follow the earlier patterns. Auth, the database and the runtime are Next.js and Supabase. Whether the team may do set-up before day 1 depends on OQ-1. | Owner, 28 November 2026. Research: stack.md |
| D-50 | A student belongs to one class at a time. Boards, the class goal, the class scheme and curriculum visibility all hang off that class; a class with several teachers covers subject teaching. The head moves a student between classes. | Spec (02, B-02) |
| D-51 | Frontend routes live under /student and /teacher as the screen maps in 02 and 03 give them. Students sign in at /student/login and staff at /login, as 06 sets. The installed PWA starts at /student. | Spec (02, 03) |
| D-52 | Teachers add topics, subtopics and teaching notes; only the head archives nodes and changes prerequisites and subject kind. | Spec (02, B-04) |
| D-53 | The head can do everything a teacher can, in every class, except play recordings of a class the head does not teach (D-08). See OQ-4. | Spec (02) |
| D-54 | Marks count from return. "Return to student" makes marks final and raises `SubmissionMarked`; evidence, XP and stars follow. Auto-marked work returns at hand-in. "Save for later" leaves a submission at marked, and the student sees "Handed in" until it is returned. | Spec (02, B-11) |
| D-55 | Homework and practice show the right answers at hand-in. An exam shows them only after a teacher returns it, through the assessment's `showAnswers` setting (07). | Spec (03, C-03) |
| D-56 | A question or lesson used in handed-in work is read-only, with "Make a copy". Only unused items can be deleted; used ones are archived. | Spec (02, B-06) |
| D-57 | Until B-08 ships, new questions and lessons save as approved. From B-08, they save as draft; any staff member except the author marks an item reviewed, and the head approves it. Set work refuses unapproved questions. Editing the student-facing text of an approved item returns it to draft. | Spec (02, B-08) |
| D-58 | A practice set holds three to five approved, auto-marked questions. A Recite subtopic offers its approved recitation question as a recording task, which a teacher marks. A card with neither shows no button. This follows 04 (LM-15). | Spec (03, A-10) |
| D-59 | Students in bands C and D see a mastery number (0 to 100) on subtopic detail and Progress. Bands A and B see stars and band words only. Not started never shows a number. | Spec (03, C-06) |
| D-60 | A lockout sends the class's teachers an in-app notification and a Mailpit email asking for a PIN reset. A reset emails a notice without the PIN to the staff member who reset it and to the head (08). The new PIN shows once on screen, with a printable sign-in card. | Spec (02, B-02) |
| D-61 | The school code (4 to 8 capital letters or digits) and student usernames (3 to 20 lowercase letters or digits) are fixed once in use, because the API builds the Auth email `{schoolCode}.{username}@students.sabaq.local` from them. | Spec (02, B-02, B-03) |
| D-62 | An exam can be marked "Done on paper". It then holds subtopics with maximum marks in place of questions, and B-19 enters the results. | Spec (02, B-09, B-19) |
| D-63 | "Quick set" builds a homework of up to five approved questions on one subtopic, easiest first, for the teacher to edit before setting it. | Spec (02, B-10) |
| D-64 | A student whom a teacher hid or tagged away sees the board without their row, and a card with their own weekly XP, with no message about hiding. | Spec (03, C-10) |
| D-65 | The class screen shows a class goal chain (one tile per week of the term, lit when the class reached its goal) in place of individual streaks. | Spec (03, C-15) |
| D-66 | Motion and "Show me on the boards" are stored per student in `studentStats`; sound is stored per device, so a choice made at home never makes a phone sound in class. | Spec (03, C-18) |
| D-67 | Each student gets a geometric avatar tile at creation and can pick another from a fixed set of 24 in Settings. Students upload nothing. | Spec (03, C-18) |
| D-68 | A subtopic can be teacher-led (domain flag T, for example ghusl). It stays out of a student's curriculum and Next up until a teacher sets work on it for that student. | Spec (02, B-04) |
| D-69 | Attendance has three states: Present, Absent, Excused. An excused absence freezes the streak. Staff can change attendance for 7 days. | Spec (02, B-18) |
| D-70 | Recitation labels: rating 5 Excellent, 4 Very good, 3 Good, 2 Needs practice, 1 Repeat. Mistakes: clear mistake (lahn jali), tajweed slip (lahn khafi), stumble, prompt (luqma), forgotten. Rubric: accuracy, articulation, rules applied, fluency and stops, each 1 to 4. | Spec (02, B-12) |
| D-71 | The hifz plan unit defaults to lines for bands A and B and pages for bands C and D (domain.md suggests lines for ages 5 to 9). | Spec (02, B-12) |
| D-72 | A lesson link must use https and opens after the notice "This opens a website outside Sabaq." | Spec (02, B-07) |
| D-73 | No Quran translation in the hackathon build: Tanzil's translations allow non-commercial use only and name no licence. Teachers write meanings in lessons. | Spec (01) |
| D-74 | Both apps use UK English and a light theme only. Arabic appears in content, never as a UI language. | Spec (02, 03) |
| D-75 | The teacher app supports widths from 768 px. Its in-class recitation screen also works from 360 px, so a teacher can mark from a phone. | Spec (02, B-12) |
| D-76 | Staff password reset is out of scope. The head resends an invite, which lets the staff member set a new password. | Spec (02, B-03) |
| D-77 | Every staff view of a student's curriculum writes an audit entry. The head reads the audit log in School set-up. | Spec (02, B-15, A-16) |
| D-78 | Teachers give the Helper award in one tap from the student page, as 05 sets, and from the full board in Board settings, at most twice a week per student. | Spec (02, B-15, B-17) |
| D-79 | The server times an exam: the deadline is the student's start plus the time limit, a start is allowed until the due date, and at the deadline the server hands in the saved answers. | Spec (03, C-04) |
| D-80 | Matching, ordering and fill the gap give partial credit: each right pair, position or gap earns an equal share of the question's marks. | Spec (02, B-06) |
| D-81 | Closing a subtopic in the class scheme asks for confirmation and never deletes a result. A closed subtopic gets no New card; 04 (LM-08) sets the rest. | Spec (02, B-05) |
| D-82 | Homework is handed in once. For another go, a teacher sets the work again, which counts as a repeat attempt. | Spec (03, C-03) |
| D-83 | Class sessions, due dates, board weeks and the nightly tick use the Europe/London time zone. | Spec (02, B-03) |
| D-84 | A staff member's display name is the name students see (for example "Ustadha Huda") on focus point cards, feedback and notifications. | Spec (02, B-03) |
| D-85 | Curriculum nodes that name a prophet or a Companion carry an honorific, and the UI adds it after the name. | Spec (02, B-04) |
| D-86 | Achievements show to the student and to staff only, never on a board. | Spec (03, C-13) |

## 9. Open questions

| Id | Question | Reason |
|---|---|---|
| OQ-1 | What is the hackathon's rule on code written before the event? | It decides whether the team may do any set-up before day 1 (D-40). |
| OQ-2 | Which phone runs the demo, iPhone or Android? | An iPhone needs the mkcert root certificate installed as a profile, and iOS installs a PWA only from Safari (A-15). |
| OQ-3 | Should the student app have a "Tell my teacher" button that sends a fixed alert, with no free text, to the class's teachers and the head? | Research recommends a visible button for safeguarding (domain.md section 7), and D-34 rules out private chat. Nothing is built until the owner answers. |
| OQ-4 | Should the head be able to play recordings of a class the head does not teach, for safeguarding review? | D-08 limits recordings to the class's teachers, so D-53 blocks the head today. |
