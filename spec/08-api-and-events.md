# API and events

The routes, the events, the scheduler jobs, the live stream and the internal endpoint. Every feature in the brief that needs the server appears here with its id. The records are in [07-data-model.md](07-data-model.md). The conventions (route names, DTOs, validators, `registerEvent`) are in [06-architecture.md](06-architecture.md). The rules behind the model and the XP are in [04-learning-model.md](04-learning-model.md) and [05-gamification.md](05-gamification.md).

Features with no route of their own: A-01 (only the health check), A-03 and A-04 (tests and the contract itself), A-05 (the events below), A-06 and X-01 (the seed and `make reset-demo`), A-15 (certificates), C-01 and C-19 (frontend only; a picture password sends its four digits as the PIN).

## Route style

Every route starts with `/api/v1`, then `/{area}/{action}`, in lowercase kebab-case.

- GET for reads, with the filters in the query string. POST for every write, with a JSON body. A delete is a POST named `archive` or `remove`.
- Ids go in the query string or the body, never in the path. The caller's own id comes from the token and is never sent.
- The action is `list`, `get`, `create`, `update`, `archive`, or a domain verb such as `hand-in`, `return` or `open`.
- One route file per action, named `VerbNoun` (`ListAssignments`, `HandInSubmission`). The UI and the handler share the types in `lib/api/types.ts`.

We chose this over resource-style paths with PUT, PATCH and DELETE for two reasons. One write verb gives every caller one write shape. And nothing depends on a proxy or a browser extension passing a DELETE body. It costs some REST purity.

Roles in the tables: Head is `SchoolAdmin`, Teacher is `Teacher`, Staff is both, Student is `Student`, Any is any signed-in user, Anon is no token. A route open to Staff narrows to the caller's classes through the scope step, and an id outside it answers 404.

## Validation, errors and status codes

A refused request returns `{statusCode, message, errors: {field: [text]}}`. The `message` is for the user, in UK English, and says what to do next. The client shows `errors` beside fields and `message` when there is no field.

| Code | Means |
|---|---|
| 200, 201 | Done. 201 on a create. |
| 204 | Done with no body (`/internal/live`). |
| 206 | Part of an audio file, for a range request. |
| 400 | Validation failed, or a rule refused the request. |
| 401 | No token, a bad token, or wrong login details. |
| 403 | The role may not call this route, or a board is not shown in the class's mode. |
| 404 | The record does not exist or is outside the caller's school or classes. |
| 409 | The `version` the client sent is stale: "Someone else changed this. Reload and try again." |
| 413, 415 | A recording is too large or not an allowed audio type. |
| 423 | The student's PIN is locked. |

- An update request carries the `version` it read. A mismatch is a 409 and changes nothing.
- A list returns at most 200 items. Questions, lessons, notifications, the audit log and the marking queue page with `cursor`.
- Text is trimmed. A name is at most 100 characters, a note at most 500, a lesson body at most 8,000.

## Endpoints

### Health and sign-in (A-01, A-02, B-03, B-21)

| Route | Roles | Request and response | Feature |
|---|---|---|---|
| GET `/health` | Anon | `{status, supabase, pubsub}`. 503 when a store is down. | A-01 |
| POST `/auth/staff-login` | Anon | `{email, password}` returns `{token, expiresAt, user}`. 401 "Check your email and password." | A-02 |
| POST `/auth/student-login` | Anon | `{schoolCode, username, pin}` returns the same. 401 "Check your school code, username and PIN." 423 "Too many tries. Ask your teacher to reset your PIN." | A-02 |
| GET `/auth/me` | Any | `{userId, role, displayName, ageBand?, school: {name, code, isSchoolBoardOn, timeZone, isDemo}, settings?}`. | A-02 |
| POST `/auth/accept-invite` | Anon | `{inviteToken, password}` sets the staff password and returns the login result. | B-03 |
| POST `/schools/create` | Anon | `{schoolName, schoolCode, headName, email, password}` creates the school, the head's login and default `boardSettings`. 400 when the code is taken. | B-21 |

### School set-up (B-03)

| Route | Roles | Request and response | Feature |
|---|---|---|---|
| GET `/schools/get` | Staff | Settings and terms. | B-03 |
| POST `/schools/update` | Head | `{name, isSchoolBoardOn, defaultTraditionTag, timeZone, version}`. | B-03 |
| GET `/terms/list` | Staff | Terms with break weeks and special dates. | B-03 |
| POST `/terms/create`, `/terms/update` | Head | `{name, startsOn, endsOn, breakWeeks[], specialDates[], version?}`. 400 when terms overlap. | B-03 |
| GET `/staff/list` | Head | Staff with status. | B-03 |
| POST `/staff/invite` | Head | `{email, displayName, role}` creates an `invited` staff member and emails the link to Mailpit. 400 on a repeat email. | B-03, A-13 |
| POST `/staff/resend-invite`, `/staff/deactivate` | Head | `{staffId}`. | B-03 |

