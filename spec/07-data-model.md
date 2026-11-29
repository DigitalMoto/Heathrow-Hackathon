# Data model

Every Supabase table, with its fields, indexes and the process that writes it, plus the two JSON config files and the seed. Postgres columns are snake_case; the names below are the camelCase names the repository exposes. The conventions the code follows are in [06-architecture.md](06-architecture.md). The routes that read and write these records are in [08-api-and-events.md](08-api-and-events.md). Where the learning model or the XP rules explain a field, the link goes to [04-learning-model.md](04-learning-model.md) or [05-gamification.md](05-gamification.md).

## Conventions

- Ids are strings: lowercase hyphenated UUIDs. `id` is the row's primary key. For `staff` and `students` it is the Supabase Auth user id (D-23).
- Every tenant row carries `schoolId` (D-22). `schools` carries `schoolId` equal to its `id`, so generic code treats it like the rest. `quranAyahs` has none.
- Every row also has `createdAt`, `updatedAt` and `version`. The tables below leave these four out. `version` goes up by one on every `change` and gives the optimistic lock.
- Instants are UTC timestamps. A calendar date with no time is a `day`: a `YYYY-MM-DD` string in the school's time zone. A week starts on Monday, and `weekStart` is that Monday as a `day`.
- Enums are strings in camelCase (`handedIn`, `newLesson`), stored as `text`. The one exception is `Role`, which equals the Auth role name: `SchoolAdmin`, `Teacher`, `Student`.
- Every index starts with `schoolId`, except where the table says otherwise. A sparse index is a partial index (`where` the column is not null).
- References are id strings. A child that never lives alone is `jsonb` (class sessions, submission items). Everything else is its own table.
- Writers: `api` is the Next.js Route Handlers. `worker`, `scheduler` and `seed` are the Node scripts. A row with two writers changes through `change`, so a clash retries.

Types used below: `string`, `int`, `double`, `bool`, `date`, `day`, `enum`, `object`, and `[]` for lists.

## Schools, people and classes

### schools

The tenant. Written by `api` (`CreateSchool`, `UpdateSchool`) and `seed`.

| Name | Type | Notes |
|---|---|---|
| `name` | string | |
| `code` | string | The school code students type. Lowercase letters, digits and hyphens, 3 to 20 characters. Read-only after creation. |
| `timeZone` | string | IANA name, default `Europe/London`. Weeks, boards and the nightly tick run in this zone. |
| `isSchoolBoardOn` | bool | The school board switch (D-06). |
| `defaultTraditionTag` | enum | `any`, `hanafi`, `shafii`, `maliki`, `hanbali`. |
| `isDemo` | bool | Shows the fictional marker and the demo-content note. |

Indexes: unique `{code}`. This is the one index without `schoolId`, because login looks the school up before the tenant is known.

### terms

Written by `api`, `seed`. The school sets every date here (D-37). Nothing about Ramadan or Eid is hard-coded.

| Name | Type | Notes |
|---|---|---|
| `name` | string | For example "Autumn term". |
| `startsOn`, `endsOn` | day | Terms in one school do not overlap. |
| `breakWeeks` | day[] | Mondays of weeks with no classes. Boards and streaks skip them. |
| `specialDates` | object[] | `{label, startsOn, endsOn}`, such as an Eid break. Shown on the student agenda only. |

Indexes: `{schoolId, startsOn}`.

### staff

Heads and teachers. Written by `api`, `seed`.

| Name | Type | Notes |
|---|---|---|
| `email` | string | Lowercase. |
| `displayName` | string | |
| `role` | enum | `Teacher` or `SchoolAdmin`. |
| `status` | enum | `invited`, `active`, `deactivated`. |
| `invitedAt`, `acceptedAt` | date | |
| `pushSubscriptions` | object[] | Web Push endpoints (A-19). |

Indexes: unique `{schoolId, email}`.

### students

No email, photo or date of birth (D-25). Written by `api`, `seed`.

