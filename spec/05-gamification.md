# Gamification

This file defines XP, levels, stars, achievements, boards, the class goal, streaks, the notifications gamification raises and the animations. It covers C-09 to C-16 and C-18, the XP side of B-17 and the consumers that follow `ProgressChanged`. Part 2 of [learning-design.md](../research/learning-design.md) is its base (D-30), and [04-learning-model.md](04-learning-model.md) supplies its inputs. A research number that changes here comes with a one-sentence reason. Tags such as GF-01 mark rules that nobody had settled before, and [Decisions made here](#decisions-made-here) lists them.

## Principles

- Effort over rank (D-07). Boards rank `boardXp`, effort XP with daily and weekly caps. The score bonus is a small part of each award, so a student who finds the work hard can still top a week by doing it. Stars show mastery separately and never appear on a board.
- The kind view (D-06, D-31). Students see the top 10 and their own row with the two rows above it, never the bottom. Teachers see the full list and can hide a student. Each class has a board mode.
- Faith fit (D-32, D-33). Avatars, badges, mascots, confetti and animations hold no image of a person or an animal. Use Arabic letters on tiles, geometric patterns, lanterns, books, pens, plants, stars and moon phases. Sound is off by default. The app gives no prize for rank, and recognition stays inside the app. The weekly board is called Race to Good after Quran 2:148, "So race to [all that is] good" (Sahih International). It is a title only, and the app never writes "beat", "winner" or "loser".
- Privacy (D-25, D-34). A board row holds a display name, an avatar tile, a level and XP. An avatar is one tile from a fixed set of 24 (D-67), with no uploads. Students cannot message each other, and a student can leave the boards (C-18).

## XP

Every award is an `XpEntry`. The `XpAwarder` consumer writes most of them, and the API writes attendance and Helper XP through `XpLedger`. The numbers are in `gamification.config.json` ([below](#configuration)).

| `kind` | Action | XP | Limit (`refId`) |
|---|---|---|---|
| `homework` | Homework returned | 20, +5 on time, +`round(10*score)` | once per submission (`submissionId`) |
| `exam` | Exam returned | 30 + `round(20*score)` | once per exam (`submissionId`) |
| `practice` | Practice set or diagnostic returned | 10 | a practice set pays 30 a week per subtopic and needs three answered questions; a diagnostic pays once per assignment (`submissionId`) |
| `review` | Review pass ([04](04-learning-model.md#review-boxes-and-due-reviews)) | 15 | once per due date (`subtopicId:nextReviewAt`) |
| `attendance` | Marked present (B-18) | 10 | once per class day (`classId:date`) |
| `recitation` | Recitation marked | 10 + 4 per rating point | once per mark (`recitationMarkId`) |
| `bandUp` | `bestStatus` reaches Practising, Secure or Mastered, once for each band passed | 25 | once per band per subtopic (`subtopicId:band`) |
| `personalBest` | Personal best on a subtopic | 10 | once a week per subtopic (`subtopicId:isoWeek`) |
| `focusResolved` | A focus point closed by the rules | 30 | once per point (`focusPointId`) |
| `todaysThree` | Finish Today's three | 20 | once a day (`date`) |
| `classGoal` | Class goal reached, for each student who gave 50 XP or more | 20 | once per goal (`classId:weekStart`) |
| `helper` | Teacher Helper award | 15 | two a week per student (`awardId`) |

`score` is the submission's whole marks share, `marksAwarded / maxMarks` over all items. A submission pays when it is returned, because marks count from return (GF-01, D-54). Late work earns everything except the on-time 5. A personal best is a result whose raw score beats every earlier result on that subtopic, and it needs one earlier result. Today's three is three hand-ins on one school day, each from a different Next up card (distinct `cardKey`, see [Next up](04-learning-model.md#next-up)), and it pays when the third is returned. A teacher gives a Helper award in one tap with no text (D-34, D-78). A teacher's own resolve of a focus point pays nothing (GF-17).

Caps apply per student, by day and week in the school's time zone:

- Automatic XP stops at 150 a day. The entry that crosses the cap is trimmed (a 30 XP award at 140 earned pays 10) and the rest of the day pays nothing. `classGoal` and `helper` sit outside the daily cap.
- 600 XP a week counts on boards. An entry counts in full while the week's board XP before it is under 600, so a week can end a few XP over. After that an entry has `countsOnBoard = false`, and it still counts for levels (GF-02).
- When the daily cap bites, the result screen says "You have earned today's XP. Your work still counts for your stars." When the weekly cap bites it says "Your board XP is full this week. Extra XP still counts for your level."

```
xpForLevel(n) = unit * n * (n - 1)
level         = floor((1 + sqrt(1 + totalXp / (unit / 4))) / 2)
```

With `unit` 50, level 2 starts at 100 XP, level 5 at 1,000, level 8 at 2,800 (about a term at 250 XP a week) and level 10 at 4,500. Level n to n+1 costs 100n XP, and the ring shows progress to the next level.

```
XpEntry      { id, schoolId, studentId, classId, kind, points, refId, earnedAt, countsOnBoard, dayKey, weekStart }
studentStats { schoolId, studentId, totalXp, level, currentWeeks, bestWeeks, gracePassesLeft, lastActiveOn, returnedAt, lastRolledWeek, graceTermId, motion, sound, isOnBoards }
```

`xpEntries` has a unique index on `{schoolId, studentId, kind, refId}`. `classId` is the class of the work, mark or session, and for XP with no class of its own the student's class (GF-03, D-50).

Anti-farming checks:

- The server alone computes XP. The client sends no points.
- Each entry has a unique key, so a redelivered message adds nothing.
- An empty hand-in (every answer blank) and a practice set with fewer than three answered questions earn nothing.
- A repeat attempt earns nothing except a personal best. A re-mark never adds or removes XP, and no entry is ever deleted.
- Practice pays three times a week per subtopic. Band, personal best and review XP pay once per key.
- Attendance, recitation and Helper XP come only from a teacher's action. Placement, overrides, voids and seed evidence pay nothing.
- Days and weeks follow `schools.timeZone`, never the device clock.

## Stars

Stars show the best band a student has reached on a subtopic. The count never falls.

| Best band (`bestStatus`) | Stars | Shown as |
|---|---|---|
| Mastered | 3 | three gold stars |
| Secure | 2 | two gold stars |
| Practising | 1 | one gold star |
| Learning | 0 | a sprout |
| Not started | 0 | an outline |

`StarsFor(status)` gives the stars for a band. Held stars are `StarsFor(bestStatus)`. `bestStatus` rises on results only, so a placement or a teacher's level gives no star. The worker never lowers it, so a re-mark or a void never takes a star away ([LM-21](04-learning-model.md#decisions-made-here)).

A star goes dim when the work has gone stale, in two cases. The first is a due review, which dims the subtopic's top held star. The second is a band that has fallen below the best, because Mastered slid to Secure on day 72 without evidence or a poor result pulled mastery under a cut-off. That dims every held star above the current band. Lit stars are the held stars minus the dim ones. A review pass and further good results light them again.

Topic and subject stars are `round(mean of subtopic stars)` over opened subtopics with content, half up, with unstarted subtopics counting 0. The held count and the lit count are each rolled up this way, and both are stored on `topicProgress` and `subjectProgress` as `stars` and `litStars`. Star Collector counts held stars summed over all subtopics. A student sees only their own stars, and staff see a student's stars on that student's page. No board shows stars (D-07).

## Achievements

There are 34 achievements, made of 10 ladders with bronze, silver and gold tiers (30 tiers) and four single bronze achievements. They give no XP (GF-14). Arabic terms appear in plain transliteration with their meaning.

| Id | Name | Meaning | Category | Rule (`counter`) | Bronze | Silver | Gold |
|---|---|---|---|---|---|---|---|
| `istiqamah` | Istiqamah | keeping at it, staying consistent | Consistency | `bestStreakWeeks`: best streak, in weeks | 3 | 6 | 12 |
| `star-collector` | Star Collector | none | Mastery | `starsHeld`: held stars over all subtopics | 10 | 30 | 60 |
| `topic-master` | Topic Master | none | Mastery | `topicsAtThreeStars`: topics with 3 held stars | 1 | 3 | 6 |
| `homework-hero` | Homework Hero | none | Effort | `homeworksHandedIn`: homework handed in and returned | 5 | 15 | 40 |
| `bounce-back` | Bounce Back | none | Effort | `bounceBacks`: 70% or more straight after under 50% on the same subtopic | 1 | 3 | 8 |
| `careful-reciter` | Careful Reciter | none | Quran | `carefulRecitations`: recitation marks rated 4 or 5 | 3 | 10 | 25 |
| `hifz-steps` | Hifz Steps | hifz: memorising the Quran | Quran | `portionsMemorised`: distinct portions on marks with `confirmsMemorised` | 1 | 5 | 15 |
| `murajaah` | Muraja'ah | revising what you have memorised | Quran | `quranReviewPasses`: review passes on Recite subtopics | 5 | 15 | 40 |
| `team-player` | Team Player | none | Helping the class | `classGoalsGiven`: class goals the student gave 50 XP or more to | 1 | 3 | 6 |
| `kind-helper` | Kind Helper | none | Helping the class | `helperAwards`: Helper awards received | 1 | 3 | 6 |
| `bismillah` | Bismillah | "in the name of Allah", said when starting something | Effort | `cardHandIns`: hand-ins that carry a `cardKey` | 1 | none | none |
| `first-star` | First Star | none | Mastery | `starsHeld` reaches 1 | 1 | none | none |
| `fresh-as-new` | Fresh as New | none | Mastery | `reviewPasses`: the first review pass | 1 | none | none |
| `welcome-back` | Welcome Back | none | Consistency | `welcomeBackHandIns`: hand-ins in the 7 days after `returnedAt` | 3 | none | none |

Counters are recomputed from the source collections (`xpEntries`, `recitationMarks`, `subtopicProgress`, `studentStats`), never kept as running totals, so a capped XP entry or a redelivered `XpAwarded` cannot change a count. The worker has one function per `counter` name, and an unknown name fails the load. An award is `{ schoolId, studentId, achievementId, tier, awardedAt, counterValue }` with a unique key on `{schoolId, studentId, achievementId, tier}`. A counter that jumps past several thresholds earns every tier at once, and only the highest plays the burst. A bounce back counts each low-then-high pair once, and a hifz portion counts once however often it is marked. The gallery shows the next tier and its target for each ladder.

`achievements.json` holds the definitions, one object per achievement:

```json
{
  "version": 1,
  "achievements": [
    {
      "id": "homework-hero",
      "name": "Homework Hero",
      "meaning": null,
      "category": "effort",
      "counter": "homeworksHandedIn",
      "tiers": { "bronze": 5, "silver": 15, "gold": 40 },
      "text": "Hand in {n} homeworks",
      "shape": "pen"
    }
  ]
}
```

| Field | Holds |
|---|---|
| `id` | kebab-case, unique |
| `meaning` | the English meaning of an Arabic term, or null |
| `category` | `consistency`, `mastery`, `effort`, `quran` or `helping` |
| `counter` | a counter name from the rule column |
| `tiers` | always `bronze`; ladders add `silver` and `gold` |
| `text` | the child-facing rule, with `{n}` replaced by the tier's number |
| `shape` | `lantern`, `book`, `pen`, `star`, `moonPhase`, `plant`, `letterTile` or `pattern`, which keeps every badge inside the faith-fit rule |

## Boards

| Board (`hiddenBoards` value) | Metric | Window | Shown in mode |
|---|---|---|---|
| Race to Good | weekly `boardXp` | Monday to Sunday, school time | `kind`, `full` |
| Term board (`term`) | sum of the best 8 weekly totals of a 12-week term | term | `full` |
| Most improved (`mostImproved`) | mastery points gained: each subtopic's gain capped at 30, summed, with two or more results in the week | week | `full` |
| School race (`school`) | classes by average weekly `boardXp` per active student, and the top 10 students with their class | week and term | `full`, and only when the school's board switch is on |

`BoardUpdater` keeps the current week's `boardWeeks` rows up to date from `xpEntries`. The weekly close ([08-api-and-events.md](08-api-and-events.md#weekly-board-close-c-10-c-14)) seals them, rolls streaks and opens the next week.

The term board counts the best `round(w * 8 / 12)` of a term's `w` non-break weeks, at least one, which gives 8 of 12 (GF-04). A missed week, a break or a late join costs only the weeks lost. Most improved gains `max(0, M at week end - M at week start)` per subtopic, starting from the prior 30 for a new subtopic. It lists names in order with no numbers (D-64), and a student's own line reads "You improved in {n} subtopics this week." Its rows store `improvementPoints` for ranking only. The School race groups classes by audience label, and a student sees only the group of their own class's label. Its class list shows the top three classes and the student's own class with the two above it (GF-08).

### The kind view

Let n be the number of students on the board: those with XP this week who are not hidden, not away and not off the boards. Students see `max(1, min(10, n - 2))` rows from the top, so a class of 12 or more shows 10 rows and a smaller one hides its last two places (GF-05). A student with no XP has no row. The board reads "Your first XP puts you on the board this week."

- Inside the top rows, the student's own row is marked "You".
- Outside them, the student sees the top rows, a gap marked "Your place", the two rows above their own, their own row and "{n} XP to the next place", without repeating a row. Nothing below their own row is ever sent to the client.
- Ranks read "3rd". Only upward moves show an "up 2" chip, and no "down" chip exists.
- A hidden student sees the board without a rank and their own weekly XP, with no message about hiding (D-64).

### Board modes and ties

| Mode | Students see | Default for |
|---|---|---|
| `goalOnly` | the class goal, their own level ring and streak, no ranked list | a class with a student in age band A (5 to 7) |
| `kind` | the goal and Race to Good in the kind view | every other class |
| `full` | `kind` plus the term board, Most improved and the School race | a teacher's choice |

The default is set from the class's students when its board is first read, and a teacher can change it at any time (D-31, GF-06). Teachers always see the full list in B-17. Equal `boardXp` shares a rank ("joint 2nd") and the next rank skips. Order inside a tie is active days, then display name, and the podium puts tied students side by side on one step.

### New and absent students, and teacher controls

A student appears on their first XP. Hidden students, students tagged away and students who left the boards (`isOnBoards` is false) are off the list, yet their XP still lights the class goal. Best-weeks scoring means missed weeks and late joins are not punished. No board is built on Hifz or recitation results (D-29). Recitation XP counts in `boardXp` like any other XP. Teachers control these through `boardSettings` (B-17):

```
boardSettings { classId, mode, hiddenStudentIds[], awayStudentIds[], hiddenBoards[], goalTarget, breakWeeks[], pausedWeeks[], useTiers, weekResetAt, boardLine }
```

- Mode, hide a student, tag a student away, and hide a board (`term`, `mostImproved` or `school`).
- Tiers instead of ranks (`useTiers`): Leading, Rising and Starting by thirds of weekly `boardXp`, names alphabetical inside a tier. Students see the Leading and Rising names and their own chip. The Starting names are for teachers only (GF-07).
- Break weeks: no board, no goal, skipped by streaks, left out of the term's week count. The term's own break weeks apply to every class. Paused weeks, which a teacher sets for exam weeks, hide Race to Good and Most improved while XP, the goal and streaks continue.
- Reset a week sets `weekResetAt` to now. The board then counts only later entries, and the earlier rows move to `archivedRows` on `boardWeeks`.
- Set the goal, start the class screen, and edit `boardLine`, the line under the board title (80 characters). It starts as "We learn to please Allah, not to beat each other."

Demo seed (A-06, X-01): the seed runs the XP and board rules for three past weeks, so `boardWeeks`, streaks and the class chain already hold data. It leaves the demo student a few XP behind the student ranked above, and the class goal just under a tile boundary, so one hand-in makes the board glide and lights a tile.

A board shows rank, display name, avatar tile, level and weekly XP. It never shows mastery, bands, grades, other students' stars, the Struggling flag, focus points, age band, hidden or away status, anyone below the viewer's own row, or how many students are hidden.

## Class goal and streaks

The class goal is a mosaic of 36 tiles. The target is `goalTarget` or 100 XP for each student in the class, counting hidden students and students who left the boards (GF-09). `tilesLit = floor(36 * min(1, total / target))`, where `total` is the class's `boardXp` for the week. Tiles light centre outwards in a fixed spiral. The goal is reached once, at 36 tiles.

`BoardUpdater` then sets `reachedAt` and pays `classGoal` XP, 20 each, to every student who has given 50 XP or more. A student who crosses 50 later in the week gets it then, once per goal, and it does not count on boards. `classGoals { classId, weekStart, target, total, tilesLit, reachedAt, giverIds }` records it, and `giverIds` holds the students at 50 or more so far. The class chain is the run of non-break weeks in which the goal was reached, and it is the only streak a shared screen shows (GF-10).

A streak counts weeks, not days:

- An active day is a day with at least one hand-in, or a class day on which the student was marked present (B-18). A week is active when it has `min(2, sessions a week)` active days (`streaks.activeDaysNeeded` is the 2).
- Break weeks are skipped. A week with an excused absence is frozen: it neither extends the streak nor breaks it, and it uses no pass. B-18 has an Excused state for this (D-69, GF-11).
- Two grace passes a term (`gracePassesLeft`, reset when a term starts) cover a missed week. The streak holds and the chain shows a paused link.
- With no pass left, a missed week halves the streak, rounded down. `bestWeeks` is kept.
- `returnedAt` is set when a student has an active day after 14 days or more without one (`nextUp.welcomeBack.awayDays` in `model.config.json`). It drives the welcome-back cap in [Next up](04-learning-model.md#next-up) and Welcome Back.

The chain is a row of tiles, one for each active week, and it never uses flames. The weekly close rolls each finished week once, and `lastRolledWeek` records the last one. The hand-in and attendance endpoints set `lastActiveOn` and `returnedAt` when the day's first activity arrives.

## The gamification consumers

After `ProgressUpdater` (or its two siblings) publishes `ProgressChanged`, these consumers run in turn ([08-api-and-events.md](08-api-and-events.md#events)). Each is idempotent, and each publishes its event on every delivery.

1. `XpAwarder` consumes `ProgressChanged`. It loads the cause and writes every XP kind the cause earns, in `earnedAt` order, with the caps applied and `AppendIfAbsent` on `{studentId, kind, refId}`. It recomputes `totalXp` and `level` from `xpEntries`, fills `submissions.outcome` for the result screen, and publishes `XpAwarded` even when no entry was earned. A `nightlyTick` or `evidenceChange` cause earns nothing.
2. `AchievementChecker` consumes `XpAwarded`, evaluates the counters and publishes `AchievementAwarded` for each new award.
3. `BoardUpdater` consumes `XpAwarded`, recomputes the class's `boardWeeks` rows and `classGoals`, pays the goal XP and publishes `BoardChanged`.
4. `XpLedger` serves the API. `MarkAttendance` and `AwardHelperXp` write their entry through it and publish `XpAwarded` themselves.

## Notifications

Gamification raises four notification types, all in-app, each through `NotificationRaised` and `NotificationComposer`. The `dedupeKey` makes a repeat harmless.

| `kind` | To | Raised by | Words | `dedupeKey` |
|---|---|---|---|---|
| `levelUp` | the student | `XpAwarder`, when `levelAfter` is above `levelBefore` | "You reached level {n}." | `level:{n}` |
| `achievementAwarded` | the student | `AchievementNotifier` | "You earned the {tier} {name} badge." A single: "You earned the {name} badge." | `achievement:{achievementId}:{tier}` |
| `classGoalReached` | the class's students | `BoardUpdater` | "Your class reached its goal this week." | `goal:{classId}:{weekStart}` |
| `helperAwarded` | the student | `AwardHelperXp` | "Your teacher gave you a Helper award. +15 XP." | `helper:{awardId}` |

These four are the only types gamification may raise, and a unit test fails the build if it raises another (GF-12). If Web Push is built (A-19), it stays off for students unless a teacher enables it. Gamification never sends:

- A streak-loss warning, a "keep your streak" reminder, or any message about a chain at risk.
- A countdown of any kind, including "hours left", "last chance" and "ends tonight".
- A rank message, such as "someone overtook you", "you dropped to 5th" or any comparison with a named student.
- A "we miss you" or come-back message. Welcome Back is shown in the app after the student returns.
- A message about the XP caps or a missed goal, beyond the line on the result screen.
- A sound or a vibration.

## Presentation

| Library | Version | Licence | Verdict |
|---|---|---|---|
| Motion (`motion`, formerly Framer Motion) | 14.14.0 | MIT | Use: rank glide, count-up, podium and ring, imported from `motion/react` |
| canvas-confetti | 1.9.4 | ISC | Use: bursts, custom shapes through `shapeFromPath` |
| AutoAnimate (`@formkit/auto-animate`) | 0.11.0 | MIT | Optional: one-line list animation in the notifications inbox |
| dotLottie React, lottie-web | 0.22.3, 5.13.0 | MIT (runtime) | Skip: asset hunt, files may hold people or animals, asset licences unconfirmed |
| Rive (`@rive-app/react-canvas`) | 4.41.0 | MIT (runtime) | Skip: needs the editor, terms unconfirmed |

Versions are from the npm registry on 27 November 2026.

### Motion setting and reduced motion

Settings (C-18) has Motion: Auto, Calm or Full, stored per student (D-66). Auto follows the device's `prefers-reduced-motion`. Calm always reduces, and Full never does, so when the device asks for less motion the setting reads "Your device asks for less motion. Full overrides it." (GF-13). The app wraps its tree in `MotionConfig` with `reducedMotion` set to `"user"`, `"always"` or `"never"`, and a hook `useMotionMode()` returns `"full"` or `"calm"`. Under Calm, transform and layout animations are off, opacity and colour changes stay, numbers appear at once, and canvas-confetti is not called. Under Auto it is called with `disableForReducedMotion: true`, because the library ignores the device setting otherwise.

Bursts and overlays never run on a screen that shows Quran text. They queue until the student reaches one that does not (GF-15).

### The six animations

| Animation | Full motion | Calm |
|---|---|---|
| 1. Podium rise (Race to Good, class screen) | Three geometric tiles grow from the baseline (`scaleY` 0 to 1, spring stiffness 140, damping 16) as 3rd, 2nd, 1st, 250 ms apart. Avatars drop in after each lands. XP counts up over 900 ms. The 1st tile gets a light sweep every 6 s. | Tiles fade in over 300 ms in the same order. Numbers show at once. The sweep is off. |
| 2. Rank glide (board rows) | Rows keyed by `studentId` use Motion `layout` with a spring (stiffness 300, damping 30). A row that moved up lifts, tints for 600 ms and shows an "up 2" chip for 3 s. | Rows jump. Tint and chip stay. |
| 3. Count-up and ring (result screen, home) | After a mark, "+35 XP": `animate(0, 35, { duration: 0.8, onUpdate })` writes the number in tabular digits. The level ring (SVG circle, `pathLength`) fills over 700 ms, and reaching 1 starts the level-up. | Number and ring jump to the new value. |
| 4. Level-up burst | A dim overlay. The level badge, an eight-pointed star tile, scales 0 to 1.15 to 1 while turning 45 degrees. Three rings expand (scale 0.6 to 2, opacity 0.5 to 0, 700 ms each, 120 ms apart). canvas-confetti fires about 70 star and circle particles. A tap or 3.5 s dismisses it. | The overlay and badge fade in and out over 300 ms. No rings, no confetti. |
| 5. Star light-up (result screen, curriculum) | The outline fills gold left to right (clip-path wipe, 400 ms), the star pops (scale 1 to 1.3 to 1) and six four-point sparkles fade over 500 ms. A dim star (review due) pulses slowly, opacity 0.7 to 1 over 4 s. | The star fills at once. No pop, sparkles or pulse. |
| 6. Class mosaic (home, class screen) | 36 geometric tiles. Each 1/36 of the target lights one, centre outwards: opacity 0.15 to 1 and scale 0.9 to 1 over 300 ms, 60 ms after the previous tile when several light together. On completion the mosaic pulses once (scale 1 to 1.04 to 1, 600 ms), a banner slides in from the top over 400 ms and stays 4 s, and a small burst of 30 particles fires (GF-16). | Tiles fade only. The banner fades in. No pulse, no burst. |

Confetti uses star and circle shapes in the app palette, and nothing else.

### Sound and the class screen

Sound is off by default and is a per-device switch in Settings (C-18, D-66). There are three clips, each under 120 ms and non-musical: a soft click for a star, a double click for a level-up and a tick when a count-up ends. They are synthesised with Web Audio, with no files: a 10 ms white-noise burst through a 2 kHz band-pass filter, gain 0.3 falling to 0.001 (GF-15). Sound plays only after a tap and never on the class screen.

The class screen (C-15) is a full-screen view for a projector, through the Fullscreen API, with text of at least 28 px. It rotates every 12 s, with a 400 ms crossfade, through the podium, the mosaic, Most improved and the class chain. It polls every 15 s and updates at once on `BoardChanged` when SignalR is up. The `H` key hides names and leaves avatar tiles, `Space` pauses the rotation, `F` toggles full screen and `Esc` leaves. The rotation follows the class's board mode: `goalOnly` shows the mosaic and the chain, `kind` adds the podium, and `full` adds Most improved. It never shows more rows than the kind view, and it shows no mastery, stars or individual streaks (GF-10).

## Configuration

`gamification.config.json` is the second of three config files in `backend/Services/Config/` ([07-data-model.md](07-data-model.md#config-files)), loaded the same way as `model.config.json` ([Parameters](04-learning-model.md#parameters)). Its keys are named after the tables above.

```json
{
  "xp": { "homework": { "base": 20, "onTimeBonus": 5, "scoreFactor": 10 }, "exam": { "base": 30, "scoreFactor": 20 }, "practice": 10, "practiceWeeklyPerSubtopic": 30, "practiceMinAnswered": 3, "review": 15, "attendance": 10, "recitation": { "base": 10, "perRatingPoint": 4 }, "bandUp": 25, "personalBest": 10, "focusResolved": 30, "todaysThree": 20, "todaysThreeHandIns": 3, "classGoal": 20, "classGoalMinGiven": 50, "helper": 15, "helperPerWeek": 2 },
  "caps": { "dailyAuto": 150, "weeklyBoard": 600 },
  "levels": { "unit": 50 },
  "boards": { "visibleTopMax": 10, "hiddenLastPlaces": 2, "termBestWeeks": 8, "termWeeks": 12, "mostImprovedCap": 30, "mostImprovedMinResults": 2, "goalPerStudent": 100, "goalTiles": 36, "schoolClassesShown": 3, "boardLineMaxLength": 80, "tierNames": ["Leading", "Rising", "Starting"] },
  "streaks": { "activeDaysNeeded": 2, "gracePassesPerTerm": 2 },
  "classScreen": { "rotateSeconds": 12, "pollSeconds": 15, "minTextPx": 28 }
}
```

## Decisions made here

| Id | Decision |
|---|---|
| GF-01 | A submission pays XP when it is returned, and `score` is its whole marks share |
| GF-02 | The daily cap trims the crossing entry; once the week's board XP reaches 600, later entries have `countsOnBoard` false |
| GF-03 | XP with no class of its own goes to the student's class |
| GF-04 | The term board counts the best `round(w * 8 / 12)` of `w` weeks: 8 of 12 |
| GF-05 | The kind view shows `max(1, min(10, n - 2))` rows, so the last two places never reach other students |
| GF-06 | A class defaults to `goalOnly` with a band A student, else `kind`; `full` is the teacher's choice |
| GF-07 | In tiers mode students see Leading and Rising names, and Starting names are staff-only |
| GF-08 | The School race groups by audience label and shows the top three classes plus the student's own |
| GF-09 | The goal target defaults to 100 XP a student, hidden students counted, and the goal XP is paid when the goal is reached and to later contributors |
| GF-10 | Shared screens show the class chain only, never an individual streak |
| GF-11 | An active day is a hand-in or a marked present; an excused absence freezes the week |
| GF-12 | Gamification may raise four notification types only, enforced by a test |
| GF-13 | Full motion overrides the device setting, and Calm shows numbers at once |
| GF-14 | Achievements give no XP, and their counters read source collections |
| GF-15 | Celebrations queue off Quran text screens, and sound is synthesised with Web Audio |
| GF-16 | Mosaic timings, class screen keys and rotation rules |
| GF-17 | Only rule-resolved focus points pay XP; Today's three needs three distinct `cardKey` hand-ins |
| GF-18 | The gamification numbers live in `gamification.config.json` |
| GF-19 | A student who leaves the boards is hidden, and their XP still counts towards the class goal |