### Classes and students (B-01, B-02)

| Route | Roles | Request and response | Feature |
|---|---|---|---|
| GET `/classes/list` | Staff | Scoped list: `{id, name, level, audienceLabel, studentCount, teachers[], nextSession}`. Feeds the class picker. | B-01 |
| GET `/classes/get` | Staff | `?classId`. Sessions, teachers and a roster summary. | B-02 |
| POST `/classes/create`, `/classes/update` | Head | `{name, level, audienceLabel, teacherIds[], sessions[], version?}`. A create also writes `boardSettings`. | B-03 |
| POST `/classes/add-students`, `/classes/remove-students` | Head | `{classId, studentIds[]}`. | B-02 |
| GET `/students/list` | Staff | `?classId`. `{id, displayName, username, ageBand, isLocked}`. | B-02 |
| GET `/students/get` | Staff | `?studentId`. Profile, `classIds`, `hifzPlan`, `placements`. Never a PIN. | B-02 |
| POST `/students/create` | Staff | `{displayName, username, ageBand, classIds[], pin?}` returns `{student, pin}`. The PIN is present once. Without `pin` the api makes one. 400 when the username is taken or the PIN is not 4 digits. | B-02 |
| POST `/students/update` | Staff | `{studentId, displayName?, ageBand?, isNicknameApproved?, isPushAllowed?, hifzPlan?, version}`. | B-02 |
| POST `/students/reset-pin` | Staff | `{studentId, pin?}` returns `{pin}` once and clears the lock. Writes `pinReset` to the audit log and emails a notice without the PIN to the caller and the head. | B-02, A-13 |

### Curriculum tree and class scheme (B-04, B-05, A-16)

| Route | Roles | Request and response | Feature |
|---|---|---|---|
| GET `/curriculum/tree` | Staff | Subjects, topics and subtopics with `hasContent` and content counts. | B-04 |
| POST `/subjects/create`, `/subjects/update`, `/topics/create`, `/topics/update`, `/subtopics/create`, `/subtopics/update` | Staff | `{name, order, ...}`. A subject has `kind`. A subtopic has `importance`, `prerequisiteIds[]` (400 on a cycle) and `traditionTag`. Updates carry `version`. | B-04 |
| POST `/curriculum/expand` | Staff | `{subtopicId, focus?, questionCount?, includeLesson?, learningPreferences[]?, lessonAdaptations[]?, studentId?}`. Merges syllabus subtopic tags with an optional student learning profile. Server calls Gemini (`GEMINI_API_KEY`) and returns draft lesson blocks (optional `pedagogy` per text block) and questions; the teacher saves into Content as Draft. | B-04 |
| GET `/class-scheme/get` | Staff | `?classId`. Opened subtopics with `openedAt`, and the class's student exceptions. | B-05 |
| POST `/class-scheme/open`, `/class-scheme/close` | Staff | `{classId, subtopicIds[]}`. Opening a subtopic that is already open changes nothing. Closing keeps progress and hides the subtopic from Next up. | B-05 |
| POST `/student-exceptions/set` | Staff | `{classId, studentId, subtopicId, state}`, with state `opened`, `locked`, `exempt` or `clear`. A change to or from `exempt` publishes `EvidenceChanged`. | B-05, A-16 |

### Lessons, questions and review (B-06, B-07, B-08)

| Route | Roles | Request and response | Feature |
|---|---|---|---|
| GET `/lessons/list` | Staff | `?subtopicId&status&q&cursor`. `q` is a text search. | B-07 |
| GET `/lessons/get`; POST `/lessons/create`, `/lessons/update`, `/lessons/archive` | Staff | The lesson fields. A new item starts as `draft`. | B-07 |
| GET `/questions/list` | Staff | `?subtopicId&type&difficulty&status&q&cursor`. | B-06 |
| GET `/questions/get`; POST `/questions/create`, `/questions/update`, `/questions/archive` | Staff | `{type, prompt, content, subtopicIds[], difficulty, marks, quranRef?, traditionTag?, version}`. One validator checks `content` for the `type`. Work already started keeps its snapshot. | B-06 |
| POST `/content/set-review-status` | Staff | `{kind: question or lesson, ids[], status}`. Stamps the reviewer and date. A teacher cannot approve an item they created: 400 "Ask another teacher or the head to approve this." | B-08 |
| GET `/quran/surahs`, `/quran/ayahs` | Any | `?surah&from&to`. Returns `{surah, ayah, text}` exactly as stored, at most 50 ayahs a call. For the reference picker and for rendering. | B-06 |