| Name | Type | Notes |
|---|---|---|
| `username` | string | Lowercase, unique in the school. The Auth email is `{schoolCode}.{username}@students.sabaq.local` and is never sent. |
| `displayName` | string | A first name and an initial, or a nickname a teacher approved. |
| `isNicknameApproved` | bool | |
| `ageBand` | enum | `A`, `B`, `C`, `D` for 5 to 7, 8 to 10, 11 to 13, 14 to 16. |
| `status` | enum | `active`, `archived`. |
| `pinLock` | object | `{failedTries: int, isLocked: bool, lockedAt: date?}`. Cleared by a PIN reset. |
| `hifzPlan` | object | `{unit: lines or pages, newLessonSize, recentRevisionWindow, oldRevisionCycle}`, all ints (D-29). |
| `placements` | object[] | `{subjectId, level: beginner, someKnowledge or confident, setById, setAt}` (A-17). |
| `isPushAllowed` | bool | Default false. A teacher switches it on. |

Indexes: unique `{schoolId, username}`.

### classes

Class sessions are embedded. Written by `api`, `seed`.

| Name | Type | Notes |
|---|---|---|
| `name` | string | |
| `level` | string | A label such as "Qaida" or "Year 5". |
| `audienceLabel` | enum | `boys`, `girls`, `mixed`. Cards never show gender. |
| `teacherIds` | string[] | One or more staff ids. |
| `studentIds` | string[] | The roster. A student can be on several classes. |
| `sessions` | object[] | `{id, dayOfWeek: 1 to 7 from Monday, startsAt: "17:00", endsAt: "18:30", room?}`. |
| `isArchived` | bool | |

Indexes: multikey `{schoolId, teacherIds}` and `{schoolId, studentIds}`.

### attendance

One row per class session and date (B-18). Written by `api`, `seed`.

| Name | Type | Notes |
|---|---|---|
| `classId`, `sessionId` | string | |
| `date` | day | |
| `entries` | object[] | `{studentId, state: present, absent or excused}`. |
| `markedById` | string | |

Indexes: unique `{schoolId, classId, sessionId, date}`.

## Curriculum, lessons and questions

### subjects, topics, subtopics

The curriculum tree. A tag is a subtopic id. Written by `api` (B-04) and `seed`. Names are English with a plain transliteration. `arabicName` is optional and only holds common terms from the research, never text typed from memory.

| Collection | Fields |
|---|---|
| `subjects` | `slug`, `name`, `arabicName?`, `kind` (`recite` or `understand`), `order` int, `traditionTag` enum (null is the neutral core), `notes?` (school teaching detail), `isArchived` |
| `topics` | `subjectId`, `slug`, `name`, `order`, `bandHint` string[] (`A` to `D`), `notes?` |
| `subtopics` | `topicId`, `subjectId`, `slug`, `name`, `order`, `importance` int 1 to 5 (default 3), `prerequisiteIds` string[], `hasContent` bool, `traditionTag`, `bandHint`, `notes?` (shown on the student subtopic screen) |

- `hasContent` is true when an approved lesson or question carries the tag, or after the first recitation mark. `RefreshSubtopicContent` sets it after any review-status change.
- A subtopic is never deleted once evidence points at it. It is archived through its subject.
- Indexes: unique `{schoolId, slug}` on subjects; `{schoolId, subjectId, order}` on topics; `{schoolId, topicId, order}` and `{schoolId, subjectId}` on subtopics.

### lessons

A teaching resource (B-07). Written by `api`, `seed`.

| Name | Type | Notes |
|---|---|---|
| `title`, `body` | string | `body` is plain text with blank-line paragraphs. |
| `terms` | object[] | `{arabic, transliteration, meaning}`. On touch the meaning opens in a bottom sheet. |
| `quranRefs` | object[] | `{surah, fromAyah, toAyah}`. The text is read from `quranAyahs` at render time. |
| `links` | object[] | `{label, url}`. |
| `subtopicIds` | string[] | 1 to 3 tags. |
| `traditionTag` | enum | |
| `reviewStatus` | enum | `draft`, `reviewed`, `approved` (D-35). Students see `approved` only. |
| `reviewedById`, `reviewedAt` | string, date | |
| `createdById`, `isDemoContent` | string, bool | `isDemoContent` shows "Demo content, not yet reviewed by a scholar". |

Indexes: multikey `{schoolId, subtopicIds}`; `{schoolId, reviewStatus}`; text `{schoolId, title, body}` with `default_language: "none"`, so there is no stemming and no stop words.

### questions

The school's question bank (B-06). Written by `api`, `seed`.

