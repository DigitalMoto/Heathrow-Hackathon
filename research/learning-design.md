# Learning design: adaptive curriculum, gamification and leaderboard

Written 27 November 2026. Every number is a starting value to tune on demo data, not a validated one. "Not confirmed" marks what I could not verify.

Core decisions: no ML and no LLM. Mastery is replayed from stored evidence, so re-marks are safe and a teacher can read the trace. Boards rank capped effort XP, never mastery. Stars are never taken away.

---

## Part 1: Adaptive curriculum model

### 1.1 Research, and what we took from it

| Idea | What it says | Our use |
|---|---|---|
| Mastery levels | Khan Academy: Not started, Attempted, Familiar, Proficient, Mastered; a skill moves up and down with results ([help page](https://support.khanacademy.org/hc/en-us/articles/5548760867853); search summary only, thresholds not confirmed) | Five bands; the top two need confidence |
| Moving average, Elo | Recent results count more. Elo updates by surprise, allows partial credit and shrinks the step as answers accumulate, `U(n) = a/(1+bn)`, a=1, b=0.05 in cited studies; it assumes many answers per item ([Pelánek 2016](https://www.fi.muni.cz/~xpelanek/publications/CAE-elo.pdf)) | The shrinking step and a difficulty shift. No learned item difficulty: 10 to 30 students are too few, so teachers label it |
| Bayesian knowledge tracing | Hidden mastered state: prior, learn, guess, slip; usual caps guess 0.3, slip 0.1 ([explainer](https://www.cs.williams.edu/~iris/res/bkt-balloon/index.html), [paper](https://ar5iv.labs.arxiv.org/html/2105.00385)); a 0.95 cutoff is not confirmed | Rejected: needs right/wrong data and fitted parameters; a teacher cannot read a posterior |
| Leitner, SM-2, FSRS | Leitner: a pass moves a card up a box, a miss returns it to box 1 ([page](https://en.wikipedia.org/wiki/Leitner_system), not re-read). SM-2: 1 day, 6 days, then times an easiness factor from 2.5 ([slides](https://cel.cs.brown.edu/csci-1377-s26/03_Mnemonics_II.pdf), search excerpt). FSRS-4.5: `R = (1 + 19/81 * t/S)^-0.5`, so R = 0.9 when t = S ([wiki](https://github.com/open-spaced-repetition/awesome-fsrs/wiki/The-Algorithm)) | Five Leitner boxes, fixed gaps; review due near 90% recall |
| Prerequisite graphs | Knowledge space theory: a learner is "ready" when all prerequisites are known ([overview](https://en.wikipedia.org/wiki/Knowledge_space)) | A "ready" test for new subtopics |

### 1.2 Evidence (step 1)

One event per submission per subtopic, built from the marked items tagged with it. An item with k tags counts 1/k for each.

Fields: `id, studentId, classId, subtopicId, sourceType, sourceId, markVersion, itemCount, marksAwarded, maxMarks, score, difficulty, weight, attempt, isLate, occurredAt, voidedAt, supersedesId, createdBy`.

- `score = marksAwarded / maxMarks`; partial marks need nothing special. A recitation rating of 1 to 5 becomes 0.2 to 1.0.
- `difficulty` is 30, 50 or 70 (easy, medium, hard). `adjusted = clamp(100*score + 0.5*(difficulty - 50), 0, 100)`.
- `weight = sourceWeight * attemptFactor * itemFactor`. Source weights: exam 1.0, teacherGrade 1.0, recitation 0.9, homework 0.7, diagnostic 0.6, practice 0.4. Repeat attempts 0.5. `itemFactor = min(1, 0.4 + 0.2*itemCount)` for question sets (one question counts 0.6), 1.0 otherwise.

### 1.3 Mastery, confidence, status (step 2)

Replay the non-void events in `occurredAt` order from `M = 30`, `E = 0` (evidence mass, about the number of full-weight results). For each event, using E from before it:

`step = max(0.2, 0.6/(1 + 0.3*E)) * weight`; `M = M + step*(adjusted - M)`; `E = E + weight`.

Early results move mastery most, the Elo uncertainty shape. `confidence = min(1, E/3) * (0.4 + 0.6 * 0.5^(daysSinceLastEvidence/45))`. The worker keeps the last eight steps as `trace`, so a teacher can open "Why this number?".

Status, first that fits: **Mastered** (M at least 90, E at least 3, confidence at least 0.6); **Secure** (M at least 70, E at least 2); **Practising** (M at least 40, or M at least 70 with E under 2); **Learning** (has evidence, M under 40); **Not started** (E = 0). Mastered falls to Secure after about 70 days without evidence; a review restores it.

**Struggling** is a flag, recomputed each time: the last two results (different submissions, weight at least 0.3) both have `adjusted` under 50, or M is under 35 with E at least 2.

**Roll-up.** Topic mastery is the `importance`-weighted mean of its opened subtopics that have content (unstarted counts 0); subject likewise; same cut-offs, no gate. Heatmap cell: mean mastery of students with evidence, % struggling, % not started; hatched when there is no content.

Fields: `SubtopicProgress { studentId, subtopicId, mastery, evidenceMass, confidence, status, bestStatus, isStruggling, reviewBox, nextReviewAt, lastEvidenceAt, trace[] }`; topic and subject progress `{ mastery, coverage, status, strugglingCount }`; `Subtopic { topicId, subjectId, order, importance, prerequisiteIds[], hasContent }`; `ClassScheme { classId, subtopicId, openedAt }`.

### 1.4 Decay and review (step 3)

Mastery does not decay; confidence does. On first reaching Secure or Mastered a subtopic gets `reviewBox = 1` and `nextReviewAt = now + 3 days`. Gaps by box: 3, 7, 14, 30, 60 days. Later evidence: `adjusted` 70 or more moves up a box (max 5), under 60 returns to box 1, 60 to 69 holds. Then `nextReviewAt = occurredAt + gap[box]`. M under 70 clears the box. Due means `now >= nextReviewAt`.

### 1.5 Next up (step 4)

`priority = tierBase + 100*urgency`, urgency 0 to 0.99, highest first.

| Tier | Base | Urgency | Why line (fixed template) |
|---|---|---|---|
| Homework or exam due | 500 | overdue 0.99, else `max(0.05, 0.9*(1 - hoursLeft/168))` | "Due Thursday: {title}. It practises {subtopic}." Late: "{title} was due Tuesday. Late work still counts." |
| Focus point | 400 | `0.5*(1-M/100) + 0.3*pinned + 0.19*min(1, daysOpen/14)` | "{Teacher} picked {subtopic} for you: {note}." |
| Struggling | 300 | `0.99*(1-M/100)` | "{Subtopic} is tricky right now. A short practice will help." |
| Review due | 200 | `0.7*min(1, daysOverdue/gap) + 0.29*(1-M/100)` | "You secured {subtopic} {n} days ago. A quick refresh keeps your stars shining." |
| Build up | 150 | `0.99*(1-M/100)` | "One more good result makes {subtopic} secure." |
| New | 100 | `0.99 - 0.02*index` in scheme order | "You are ready for {subtopic}. You have finished {prerequisite}." |

One card per subtopic: the highest tier wins and other reasons join the line. One New card at a time, only if the subtopic is opened in the class scheme (or unlocked for this student) and every prerequisite has `mastery >= 60`. Show five cards, the first large. Compute on read. "Build up" is my addition to the owner's order: finish what you started first. Student wording never says "struggling".

### 1.6 Focus points (step 5)

Fields: `FocusPoint { id, scope, studentId, classId, subtopicId, kind, status, isPinned, note, dueAt, createdBy, createdAt, resolvedAt, dismissedUntil }`.

- **Create:** Struggling turns on; a Secure or Mastered subtopic gets an exam or teacher result with `adjusted` under 50 (`slipped`); a prerequisite sits under 60 for 14 days while a subtopic needing it is open (`blocking`); 40% of a class, at least 3 students, is Struggling on one subtopic (a class point, "Reteach?" on the heatmap). One open point per student and subtopic.
- **Update:** each new result refreshes the scores and urgency.
- **Close:** Struggling off and latest `adjusted` 70 or more resolves it; 42 days without evidence expires it.
- **Teacher:** add one (student or class, note, due date), pin it (never auto-closed, first among focus cards), edit, set homework from it, resolve, or remove it (not recreated for 14 days unless two new low results). The student reads "Your teacher would like you to practise {subtopic}".

### 1.7 Worker update and overrides (step 6)

On `submission.marked` the worker: (1) voids old events for the `sourceId` and writes new ones, keyed `submissionId:subtopicId:markVersion` so retries are safe; (2) replays each affected student and subtopic; (3) rebuilds topic and subject progress; (4) runs the focus point rules; (5) writes XP, stars, achievements and board totals (Part 2); (6) publishes `curriculum.updated` for notifications. A nightly tick lowers confidence, flags reviews due and rolls streaks. Records changed: evidence, subtopic, topic and subject progress, focus points, XP, achievements, notifications.

Build order for one developer, about a day: the calculator (a pure function of the events; the worked example is its unit test), then the worker, the Next up read, focus points and the nightly tick.

**Teacher overrides** (audit-logged with who, when, why): set a level (an `override` event: M becomes the value, E at least 2); void an event; exempt a subtopic for one student; open, lock or unlock a subtopic for the class or one student; re-mark; edit prerequisites and importance; manage focus points.

### 1.8 Cold start (step 7)

Every subtopic starts Not started; the prior of 30 is never shown. Teacher placement per subject: Beginner writes nothing; Some knowledge writes a `placement` event (score 0.5, weight 1.0, M about 42); Confident (score 0.8, M 60). Both land in Practising, so only real work makes a subtopic Secure. A diagnostic quiz of 6 to 8 items per subject covers each topic's first subtopic (source `diagnostic`).

### 1.9 Worked example (step 8)

One student. S1 Throat letters, S2 Noon sakinah and S3 Madd (both need S1) are open from day 0, each starting at M = 30. Every event is 3 or more questions. On day 10 the teacher sets a Madd homework due day 15; on day 11, an individual homework on S2.

| Day | Evidence | Subtopic after | Next up (priority) |
|---|---|---|---|
| 1 | Homework, S1, 80%, medium (w 0.7) | S1: step 0.42, M 51.0, E 0.7, Practising | Build up S1 (198). S2, S3 locked: S1 under 60 |
| 3 | Practice quiz, S1, 90%, easy, adjusted 80 (w 0.4) | S1: step 0.198, M 56.8, E 1.1, Practising | Build up S1 (193) |
| 6 | Exam, S1, 100%, medium (w 1.0) | S1: step 0.451, M 76.3, E 2.1, confidence 0.70, Secure; review box 1, due day 9 | New S2 (199). S3 waits |
| 8 | Homework, S2, 20% (w 0.7) | S2: M 25.8, Learning; one low result, no flag | Build up S2 (223), New S3 (199) |
| 10 | Practice quiz, S2, 30% (w 0.4) | S2: M 26.6, Learning, now Struggling; focus point opens | Homework S3 (526), Focus point S2 (437), Review S1 (230, one day late) |
| 13 | Individual homework, S2, 80% (w 0.7) | S2: step 0.316, M 43.5, Practising; flag off, focus point resolved | Homework S3 (564, due in 2 days), Review S1 (277), Build up S2 (206) |

### 1.10 Parameters and edge cases (step 9)

| Group | Defaults |
|---|---|
| Prior, step | `priorMastery` 30; `stepStart` 0.6, `stepDecay` 0.3, `stepFloor` 0.2 |
| Weights | as in 1.2; difficulty 30/50/70, shift 0.5 |
| Confidence | full at E 3; half-life 45 days; floor 0.4 |
| Bands, flag | 40, 70 (E 2), 90 (E 3, confidence 0.6); Struggling under 50 twice (weight 0.3 or more), or M under 35 with E 2 or more |
| Review | gaps 3, 7, 14, 30, 60 days; pass 70, fail under 60; prerequisite gate 60 |
| Next up, focus | bases 500/400/300/200/150/100; five cards; class trigger 40% and 3 students; expire 42 days; dismissed 14 days; blocking 14 days |

- **Late work** counts in full for mastery: lateness is behaviour, not knowledge. Only the on-time XP bonus is lost.
- **Retake:** repeat attempts weigh 0.5; the gain shows as a personal best.
- **Re-mark:** old events void, new ones keep the original `occurredAt`, replay runs. XP earned stays.
- **No content:** `hasContent = false` hides the subtopic from Next up and roll-ups; a teacher recitation mark makes it active.
- **Long break:** mastery stays, confidence falls; cap review cards at 2 a day in the first week back.

---

## Part 2: Gamification and the leaderboard

### 2.1 What the research says

- **Overall.** A meta-analysis found gains in cognitive (g = 0.49) and motivational (g = 0.36) outcomes, less stable for behaviour; mixing competition and cooperation looked useful ([Sailer and Homner](https://link.springer.com/article/10.1007/s10648-019-09498-w), search summary). Take: a class goal beside the board.
- **Leaderboards can backfire.** Two courses with the same material, one with a leaderboard and badges added, were followed over four time points; the gamified course had lower motivation, satisfaction and empowerment ([excerpts](https://pmc.ncbi.nlm.nih.gov/articles/PMC8916940); probably Hanus and Fox 2015, university students, not confirmed). Take: effort-based points, easy opt-out.
- **Neighbour boards.** In online classes, boards comparing a learner with neighbours raised engagement more than absolute boards (search excerpt; the source is [this](https://par.nsf.gov/servlets/purl/10510520) or [this](https://hub.hku.hk/bitstream/10722/368255/1/content.pdf), not matched). A 2020 conference paper on Finnish students found rivalry hurt collaboration among below-average learners ([paper](https://trepo.tuni.fi/bitstream/10024/130150/1/GaLA_Conf_2020_paper_leaderboard.pdf), excerpt). Take: top 10 plus neighbours, never the bottom.
- **Rewards.** Across 128 experiments, expected tangible rewards lowered intrinsic motivation, tending to harm children more than college students ([Deci, Koestner and Ryan 1999](https://pubmed.ncbi.nlm.nih.gov/10589297/)). Take: no real prizes for rank.
- **Self-determination theory.** Autonomy, competence and relatedness sustain motivation ([overview](https://selfdeterminationtheory.org/theory/), background knowledge, not fetched). Take: choice, visible progress, a class goal.
- **Gap.** I found no controlled study of leaderboards or streaks for under-12s or in a madrasah. The age rules below are judgement.

### 2.2 Faith fit and harm reduction

- **Framing.** Call the main board "Race to Good". Quran 2:148: "So race to [all that is] good" ([Quran.com API](https://api.quran.com/api/v4/verses/by_key/2:148?translations=20&fields=text_uthmani); 5:48 not re-checked). Use it as a title only. No "beat", "winner" or "loser"; praise names effort.
- **Imagery.** No people or animals in avatars, badges, mascots, confetti or bought animation packs. Use Arabic letters on tiles, geometric patterns, lanterns, books, pens, plants, stars and moon phases. Scholarly views differ and I did not research them: treat it as a rule, not a setting.
- **Sound.** Off by default; opt-in per device; short non-musical clicks only. Scholarly views on music not researched.
- **Visibility.** Boards show display name, avatar tile, level and weekly XP. The school board (if switched on) ranks classes by average weekly XP per active student and lists the top 10 students with their class. No board shows mastery, grades, others' stars or Struggling flags; only the student and the teacher see those.
- **Names and opt-out.** Teacher-set display name (first name and initial, or a safe nickname). A student or teacher can opt a student out of boards; XP and own progress stay.

### 2.3 XP rules

XP rewards effort and regularity. The score bonus is a small part of each award, so a steady student who struggles can top a weekly board.

| Action | XP | Limit |
|---|---|---|
| Hand in homework | 20, +5 on time, +`round(10*score)` | once per homework |
| Sit an exam | 30 + `round(20*score)` | once per exam |
| Finish a practice quiz | 10 | 30 a week per subtopic |
| Pass a review | 15 | once per due date |
| Attend a class (marked present) | 10 | once per class day |
| Recitation marked | 10 + 4 per rating point | per mark |
| Move up a status band | 25 | once per band per subtopic |
| Personal best on a subtopic | 10 | once a week per subtopic |
| Resolve a focus point | 30 | per focus point |
| Finish "Today's three" (top three Next up cards) | 20 | once a day |
| Class goal reached | 20 to each student who gave 50 XP or more | per goal |
| Teacher "Helper" award | 15 | 2 a week per student |

Caps: 150 XP a day from automatic sources; 600 a week counts on boards (`boardXp`); the rest still counts for levels. A repeat attempt earns nothing except a personal best; a re-mark never removes XP. Levels: `xpForLevel(n) = 50*n*(n-1)`: level 2 at 100, 5 at 1,000, 8 at 2,800 (about a term at 250 XP a week), 10 at 4,500. Record: `XpEntry { studentId, classId, kind, points, refId, earnedAt, countsOnBoard }`.

### 2.4 Stars

Subtopic: Practising 1, Secure 2, Mastered 3; Learning shows a sprout, no star. The count shown is the best band ever reached (`bestStatus`). If the current band is lower (stale work), the extra star dims and a review card appears; passing the review re-lights it. Topic and subject stars are `round(mean of subtopic stars)` over opened subtopics, unstarted counting 0.

### 2.5 Achievements (34)

Ten three-tier ladders (30) and four single bronze achievements.

| Name | Category | Bronze / Silver / Gold |
|---|---|---|
| Istiqamah (steady effort) | Consistency | 3 / 6 / 12 streak weeks |
| Star Collector | Mastery | 10 / 30 / 60 stars held |
| Topic Master | Mastery | 1 / 3 / 6 topics at 3 stars |
| Homework Hero | Effort | 5 / 15 / 40 homeworks handed in |
| Bounce Back | Effort | 70% or more straight after under 50% on the same subtopic: 1 / 3 / 8 times |
| Careful Reciter | Quran | recitation rating 4 or 5: 3 / 10 / 25 times |
| Hifz Steps (memorising the Quran) | Quran | teacher confirms portions memorised: 1 / 5 / 15 |
| Muraja'ah (revising what you memorised) | Quran | review passes on Quran subtopics: 5 / 15 / 40 |
| Team Player | Helping the class | class goals you gave 50 XP or more to: 1 / 3 / 6 |
| Kind Helper | Helping the class | teacher Helper awards: 1 / 3 / 6 |

Singles: **Bismillah** (finish your first Next up card; Effort), **First Star** (Mastery), **Fresh as New** (pass your first review; Mastery), **Welcome Back** (3 cards in the week after 2 or more weeks away; Consistency).

### 2.6 Leaderboards

| Board | Metric | Window |
|---|---|---|
| Weekly race | `boardXp` | Monday to Sunday, school time; resets weekly, archived |
| Term race | sum of the best 8 weekly totals in a 12-week term | term |
| Most improved | mastery points gained: sum of positive subtopic changes, each capped at +30; 2 or more results | weekly |
| Class goal | class `boardXp` against a target (default 100 per student) | weekly |
| School race | classes by average XP per active student; top 10 students | weekly, term |

- **Ties.** Equal XP shares a rank ("joint 2nd"); order inside a tie by active days, then name. The podium shows tied students side by side.
- **Student view.** Top 10 named. Anyone outside it sees their own row, the two rows above and the XP gap to the next one up, and nothing below; the tail is never shown to students. Teachers see the full list. Class `mode`: `goalOnly` (class goal and own progress), `kind` (the top 10 view), `full` (adds term, school, Most improved). By age, as judgement: 5 to 7 `goalOnly`, 8 to 11 `kind`, 12 to 16 `full`.
- **New and absent.** Students appear on their first XP; a teacher can tag "away". Best-8 scoring means missed weeks, breaks and late joiners are not punished. Away and hidden students still count towards the class goal.
- **Teachers can** hide a student or a board, show tiers instead of ranks (Leading, Rising, Starting), mark break weeks, set the goal, reset a weekly board (archived) and pause boards in exam weeks. Fields: `BoardSettings { classId, mode, hiddenStudentIds[], hiddenBoards[], goalTarget, breakWeeks[] }`.

### 2.7 Streaks

A streak counts weeks, not days. A week is active when the student has `min(2, classesPerWeek)` active days (a day with a finished card or an attended class). Teacher break weeks are skipped. Two grace passes a term cover a missed week; an excused absence freezes it. After that a missed week halves the streak (rounded down); the best streak is kept. Show a chain of tiles, not flames; a grace pass is a paused link. Store `currentWeeks`, `bestWeeks`, `gracePassesLeft`.

### 2.8 Presentation

Versions and licences: npm registry, 27 November 2026.

| Library | Licence | 3-day verdict |
|---|---|---|
| Motion (`motion`, formerly Framer Motion) 14.14.0 | MIT | Use: rank glide, count-up, podium, rings |
| canvas-confetti 1.9.4 | ISC | Use: bursts, custom shapes with `shapeFromPath` |
| AutoAnimate (`@formkit/auto-animate`) 0.11.0 | MIT | Optional: one-line list animation |
| dotLottie React 0.22.3, lottie-web 5.13.0 | MIT (runtime) | Skip: asset hunt; files may hold people or animals; asset licences not confirmed |
| Rive (`@rive-app/react-canvas`) 4.41.0 | MIT (runtime) | Skip: needs the editor; its terms not confirmed |

**Reduced motion.** Motion's `reducedMotion="user"` on `MotionConfig` disables transform and layout animations and keeps opacity and colour; `useReducedMotion()` returns a boolean; `"always"` and `"never"` allow a student override ([docs](https://motion.dev/docs/react-accessibility)). Give every animation a colour or opacity fallback. canvas-confetti ignores the setting unless `disableForReducedMotion: true` is passed; the default is false ([README](https://github.com/catdad/canvas-confetti)). Add a setting "Motion: Auto, Calm, Full".

**Six signature animations**

1. **Podium rise.** Three geometric tiles grow from the baseline (`scaleY` 0 to 1, spring stiffness 140, damping 16) as 3rd, 2nd, 1st, 250 ms apart. Avatars drop in after landing; XP counts up over 900 ms. The 1st tile gets a light sweep every 6 s (not under Calm).
2. **Rank glide.** Rows keyed by `studentId` use Motion's `layout` with a spring (stiffness 300, damping 30). A moved row lifts, tints for 600 ms and shows an "up 2" chip for 3 s. Under Calm the rows jump; tint and chip stay.
3. **Count-up and ring.** After a mark, "+35 XP": `animate(0, 35, { duration: 0.8, onUpdate })` writes the number in tabular digits. The level ring (SVG circle, `pathLength`) fills over 700 ms; reaching 1 starts the level-up.
4. **Level-up burst.** Dim overlay; the level badge, an eight-pointed star tile, scales 0 to 1.15 to 1 while turning 45 degrees; three rings expand (scale 0.6 to 2, opacity 0.5 to 0, 700 ms, 120 ms apart); canvas-confetti fires about 70 star and circle particles. Tap or 3.5 s dismisses. Calm: fade only.
5. **Star light-up.** The outline fills gold left to right (clip-path wipe, 400 ms), the star pops (scale 1 to 1.3 to 1) and six four-point sparkles fade over 500 ms. A dim star (review due) pulses slowly (opacity 0.7 to 1, 4 s), off under Calm.
6. **Class mosaic and class screen.** The class goal is a mosaic of 36 geometric tiles; each 1/36 of the target lights one, centre outwards. On completion it pulses once and a banner slides in with a small burst. The class screen is full-screen (Fullscreen API), text at least 28 px, rotating every 12 s through podium, mosaic, Most improved and the streak chain; it polls every 15 s, a key hides names, no sound.