### Assessments and set work (B-09, B-10)

| Route | Roles | Request and response | Feature |
|---|---|---|---|
| GET `/assessments/list` | Staff | `?kind&q`. | B-09 |
| GET `/assessments/get`; POST `/assessments/create`, `/assessments/update`, `/assessments/archive` | Staff | `{title, kind, items[{questionId, marks}], timeLimitMinutes?, showAnswers?, isShuffled, version?}`. An exam needs a time limit. 400 when an item's question is archived. | B-09 |
| POST `/assignments/create` | Staff | `{assessmentId, classId, studentIds[]?, opensAt, dueAt, note?, focusPointId?}`. Empty or missing `studentIds` means the whole class. 400 when a question is not `approved` ("Approve these questions first: ...") or `dueAt` is before `opensAt`. Raises a notice to the students. | B-10 |
| GET `/assignments/list` | Staff | `?classId&state=open, closed or all`. Each row has counts `{inProgress, handedIn, marked, returned}` and `expected`. | B-10 |
| GET `/assignments/get` | Staff | `?assignmentId`. One row per target student with status, hand-in time and score. | B-10 |
| POST `/assignments/update`, `/assignments/cancel` | Staff | `{assignmentId, opensAt?, dueAt?, note?, version}`. Cancelling keeps every submission. | B-10 |

A diagnostic quiz (A-17) is an assignment of kind `diagnostic`.

### Doing work (C-03, C-04, C-07, A-07, A-10)

| Route | Roles | Request and response | Feature |
|---|---|---|---|
| GET `/work/list` | Student | `?state=due or done`. `{assignmentId, title, kind, dueAt, status, isLate, score?}` for the student's classes. | C-07 |
| GET `/work/agenda` | Student | `?from&to`. Class sessions, due dates, exam dates, the term's special dates and the student's plan items. | C-07 |
| POST `/plan-items/set`, `/plan-items/remove` | Student | `{refKind, refId, plannedOn}`. At most 20. | C-07 |
| POST `/submissions/start` | Student | `{assignmentId}` returns `{submissionId, kind, deadlineAt?, items[], answers[]}`. An item has its rendered prompt and options and never the key. Shuffles and Quran gaps are built here. 400 before `opensAt`. A second call returns the same submission, and for an exam the same deadline. 400 when the one attempt is used. | C-03, C-04 |
| POST `/submissions/save-answers` | Student | `{submissionId, answers[{questionId, value}]}` returns `{savedAt}`. 400 after hand-in, or for an exam 5 seconds after `deadlineAt`. | C-03 |
| POST `/submissions/hand-in` | Student | `{submissionId, answers[]}`. Auto-marks the objective items (A-07), sets `isLate`, and returns `{status, objectiveScore, waitingForTeacher, items[]?}`. Item detail (`isCorrect`, `explanation`) follows `showAnswers`. Publishes `SubmissionHandedIn`, and `SubmissionMarked` when no teacher marking is waiting and the kind is not exam. | A-07, C-03 |
| GET `/submissions/result` | Student | `?submissionId`. Score, item feedback when allowed, and `outcome`. While `outcome.isReady` is false the client polls once a second for up to 15 seconds. | C-03 |
| POST `/next-up/start-practice` | Student | `{subtopicId}`. Picks up to 5 approved questions ([04-learning-model.md](04-learning-model.md) holds the pick rule) and returns what `start` returns. | A-10 |

Homework, practice and diagnostic work that is fully auto-marked is returned at hand-in. An exam is never auto-returned: the student sees "Handed in. Your teacher will return your result." until a teacher returns it.

### Marking (B-11, B-19)

| Route | Roles | Request and response | Feature |
|---|---|---|---|
| GET `/marking/queue` | Staff | `?classId&state=waiting, marked or all&cursor`. Submissions with items waiting for a mark, and marked exams waiting for a return. | B-11 |
| GET `/submissions/get` | Staff | `?submissionId`. Answers, snapshots with the keys, marks and feedback so far. | B-11 |
| POST `/submissions/mark-items` | Staff | `{submissionId, marks[{questionId, marksAwarded, comment?}], version}`. Autosaves. The status becomes `marked` when every item has a mark. 400 when marks exceed the item's marks. | B-11 |
| POST `/submissions/return` | Staff | `{submissionId, feedback?}`. Sets `returned`, adds 1 to `markVersion`, publishes `SubmissionMarked`. Calling it again after more `mark-items` is a re-mark. | B-11 |
| POST `/submissions/enter-paper-results` | Staff | `{classId, title, results[{studentId, marks[{subtopicId, marksAwarded, maxMarks}]}]}`. Creates a returned exam submission per student with `entryKind: paper` and publishes `SubmissionMarked` for each. | B-19 |

### Recitation and recordings (B-12, C-05, A-18)