| Name | Type | Notes |
|---|---|---|
| `type` | enum | `multipleChoice`, `trueFalse`, `matching`, `ordering`, `fillGap`, `shortAnswer`, `recitation`, `teacherCheck`. |
| `prompt` | string | |
| `content` | object | Shape by type, below. |
| `explanation` | string? | Shown on the result screen. |
| `subtopicIds` | string[] | 1 to 3 tags. |
| `difficulty` | enum | `easy`, `medium`, `hard`. |
| `marks` | int | Default 1. |
| `quranRef` | object? | `{surah, ayah}`, for the reference picker. |
| `traditionTag`, `reviewStatus`, `reviewedById`, `reviewedAt`, `createdById`, `isDemoContent`, `isArchived` | | As in `lessons`. |

Indexes: multikey `{schoolId, subtopicIds, reviewStatus}`; `{schoolId, type}`; text `{schoolId, prompt}`.

| `type` | `content` |
|---|---|
| `multipleChoice` | `{options: [{id, text}], correctOptionIds: string[]}` |
| `trueFalse` | `{correct: bool}` |
| `matching` | `{pairs: [{id, left, right}]}`, shuffled at render. |
| `ordering` | `{items: [{id, text}]}` stored in the correct order, shuffled at render. |
| `fillGap` | `{template, wordBank: string[], answers: string[]}`, or `{quranGap: {surah, ayah, hiddenWordIndexes: int[]}}`. For an ayah the word list comes from `quranAyahs` and the gaps are masked at render. The stored text never changes (D-36). |
| `shortAnswer` | `{modelAnswer, markingNote}`. A teacher marks it. |
| `recitation` | `{portion: {kind: ayahRange, qaidaPage or text, surah?, fromAyah?, toAyah?, qaidaPage?}, maxSeconds: 60}` |
| `teacherCheck` | `{steps: [{id, text}]}`. The teacher ticks each step seen in class. |

## Work, marks and recordings

### assessments

A named set of questions (B-09). Written by `api`, `seed`.

| Name | Type | Notes |
|---|---|---|
| `title` | string | |
| `kind` | enum | `homework`, `exam`, `practice`, `diagnostic`. |
| `items` | object[] | `{questionId, marks}` in order. |
| `timeLimitMinutes` | int? | Exams only. |
| `showAnswers` | enum | `afterHandIn` (default) or `afterReturn` (default for an exam). |
| `isShuffled`, `isArchived`, `createdById` | | |

Indexes: `{schoolId, kind, updatedAt}`; text `{schoolId, title}`.

### assignments

An assessment set to a class or to chosen students (B-10). Written by `api`, `seed`.

| Name | Type | Notes |
|---|---|---|
| `assessmentId` | string | |
| `title`, `kind` | string, enum | Copied from the assessment at set time. |
| `classId` | string | |
| `targetStudentIds` | string[] | Empty means the whole class. |
| `opensAt`, `dueAt` | date | |
| `note` | string? | Shown to the student. |
| `focusPointId` | string? | Set when the work came from a focus point. Display only. |
| `cancelledAt`, `createdById` | date?, string | |

Indexes: `{schoolId, classId, dueAt}`; multikey `{schoolId, targetStudentIds}`.

### submissions

One student's answers to one assignment, or to a practice set. The row is created when the student starts. "Not started" is the absence of a row. Written by `api` (start, save, hand in, mark, return), `worker` (`outcome`, `evidenceVersion`) and `seed`.

| Name | Type | Notes |
|---|---|---|
| `assignmentId`, `assessmentId` | string? | Both null for a practice set. |
| `kind` | enum | As the assessment. |
| `studentId`, `classId` | string | |
| `attempt` | int | From 1. Practice sets allow more. Homework, exams and diagnostics allow one. |
| `status` | enum | `inProgress`, `handedIn`, `marked`, `returned`. |
| `entryKind` | enum | `online` or `paper` (B-19). |
| `items` | object[] | `{questionId, questionVersion, type, marks, difficulty, subtopicIds, snapshot, answer, marksAwarded?, isAutoMarked, comment?}`. `snapshot` is the rendered content and the answer key at start time, so a later edit to the question never changes marking. |
| `paperMarks` | object[] | `{subtopicId, marksAwarded, maxMarks}`, paper entry only. |
| `startedAt`, `deadlineAt` | date | `deadlineAt` is `startedAt` plus the time limit (exams). |
| `handedInAt`, `isLate` | date, bool | |
| `markedAt`, `returnedAt`, `returnedById` | date, string | |
| `markVersion` | int | 0 until first returned. Each return or re-mark adds 1. |
| `evidenceVersion` | int | The `markVersion` whose evidence the worker has written. The nightly tick republishes when it is behind. |
| `score` | double | 0 to 1, marks awarded over marks available. |
| `feedback` | string? | |
| `outcome` | object | `{isReady, xpEarned, entries[], starChanges[{subtopicId, from, to}], bandChanges[], levelBefore, levelAfter, achievementIds[]}`. The worker fills it. The result screen reads it. |