| Route | Roles | Request and response | Feature |
|---|---|---|---|
| POST `/recitation-marks/create` | Staff | `{studentId, classId, portion, part, rating, mistakes, rubric, note?, subtopicIds[], confirmsMemorised, recordingId?, submissionId?, questionId?}` returns `{markId}`. Publishes `RecitationMarked`. A recording-based mark sets the recording's `markedAt` and the item's marks. | B-12 |
| POST `/recitation-marks/update` | Staff | The same fields with `markId` and `version`. Adds 1 to `markVersion`. | B-12 |
| GET `/recitation-marks/list` | Staff | `?studentId` or `?classId`, with `cursor`. | B-12 |
| GET `/recitation-marks/mine` | Student | `{portion, part, rating, note, occurredAt}`. No mistake counts and no rubric. | C-06 |
| POST `/recordings/upload` | Student | Multipart. See [Recordings: upload and playback](#recordings-upload-and-playback). Returns `{recordingId}`. | C-05 |
| POST `/recordings/discard` | Student | `{recordingId}`. Only the student's own, while the submission is `inProgress`. | C-05 |
| GET `/recordings/list` | Staff | `?classId&state=unmarked or all`. Only classes the caller teaches (D-08). | B-12 |
| POST `/recordings/get-play-link` | Staff | `{recordingId}` returns `{url, mimeType, durationSeconds, expiresAt}`. Writes `recordingPlayed` to the audit log. | A-18, B-12 |
| GET `/recordings/audio` | Anon with a token | `?token`. Streams with range support. | A-18 |

### Curriculum views, Next up and progress (A-08, A-09, A-10, C-06, C-08, B-15)

| Route | Roles | Request and response | Feature |
|---|---|---|---|
| GET `/curriculum/mine` | Student | Subjects, topics and the subtopics opened for the student: `{stars, status (child words), progress, hasFocusPoint, upcomingWork}`. | C-06 |
| GET `/curriculum/subtopic` | Student | `?subtopicId`. The band in child words, stars, approved lessons, the focus note, upcoming work. 404 when the subtopic is not open for this student. | C-06 |
| GET `/curriculum/student` | Staff | `?studentId`. The same tree with `status`, `isStruggling`, `confidence`, `evidenceMass`, focus points, the scheme and the exceptions. Writes `curriculumViewed`. | B-15 |
| GET `/curriculum/trace` | Staff | `?studentId&subtopicId`. The evidence behind a number, step by step, with voided events marked ("Why this number?"). Writes `traceViewed`. | B-15, A-08 |
| GET `/next-up/mine` | Student | Five cards `{kind, subtopicId, subtopicName, title, why, assignmentId?, focusPointId?}`. The card has no priority number, and the list is computed on read. | A-09, C-02 |
| GET `/next-up/student` | Staff | `?studentId&count`. The same cards with `tier` and `priority`. | B-15, A-09 |
| GET `/progress/mine` | Student | `?subjectId`. Progress by topic, `trend[{weekStart, mastery}]` and `personalBests[]`. | C-08 |

### Heatmaps and dashboard (B-13, B-14, B-16)

| Route | Roles | Request and response | Feature |
|---|---|---|---|
| GET `/heatmap/class` | Staff | `?classId&level=subject, topic or subtopic&parentId`. Students by nodes. A cell is `{studentId, nodeId, mastery, status, isStruggling}`. A column footer is `{meanMastery, strugglingShare, notStartedShare, hasContent, isReteach}`. | B-13 |
| GET `/heatmap/classes` | Staff | `?level=subject or topic&parentId`. Classes by nodes: `{meanMastery, strugglingShare, notStartedShare}`. A teacher gets their classes, the head all. | B-14 |
| GET `/dashboard/teacher` | Staff | `?classId?`. `{toMark[], dueThisWeek[], focusPoints[], reteachMarkers[], goal}`. | B-16 |

### Focus points, overrides and placement (A-12, A-16, A-17)

| Route | Roles | Request and response | Feature |
|---|---|---|---|
| GET `/focus-points/list` | Staff | `?classId&studentId&status`. | A-12 |
| POST `/focus-points/create` | Staff | `{scope, studentId?, classId, subtopicId, note, dueAt?, isPinned}`. 400 when an open point already exists. Raises a notice to the student. | A-12 |
| POST `/focus-points/update`, `/focus-points/resolve`, `/focus-points/remove` | Staff | `{focusPointId, note?, dueAt?, isPinned?, version}`. Remove sets `dismissedUntil` 14 days ahead. | A-12 |
| POST `/overrides/set-level` | Staff | `{studentId, subtopicId, mastery, reason}`, with `mastery` from 0 to 100 and a `reason` of 3 to 200 characters. Writes an `override` evidence event and a `levelSet` audit entry, then publishes `EvidenceChanged`. | A-16 |
| POST `/overrides/void-evidence` | Staff | `{evidenceId, reason}`, with a `reason` of 3 to 200 characters. Sets `voidedAt`, writes an `evidenceVoided` audit entry, publishes `EvidenceChanged`. | A-16 |
| POST `/placements/set` | Staff | `{studentId, subjectId, level}`. Beginner writes nothing. The others write a `placement` event and publish `EvidenceChanged`. | A-17 |
| GET `/audit/list` | Head | `?studentId&kind&from&cursor`. | A-16 |

### XP, boards, goals, settings and attendance (C-02, C-09 to C-18, B-17, B-18)

| Route | Roles | Request and response | Feature |
|---|---|---|---|
| GET `/stats/mine` | Student | `{totalXp, level, levelProgress, weekBoardXp, currentWeeks, bestWeeks, gracePassesLeft, motion, sound, isOnBoards}`. | C-02, C-09, C-14 |
| POST `/stats/update-settings` | Student | `{motion, sound, isOnBoards}`. | C-18 |
| GET `/achievements/mine` | Student | All 14 definitions with tier progress and earned dates. | C-13 |
| GET `/boards/class` | Student, Staff | `?classId&board=weekly, term or mostImproved`. Returns `{mode, availableBoards[], weekStart, rows[], me?, goal}`. A student gets the rows of [the kind view](05-gamification.md#the-kind-view): the top 10, or the top `n - 2` in a small class, and their own row with the two above and the gap (D-06). Staff get every row. Hidden students are left out. 403 when the board is not shown in the class's mode. | C-10, C-11 |
| GET `/boards/school` | Student, Staff | `?board=weekly or term`. Classes by average XP per active student, and the top 10 students with their class. 403 when `isSchoolBoardOn` is false. | C-11 |
| GET `/class-goal/get` | Student, Staff | `?classId`. `{target, total, tilesLit, reachedAt}`. | C-12 |
| GET `/class-screen/get` | Staff | `?classId`. Full weekly rows, the goal, Most improved and the streak chain, for the projector. | C-15 |
| GET `/board-settings/get`; POST `/board-settings/update` | Staff | `{classId, mode, goalTarget?, hiddenBoards[], breakWeeks[], pausedWeeks[], useTiers, boardLine, version}`. | B-17 |
| POST `/board-settings/set-student` | Staff | `{classId, studentId, isHidden?, isAway?}`. | B-17 |
| POST `/board-settings/reset-week` | Staff | `{classId}`. Sets `weekResetAt` to now and archives the rows so far. Publishes `BoardChanged`. | B-17 |
| POST `/xp/award-helper` | Staff | `{studentId, classId, note?}`. 15 XP, at most 2 a week per student, through `XpLedger`. The brief has no feature for the button, so put it on the teacher's student page (B-15). It feeds the Kind Helper achievement (C-13). | C-09 |
| GET `/attendance/get` | Staff | `?classId&sessionId&date`. | B-18 |
| POST `/attendance/mark` | Staff | `{classId, sessionId, date, entries[{studentId, state}]}`. Awards attendance XP through `XpLedger`. | B-18 |

### Notifications, push and reports (A-13, C-17, A-19, B-20)

| Route | Roles | Request and response | Feature |
|---|---|---|---|
| GET `/notifications/list` | Any | `?unreadOnly&cursor`. The caller's own, newest first. | A-13, C-17 |
| GET `/notifications/unread-count` | Any | `{count}`. | A-13, C-17 |
| POST `/notifications/mark-read` | Any | `{ids[]}` or `{all: true}`. | A-13, C-17 |
| GET `/push/public-key`; POST `/push/subscribe`, `/push/unsubscribe` | Any | Web Push subscriptions (A-19, P3). A student gets 403 unless a teacher set `isPushAllowed`. | A-19 |
| GET `/reports/term` | Staff | `?studentId&termId`. JSON for a print page: subjects with stars and band, attendance counts and the teacher's recitation notes (B-20, P3). | B-20 |

## Events

Nine events (A-05). The brief names eight. `EvidenceChanged` is the ninth, for teacher overrides, voids, exemptions and placements, which change evidence without a mark. This section is the contract: payload, producer, consumers and what makes a redelivery safe. The steps inside the consumers are in [04-learning-model.md](04-learning-model.md#the-worker-and-the-nightly-tick) and [05-gamification.md](05-gamification.md). Each record starts with `schoolId`, ends with `at` (UTC) and uses camelCase on the wire. One `registerEvent` call registers each consumer ([06-architecture.md](06-architecture.md#events-and-idempotent-consumers)).

```mermaid
flowchart TD
  HI["HandInSubmission"] --> E1(["SubmissionHandedIn"])
  HI -->|"auto-returned work"| E2(["SubmissionMarked"])
  RS["ReturnSubmission,<br/>EnterPaperResults"] --> E2
  RM["CreateRecitationMark,<br/>UpdateRecitationMark"] --> E3(["RecitationMarked"])
  OV["SetLevel, VoidEvidence,<br/>SetPlacement, exemptions"] --> E4(["EvidenceChanged"])
  E2 --> PU["Progress updaters<br/>(three consumers, one ProgressRebuild)"]
  E3 --> PU
  E4 --> PU
  TK["Nightly tick decay"] --> E5
  PU --> E5(["ProgressChanged"])
  E5 --> XA["XpAwarder"]
  XA --> E6(["XpAwarded"])
  XL["XpLedger: attendance,<br/>Helper award"] --> E6
  E6 --> AC["AchievementChecker"]
  E6 --> BU["BoardUpdater"]
  AC --> E7(["AchievementAwarded"])
  BU --> E8(["BoardChanged"])
  E8 --> BR["BoardLiveRelay"]
  BR -->|"POST /internal/live"| HUB["SSE live stream"]
  N(["NotificationRaised"]) --> ND["NotificationDelivery"]
  ND -->|"POST /internal/live"| HUB
```

A redelivered message rewrites the same rows and publishes again. That is safe because every consumer after it is idempotent: unique keys on every write, notice keys on every notice, and recomputation from source records instead of increments.

### SubmissionHandedIn

- Payload: `schoolId, submissionId, assignmentId?, studentId, classId, kind, attempt, isLate, waitingForTeacher, at`.
- Producer: `HandInSubmission`.
- Consumer: `SubmissionHandedIn.Consumer` sets `studentStats.lastActiveOn` and, after 14 or more days away, `returnedAt`. When `waitingForTeacher` it raises a notice to the class's teachers.
- Idempotency: both fields are set from the event's `at`. The notice key is `handedin:{submissionId}`.

### SubmissionMarked

- Payload: `schoolId, submissionId, markVersion, studentId, classId, kind, wasAutoReturned, at`.
- Producers: `HandInSubmission` (fully auto-marked homework, practice and diagnostic work, `markVersion` 1), `ReturnSubmission` (each return and re-mark), `EnterPaperResults`.
- Consumers: `ProgressUpdater` and `ReturnedNotifier` (a notice to the student when a teacher returned the work, skipped when `wasAutoReturned`).
- `ProgressUpdater` stops when the source is missing or its stored `markVersion` is higher. It voids earlier events of the same `sourceId` and builds one event per subtopic from the returned items on Understand subtopics, skipping recitation items (D-28). An item with k tags counts 1/k to each. It appends with `AppendIfAbsent`, replays each affected subtopic through `ProgressRebuild.ReplayAffected`, rolls up, runs the focus point rules, sets `evidenceVersion` and publishes `ProgressChanged`.
- Idempotency: evidence is unique on `{schoolId, sourceType, sourceId, subtopicId, markVersion}`. The notice key is `returned:{submissionId}:{markVersion}`.

### RecitationMarked

- Payload: `schoolId, markId, markVersion, studentId, classId, subtopicIds[], rating, part, confirmsMemorised, hasRecording, at`.
- Producers: `CreateRecitationMark`, `UpdateRecitationMark`.
- Consumers: `RecitationProgressUpdater` (the same steps, with the mark as the source, `score` of `rating / 5` and a weight by `part` from [04-learning-model.md](04-learning-model.md#parameters)) and `RecitationNotifier` (a notice to the student when `hasRecording`).
- Idempotency: evidence key `{recitation, markId, subtopicId, markVersion}`. The notice key is `recitation:{markId}:{markVersion}`.

### EvidenceChanged

- Payload: `schoolId, studentId, subtopicIds[], reason, changedById, at`. `reason` is `setLevel`, `voidEvidence`, `exempt` or `placement`.
- Producers: `SetLevel`, `VoidEvidence`, `SetPlacement` and the exception and scheme endpoints when a subtopic is exempted or closed. The endpoint writes the evidence or the flag first.
- Consumer: `EvidenceProgressUpdater` replays the listed subtopics through `ProgressRebuild` and publishes `ProgressChanged`. It writes no evidence and awards no XP.

### ProgressChanged

- Payload: `schoolId, studentId, classId?, cause {kind, id, markVersion}, changes[{subtopicId, topicId, subjectId, masteryBefore, masteryAfter, statusBefore, statusAfter, bestStatusBefore, bestStatusAfter, isStrugglingBefore, isStrugglingAfter}], openedFocusPointIds[], resolvedFocusPointIds[], at`. `cause.kind` is `submission`, `recitationMark`, `evidenceChange` or `nightlyTick`. `changes` is empty when nothing moved. The event goes out on every delivery.
- Producers: the three progress updaters and the nightly tick's decay step.
- Consumers: `XpAwarder` and `FocusPointNotifier`.
- `XpAwarder` writes every XP kind the cause earns, applies the caps, recomputes `studentStats`, fills `submissions.outcome` and publishes `XpAwarded`. A `nightlyTick` or `evidenceChange` cause earns nothing. It raises the `levelUp` notice.
- `FocusPointNotifier` tells the class's teachers when a class point opens ("Reteach?").
- Idempotency: `xpEntries` is unique on `{schoolId, studentId, kind, refId}`. The notice key is `reteach:{focusPointId}`.

### XpAwarded

- Payload: `schoolId, studentId, classId, entries[{kind, points, countsOnBoard, refId}], levelBefore, levelAfter, weekStart, at`.
- Producers: `XpAwarder`, and the api's `MarkAttendance` and `AwardHelperXp`, which write through `XpLedger`.
- Consumers: `AchievementChecker` and `BoardUpdater`.
- `AchievementChecker` evaluates every counter for the student from the source tables and inserts new `achievementAwards`.
- `BoardUpdater` rebuilds the class's current `boardWeeks` rows and its `classGoals` row from `xpEntries`. The first time `tilesLit` reaches 36 it sets `reachedAt`, raises the `classGoalReached` notice and publishes `BoardChanged` with `goalReached: true`.
- Idempotency: awards are unique on `{schoolId, studentId, achievementId, tier}`, and the board rebuild reads the ledger.

### AchievementAwarded

- Payload: `schoolId, studentId, achievementId, tier, at`.
- Producer: `AchievementChecker`. Consumer: `AchievementNotifier`, a notice to the student. Idempotency: notice key `achievement:{achievementId}:{tier}`.

### BoardChanged

- Payload: `schoolId, classId, weekStart, reason, goalReached, at`. `reason` is `xp`, `goalReached`, `reset`, `settings` or `weekClosed`.
- Producers: `BoardUpdater`, `ResetBoardWeek`, `UpdateBoardSettings`, `SetStudentOnBoard` and the weekly close.
- Consumer: `BoardLiveRelay` posts `BoardChanged` to the class group through the internal endpoint, and to the school group when the school board is on. A repeat is a harmless extra nudge.

### NotificationRaised

- Payload: `schoolId, kind, audience {userIds[]? or classId and role}, title, body, link?, dedupeKey, actorUserId?, email {to, template, params}?, at`. `role` is `teachers` or `students`.
- Producers: every `Tell...` method. The text comes from `NotificationComposer`.
- Consumer: `NotificationDelivery` resolves the audience, drops the actor, inserts the rows, pushes over the live stream and sends the email only for a new row.
- Idempotency: `notifications` is unique on `{schoolId, userId, dedupeKey}`.

## Scheduler jobs

The `scheduler` mode wakes every minute and runs whichever job is due in each school's time zone. `make tick` and `make close-week` run one pass (`--once`). `--now` sets the clock, so the team can rehearse a Monday.

### Nightly tick (A-11, A-18)

It runs at 03:00 school time.

1. `DecayProgress`: recompute `confidence` and `status` for every progress row with evidence, rebuild the roll-ups where a status changed, and publish `ProgressChanged` with cause `nightlyTick`.
2. `AgeFocusPoints`: expire points after 42 days without evidence, end dismissals that have run out, create `blocking` points and re-check class points.
3. `DeleteExpiredRecordings`: delete Storage objects past `expiresAt`, clear the answer's recording id and audit it.
4. `RepublishMissedMarks`: publish `SubmissionMarked` or `RecitationMarked` again for any source whose `evidenceVersion` is below its `markVersion`.
5. Close any finished week that is not closed yet (the weekly close below), so a laptop that slept through Monday loses nothing.

### Weekly board close (C-10, C-14)

It runs on Monday at 00:05 school time, for the week that ended, keyed by `{classId, weekStart}`.

1. Freeze each class's `boardWeeks` row (`closedAt`).
2. Award the class goal bonus: 20 XP (kind `classGoal`, not counted on boards) to each student in `giverIds`, once per goal.
3. Roll each student's streak once per `{studentId, weekStart}`. A week is active with at least `min(2, sessions a week)` active days. Break weeks are skipped. An excused absence freezes the week. A missed week spends a grace pass, and with none left the streak halves, rounded down. `bestWeeks` stays. A new term resets `gracePassesLeft` to 2.
4. Open the next week: a new `boardWeeks` row and a `classGoals` row with the target fixed.
5. Publish `BoardChanged` with reason `weekClosed` for each class.

Each job writes an `auditLog` entry first, with `refId` `{schoolId}:{date}` for the tick and `{classId}:{weekStart}` for the close. A duplicate-key error means another copy already ran it.

## Live stream

`GET /api/v1/live` is a Server-Sent Events stream. The token travels in the `Authorization` header. Any signed-in role may connect.

- Groups, joined on connect from the claims and the rosters: `user:{userId}`, `school:{schoolId}`, and `school:{schoolId}:class:{classId}` for each class in the caller's scope. The head gets every class, a teacher their classes, a student their classes. The client cannot name a group.
- Server to client:

| Message | Group | Payload |
|---|---|---|
| `NotificationPushed` | `user:{userId}` | `{id, kind, title, body, link, createdAt}` |
| `BoardChanged` | the class group, and `school:{schoolId}` when the school board is on | `{scope: class or school, classId?, weekStart, reason, goalReached}` |

- A `BoardChanged` message carries no rows. The client refetches the board through REST, so the rule that students never see the tail of a list lives in one place.
- On `NotificationPushed` the client updates the bell. On reconnect it refetches every active query. The class screen also polls every 15 seconds.
- Membership is read at connect. A student moved to another class gets live updates for it after the next sign-in.

## Internal endpoint

`POST /internal/live`, outside `/api/v1`, for the worker and the scheduler (A-14). It writes one message onto the Server-Sent Events connections in the Next.js process.

- Header `X-Internal-Key` must equal `INTERNAL_API_KEY`, compared in fixed time. A wrong key is a 401.
- Body `{group, method, payload}`. `group` must match `user:{id}`, `school:{id}` or `school:{id}:class:{id}`. `method` must be `NotificationPushed` or `BoardChanged`. Anything else is a 400. Success is a 204.
- The route is `PostInternalLive`, with `roles = "anonymous"` and the key check, and it is on the architecture test's allowlist. It is not a public route.
- The caller logs a failure and carries on. Clients refetch on reconnect, so a lost push is repaired.

## Recordings: upload and playback

### Upload (C-05)

`POST /recordings/upload` takes multipart fields: `submissionId`, `questionId`, `durationSeconds` (1 to 60) and `file`. The api checks, in order:

1. The submission belongs to the caller and is `inProgress`, and the question is a `recitation` item of it.
2. The file is at most 3 MB (413).
3. `durationSeconds` is at most 60: 400 "Recordings can be up to 60 seconds."
4. The MIME type is `audio/webm`, `audio/ogg`, `audio/mp4` or `audio/mpeg` (415).

It then writes the file to the Storage bucket `recordings` and the row in [07-data-model.md](07-data-model.md#recordings), deletes any earlier recording for the same item, and returns `{recordingId}`. The client saves that id as the item's answer through `save-answers`. A hand-in with a recitation item sets `waitingForTeacher`.

### Playback (A-18, B-12)

1. A teacher of the class calls `get-play-link`. The api checks `TryGetTaughtClass`, writes `recordingPlayed` and returns `{url, mimeType, durationSeconds, expiresAt}`. The URL holds a token valid for 5 minutes.
2. The `<audio>` element loads `GET /recordings/audio?token=`. The endpoint checks the signature and the expiry (401 otherwise), opens a seekable stream from Storage and answers 200, or 206 for a range request, with `Accept-Ranges: bytes`, the stored `Content-Type` and `Cache-Control: private, no-store`.
3. After 60 days the nightly tick deletes the file. The answer shows "Recording deleted" and the teacher's mark stays.

## Decisions this file adds

- API-01 The route style above: GET reads with a query string, POST writes, `/api/v1/{area}/{action}`, no ids in paths.
- API-02 A ninth event, `EvidenceChanged`, covers overrides, voids, exemptions and placements, so one path leads from evidence to progress. XP flows from `ProgressChanged`. Attendance and Helper awards write XP through `XpLedger` in the api and then publish `XpAwarded`.
- API-03 An exam is never auto-returned. Other fully auto-marked work is returned at hand-in.
- API-04 The result screen polls `outcome` once a second for up to 15 seconds, so the XP count-up starts when the worker finishes.
- API-05 A teacher cannot approve a question or lesson they created.
- API-06 A recording uploads only when the student taps "Use this recording", is at most 3 MB and 60 seconds, and cannot be played back by the student afterwards.
- API-07 Playback uses a 5-minute signed link, because `<audio>` cannot send a header.
- API-08 A re-mark is another `return` call. `markVersion` goes up and the evidence is replaced.
- API-09 The Helper award has a route (`/xp/award-helper`) but no feature id in the brief. The tickets need to place its button.
- API-10 Scheduler jobs guard themselves with a unique `auditLog` entry, and the nightly tick republishes lost marks (`RepublishMissedMarks`).
- API-11 The PIN reset email names the student and who reset the PIN, and never contains the PIN.