Indexes: unique `{schoolId, assignmentId, studentId, attempt}` (partial, where `assignmentId` exists); `{schoolId, studentId, status, updatedAt}`; `{schoolId, classId, status}`.

### recitationMarks

A teacher's listening result (D-28, B-12). It is the only thing that moves a Recite subtopic, with placements and overrides. Written by `api`, `seed`; `worker` sets `evidenceVersion`.

| Name | Type | Notes |
|---|---|---|
| `studentId`, `classId`, `markedById` | string | |
| `portion` | object | `{kind: ayahRange, qaidaPage or text, surah?, fromAyah?, toAyah?, qaidaPage?}`. |
| `part` | enum | `newLesson`, `recentRevision`, `oldRevision` (new lesson (sabaq), recent revision (sabqi), old revision (manzil)). |
| `rating` | int | 1 to 5. |
| `mistakes` | object | `{clearMistakes, tajweedSlips, stumbles, prompts, forgotten}`, all ints. |
| `rubric` | object | `{accuracy, articulation, rulesApplied, fluencyAndStops}`, each 1 to 4. |
| `note` | string? | Shown to the student on their work. |
| `subtopicIds` | string[] | 1 to 3. The teacher picks them. A recording defaults to the question's tags. |
| `confirmsMemorised` | bool | The teacher confirms a portion memorised. Counts for the Hifz Steps achievement. |
| `source` | enum | `class` or `recording`. |
| `recordingId`, `submissionId`, `questionId` | string? | Set when it came from a recording. |
| `markVersion`, `evidenceVersion` | int | Editing a mark adds 1 to `markVersion`. |
| `occurredAt` | date | |

Indexes: `{schoolId, studentId, occurredAt}`; `{schoolId, classId, occurredAt}`; sparse `{schoolId, recordingId}`.

### recordings

A row in `recordings`, plus the audio object in the Supabase Storage bucket `recordings` (the object's name is the row's `id`). Written by `api` (upload, discard, mark) and `scheduler` (deletion).

| Name | Type | Notes |
|---|---|---|
| `schoolId`, `classId`, `studentId` | string | `classId` is the class of the assignment. |
| `submissionId`, `questionId` | string | |
| `mimeType` | string | As the browser recorded it. |
| `durationSeconds` | int | At most 60. |
| `expiresAt` | date | Upload date plus 60 days (D-08). |
| `markedAt` | date? | Set when a recitation mark names the recording. |

Indexes: `{schoolId, classId, createdAt}` and `{expiresAt}`.

## The model

These tables hold what the replay produces. Field names are the research's. Evidence is the source of truth. Progress is always rebuilt from it ([04-learning-model.md](04-learning-model.md)).

### evidence

Append-only. A re-mark voids old events and writes new ones. Written by `worker` (from marks), `api` (placement, override and void) and `seed`.

| Name | Type | Notes |
|---|---|---|
| `studentId`, `classId`, `subtopicId` | string | |
| `sourceType` | enum | `exam`, `teacherGrade`, `recitation`, `homework`, `diagnostic`, `practice`, `placement`, `override`. |
| `sourceId` | string | The submission id, the recitation mark id, or the id of the placement or override. |
| `markVersion` | int | |
| `itemCount`, `marksAwarded`, `maxMarks` | int, double, double | |
| `score` | double | `marksAwarded / maxMarks`. A recitation rating of 1 to 5 becomes 0.2 to 1.0. |
| `difficulty` | int | 30, 50 or 70. |
| `weight` | double | Source weight times attempt factor times item factor. |
| `attempt` | int | |
| `isLate` | bool | Late work counts in full for mastery. |
| `occurredAt` | date | A re-mark keeps the original value. |
| `voidedAt`, `supersedesId` | date?, string? | |
| `createdBy` | string | A user id, or `system` for the worker. |

Indexes: unique `{schoolId, sourceType, sourceId, subtopicId, markVersion}` (the idempotency key); `{schoolId, studentId, subtopicId, occurredAt}`; `{schoolId, classId, occurredAt}`.

### subtopicProgress, topicProgress, subjectProgress

Written by `worker` (every replay), `scheduler` (nightly decay) and `seed`.

| Collection | Fields |
|---|---|
| `subtopicProgress` | `studentId`, `subtopicId`, `topicId`, `subjectId`, `mastery` 0 to 100, `evidenceMass`, `confidence` 0 to 1, `status`, `bestStatus`, `isStruggling`, `reviewBox` 1 to 5 or null, `nextReviewAt`, `lastEvidenceAt`, `trace` |
| `topicProgress` | `studentId`, `topicId`, `subjectId`, `mastery`, `coverage` 0 to 1, `status`, `strugglingCount`, `stars` 0 to 3 |
| `subjectProgress` | `studentId`, `subjectId`, `mastery`, `coverage`, `status`, `strugglingCount`, `stars` |

- `status` and `bestStatus` are `notStarted`, `learning`, `practising`, `secure`, `mastered`. Subtopic stars are derived from `bestStatus` (1, 2, 3 for the top three) and never go down. Topic and subject `stars` are the rounded mean over opened subtopics.
- `trace` holds the last eight steps: `{evidenceId, at, adjusted, weight, masteryBefore, masteryAfter, evidenceMassAfter}`. It feeds "Why this number?" and the Most improved board. A weekly gain is capped at 30, so eight steps cover a week.
- Indexes, each unique where it names the whole key: `{schoolId, studentId, subtopicId}`; `{schoolId, studentId, subjectId}` on subtopics for the heatmap; `{schoolId, studentId, topicId}` and `{schoolId, studentId, subjectId}` on the roll-ups.

### classSchemes and studentExceptions

Pacing (D-09). Written by `api`, `seed`.

| Collection | Fields | Unique index |
|---|---|---|
| `classSchemes` | `classId`, `subtopicId`, `openedAt`, `openedById`. One row per opened subtopic. Closing deletes it. | `{schoolId, classId, subtopicId}` |
| `studentExceptions` | `classId`, `studentId`, `subtopicId`, `state` (`opened`, `locked`, `exempt`), `reason?`, `setById`, `setAt`. `exempt` takes the subtopic out of that student's roll-ups and Next up (A-16). | `{schoolId, studentId, subtopicId}` |

### focusPoints

Written by `worker` (rules), `scheduler` (expiry, blocking), `api` (teacher actions) and `seed`. See [04-learning-model.md](04-learning-model.md).

| Name | Type | Notes |
|---|---|---|
| `scope` | enum | `student` or `class`. |
| `studentId` | string? | Null for a class point. |
| `classId`, `subtopicId` | string | |
| `kind` | enum | `struggling`, `slipped`, `blocking`, `classStruggle`, `teacher`. |
| `status` | enum | `open`, `resolved`, `expired`, `dismissed`. |
| `isPinned` | bool | A pinned point is never auto-closed. |
| `note`, `dueAt` | string?, date? | |
| `createdBy`, `createdAt`, `resolvedAt`, `dismissedUntil` | | `createdBy` is a user id or `system`. |

Indexes: unique partial `{schoolId, scope, studentId, classId, subtopicId}` where `status` is `open` (one open point per student and subtopic); `{schoolId, classId, status}`.

## Gamification

### xpEntries

The XP ledger. Written by `worker` (the gamification step), `api` (attendance and Helper awards, through `XpLedger`) and `seed`. The amounts are in [05-gamification.md](05-gamification.md).

| Name | Type | Notes |
|---|---|---|
| `studentId`, `classId` | string | `classId` is the assignment's class, or the student's first class for XP with no class of its own. |
| `kind` | enum | `homework`, `exam`, `practice`, `review`, `attendance`, `recitation`, `bandUp`, `personalBest`, `focusResolved`, `todaysThree`, `classGoal`, `helper`. |
| `points` | int | After the daily cap of 150. Counts for levels. |
| `refId` | string | The limit key from 05: a submission id, a mark id, `subtopicId:band`, and so on. |
| `earnedAt` | date | |
| `countsOnBoard` | bool | False past the weekly cap of 600, and always false for `classGoal`. |
| `dayKey`, `weekStart` | day | Added here: the school-time day and its Monday, so caps and boards need no time-zone maths in a query. |

Indexes: unique `{schoolId, studentId, kind, refId}`; `{schoolId, classId, weekStart}`; `{schoolId, studentId, dayKey}`.

### studentStats

One row per student. Written by `worker`, `scheduler` (streaks) and `api` (settings, plan items, `lastActiveOn`).

| Name | Type | Notes |
|---|---|---|
| `studentId` | string | |
| `totalXp`, `level` | int | Recomputed from `xpEntries`, so a retry converges. |
| `currentWeeks`, `bestWeeks`, `gracePassesLeft` | int | The streak. Passes reset to 2 when a term starts. |
| `lastActiveOn` | day? | Set on a hand-in or a present mark. |
| `returnedAt` | date? | Set when an active day follows 14 or more days without one. It drives the welcome-back cap. |
| `lastRolledWeek`, `graceTermId` | day?, string? | Added here: the last week the close rolled for this student, and the term whose passes `gracePassesLeft` counts. |
| `motion` | enum | `auto`, `calm`, `full`. |
| `sound` | bool | Default false. |
| `isOnBoards` | bool | Default true. False when the student left the boards. |
| `planItems` | object[] | `{id, refKind: assignment or subtopic, refId, plannedOn: day}`, at most 20. No free text (C-07). |
| `pushSubscriptions` | object[] | A-19. |

Indexes: unique `{schoolId, studentId}`.

### achievementAwards

Written by `worker` (the gamification step) and `seed`. Fields: `studentId`, `achievementId`, `tier` (`bronze`, `silver`, `gold`), `awardedAt`, `counterValue`. Indexes: unique `{schoolId, studentId, achievementId, tier}`; `{schoolId, studentId, awardedAt}`.

### boardSettings

One row per class. Written by `api`, `seed`. The fields are 05's `BoardSettings`.

| Name | Type | Notes |
|---|---|---|
| `classId` | string | |
| `mode` | enum | `goalOnly`, `kind`, `full` (D-31). Created as `goalOnly` when a student is in age band A, else `kind`. |
| `hiddenStudentIds`, `awayStudentIds` | string[] | Hidden and away students stay in the class goal. |
| `hiddenBoards` | string[] | Any of `term`, `mostImproved`, `school`. |
| `goalTarget` | int? | Null means 100 per student on the class. |
| `breakWeeks`, `pausedWeeks` | day[] | Mondays. A break week has no board and no goal. A paused week hides Race to Good and Most improved while XP, the goal and streaks continue. The term's own break weeks also apply. |
| `useTiers` | bool | Leading, Rising and Starting instead of ranks. |
| `weekResetAt` | date? | A teacher's reset. The board counts only entries after it. |
| `boardLine` | string | The line under the board title, at most 80 characters. |

Indexes: unique `{schoolId, classId}`.

### boardWeeks

The weekly board snapshot. Written by `worker` (the gamification step rebuilds `rows` from `xpEntries`), `scheduler` (the weekly close) and `api` (a reset archives the rows).

| Name | Type | Notes |
|---|---|---|
| `classId`, `weekStart` | string, day | |
| `rows` | object[] | `{studentId, boardXp, activeDays, improvementPoints, rank, isTied}`. Ties share a rank, then order by active days, then name. |
| `archivedRows` | object[] | `{archivedAt, rows}`, one per teacher reset. |
| `closedAt` | date? | Set by the weekly close. |

Indexes: unique `{schoolId, classId, weekStart}`. The term board reads the best weeks from these. The school board reads every class's rows for one week.

### classGoals

Written by `worker`, `scheduler` (opens next week) and `seed`.

| Name | Type | Notes |
|---|---|---|
| `classId`, `weekStart` | string, day | |
| `target`, `total` | int | The target is fixed when the week opens. `total` is the class's board XP for the week, hidden and away students included. |
| `tilesLit` | int | `floor(36 * min(1, total / target))`. |
| `reachedAt` | date? | Set the first time `tilesLit` reaches 36. |
| `giverIds` | string[] | Students with 50 board XP or more. They get the goal bonus at the weekly close. |

Indexes: unique `{schoolId, classId, weekStart}`.

## System tables

### notifications

Written by `worker` (`NotificationDelivery`) and `api` (mark read). Fields: `userId`, `kind`, `title`, `body`, `link`, `dedupeKey`, `actorUserId?`, `readAt?`, `expireAt` (90 days after creation). Indexes: unique `{schoolId, userId, dedupeKey}`; `{schoolId, userId, createdAt}` descending. The nightly tick deletes rows past `expireAt`. Postgres has no TTL index.

### auditLog

Append-only. Written by `api`, `worker` and `scheduler`. Fields: `at`, `actorId`, `actorRole`, `kind`, `studentId?`, `classId?`, `refId?`, `reason?`, `detail?`. `kind` is one of `curriculumViewed`, `traceViewed`, `recordingPlayed`, `recordingDeleted`, `pinReset`, `levelSet`, `evidenceVoided`, `submissionRemarked`, `subtopicExempted`, `subtopicScheme`, `subtopicEdited`, `focusPointChanged`, `nightlyTick`, `weeklyBoardClose`. Indexes: `{schoolId, studentId, at}`; `{schoolId, kind, at}`; a partial unique `{schoolId, kind, refId}` where `kind` is `nightlyTick` or `weeklyBoardClose`. That index lets two scheduler copies run without doing a school's job twice.

## Global data

### quranAyahs

Global and read-only. No `schoolId`. Written by `seed` only, read through `IReferenceRepo`.

| Name | Type | Notes |
|---|---|---|
| `id` | string | `"{surah}:{ayah}"`. Not a UUID. |
| `surah`, `ayah` | int | |
| `surahName` | string | The transliterated name from Tanzil's metadata. |
| `text` | string | The Tanzil Uthmani text, exactly as in the file (D-36). |

Indexes: unique `{surah, ayah}`.

Loading, by `QuranLoader` at the start of `seed`, when the table is empty:

1. `make fetch-quran` downloads two unmodified Tanzil files into `seed/quran/`: the Uthmani text, one `surah|ayah|text` line per ayah, and the metadata with surah names and ayah counts. The files are gitignored, so each developer fetches them and no copy is edited or shipped.
2. The loader skips blank lines and `#` lines, splits each line on the first two `|`, and stores `text` byte for byte: no trim beyond the line ending, no normalisation.
3. It checks 6,236 ayahs in 114 surahs and each surah's ayah count against the metadata. A mismatch stops the seed with the counts it found.
4. It inserts everything in one batch.

The app footer carries the Tanzil credit and a link to tanzil.net. The file's own copyright notice stays in `seed/quran/`. The seed loads no translation.

## Config files

Three JSON files in `lib/config/`, read once at start-up into immutable typed records. A number changes with a restart, not a migration. A missing or unknown key fails the load. Each file's keys and defaults live with the rules they tune, so a rule has one home. Every number is a starting value to tune on demo data.

| File | Top-level keys | Full file with defaults |
|---|---|---|
| `model.config.json` | `mastery`, `weights`, `confidence`, `bands`, `struggling`, `placement`, `override`, `review`, `prerequisiteGate`, `nextUp`, `focusPoints`, `practiceSet` | [04-learning-model.md](04-learning-model.md#parameters) |
| `gamification.config.json` | `xp`, `caps`, `levels`, `boards`, `streaks`, `classScreen` | [05-gamification.md](05-gamification.md#configuration) |
| `achievements.json` | `achievements`, a list with one object per achievement | [05-gamification.md](05-gamification.md) |

Each achievement has `id` (kebab-case), `name`, `meaning` (the English meaning of an Arabic term, or null), `category` (`consistency`, `mastery`, `effort`, `quran`, `helping`), `counter`, `tiers`, `text` and `shape`. `tiers` is an object: `bronze` always, plus `silver` and `gold` for a ladder, each holding the count to reach. `text` is the child-facing rule with `{n}` replaced by the tier's number. `shape` is one of the badge shapes that keep every badge inside the faith-fit rule (D-33).

The file has 14 definitions: ten ladders with three tiers and four singles with one. D-30's 34 counts each tier, so a student can hold up to 34 `achievementAwards`, keyed `{achievementId, tier}`. The worker has one function per `counter` name, and an unknown name fails the load. Counters are recomputed from the source tables (`xpEntries`, `recitationMarks`, `subtopicProgress`, `studentStats`), never kept as running totals, so a redelivered message cannot count twice.

## Seed mode

`npm run seed -- --profile minimal|demo [--reset] [--today YYYY-MM-DD]` (A-06, X-01). It uses the same repositories, `AuthProvider` and rule modules as the other processes. It publishes no events. Ids come from `deterministicId(kind, slug)`, a hash of the two formatted as a UUID, so `--reset` rebuilds the same ids. Dates are relative to `--today` (default: now), so "this week" is always the demo week.

`minimal` is for day 1 (A-02): the fictional school, one head, one teacher, one class and three students with known PINs. It is enough to test logins and the contract.

`demo` creates, in this order:

1. The Quran text, if the table is empty.
2. A fictional school, "Demo Evening Madrasah (fictional)", code `demo`, `Europe/London`, school board on, `isDemo` true, with one 12-week term that started 5 weeks ago and has 2 break weeks.
3. One head and three teachers with `.test` addresses and fictional names, each created in Supabase Auth through `AuthProvider`.
4. Three classes on the timetable from the domain research: two weekday evenings 17:00 to 18:30 and Saturday 10:00 to 12:30. "Year 5 Tajweed and Studies" has 15 students and mode `kind`; it is the demo class. "Hifz and Duas" has 12 students and mode `kind`. "Qaida and Basics" has 10 students, all in band A, and mode `goalOnly`.
5. 37 fictional students with a first name, an initial and a username. Their PINs come from a seeded generator, and the seed prints the username and PIN sheet.
6. The curriculum tree from the domain research, section 2: 9 subjects, 53 topics and their subtopics. Qaida to Quran, Tajweed and Hifz are `recite`. The other six are `understand`. Tradition tags follow the research's flags. Prerequisites build the chain from the worked example (throat letters before noon sakinah and madd). Arabic names stay empty.
7. Content from `seed/content/*.json`, which a ticket writes and a teacher reviews: about 90 quiz questions on `understand` subtopics only, covering every type except `recitation` and `teacherCheck`; a few `recitation` and `teacherCheck` questions on `recite` subtopics; 12 lessons. Questions ask basic, undisputed facts: counts, names, the order of steps all traditions share. They hold no hadith, no Arabic dua, no ruling and no Quran text. A few fill-the-gap questions use `quranGap` on a short surah named by reference, such as 112:1 to 4. Every item is `approved` and `isDemoContent`.
8. Eight assessments (five homework, two exams, one diagnostic) and the assignments for the 3 weeks of history, plus two open items for the demo class. The Tajweed homework and the individual task are left for the demo to set live.
9. Three weeks of past evidence. For each student the seed simulates submissions and recitation marks from a skill profile (`strong`, `steady`, `irregular`, `struggling`) and runs the real `LearningEngine`, XP rules and streak rules. It writes `evidence`, the three progress tables, `focusPoints`, `xpEntries`, `studentStats`, `achievementAwards`, closed `boardWeeks` for 3 weeks, a part-filled current week, and a `classGoals` row at about 60%.
10. The demo story: in the demo class, 6 of 15 students are Struggling on one Tajweed subtopic after two low recitation marks each, so the heatmap shows a "Reteach?" marker. The demo student has a due-soon homework card, a review card and a focus point in Next up, and sits third on the weekly board, 40 XP behind second, so the rank glide shows. The recording in the story is recorded live on the phone.
11. A second school, "Second Demo Madrasah (fictional)", code `demo2`, with one head, one teacher, one class and two students. Only the isolation test uses it.

Auth users made by the seed carry `app_metadata.isDemo = true`, so `--reset` finds and deletes them before it truncates the tables.

## Decisions this file adds

- DM-01 `schools` carries `schoolId` equal to `id`, and the unique `{code}` index is the only index without `schoolId`.
- DM-02 A submission is created at start, not at set time, and pins a snapshot of each question and its key. "Not started" is a missing row.
- DM-03 A Recite subtopic takes evidence only from recitation marks, placements and overrides (D-28). A quiz item tagged to one earns XP and writes no evidence.
- DM-04 Recitation marks carry `subtopicIds`, `confirmsMemorised`, `markVersion` and can be edited. A recording-based mark and the submission item share one evidence source, the mark.
- DM-05 `xpEntries` adds `dayKey` and `weekStart` to 05's fields. `studentStats` adds `lastRolledWeek`, `graceTermId`, `planItems` and `pushSubscriptions`.
- DM-06 `studentExceptions.state` includes `exempt`, so A-16 needs no extra table.
- DM-07 Subtopic `importance` is an integer from 1 to 5, default 3. The research gives no scale.
- DM-08 `hifzPlan` and `placements` live on the student. `planItems` hold references and a date, never free text.
- DM-09 `terms.specialDates` holds the school's own moon-dependent dates (D-37). `boardSettings.breakWeeks` and `pausedWeeks` add per-class pauses to the term's break weeks.
- DM-10 The seed has two profiles, creates no pre-recorded audio, and builds a second school for the isolation test.
