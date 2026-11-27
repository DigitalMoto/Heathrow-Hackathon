# Learning model

This file defines how Sabaq turns returned work and teacher listening results into each student's curriculum: mastery, status bands, the Struggling flag, review dates, Next up cards and focus points. It covers A-08 to A-12, A-16, A-17 and the worker side of A-05. It follows Part 1 of [learning-design.md](../research/learning-design.md) (D-27) and applies D-09, D-28 and D-29. A research number that changes here comes with a reason in one sentence. Rules that the research and the brief left open carry tags such as LM-01, listed in [Decisions made here](#decisions-made-here). XP, stars and boards are in [05-gamification.md](05-gamification.md), the collections in [07-data-model.md](07-data-model.md) and the events in [08-api-and-events.md](08-api-and-events.md).

## Purpose and principles

The model is a set of pure functions in `backend/Services/Learning/` (`LearningEngine`, `NextUp` and `FocusRules`, with no I/O) and a worker that calls them through `ProgressRebuild`. It uses no machine learning and no language model.

- Calculation only. The same evidence and `model.config.json` give the same numbers, in whatever order messages arrive.
- Replayed from evidence. Evidence is append-only, and progress is rebuilt by replaying it in `occurredAt` order, so a re-mark, a void or a late result leaves nothing stale.
- Explainable to a teacher. "Why this number?" lists the last eight steps in words, and every Next up card carries a fixed "why this is next" line.
- Overridable. A teacher can set a level, void evidence, exempt or lock a subtopic, and pin or remove a focus point. All of it is audit-logged.

The model is profiling under UK GDPR, so it never sets a grade alone and it stays inside the school's own service. Only the student, the class's teachers and the head see a curriculum (D-34). Mastery never appears on a board (D-07). Students never see the word Struggling.

## Evidence sources by subject kind

Each subject has a kind (D-28): `recite` for Qaida to Quran, Tajweed and Hifz, and `understand` for the rest. The seed sets it and the head can change it in B-04. Work counts from its return (D-54), which raises `SubmissionMarked`.

| Source (`sourceType`) | Written when | Recite subject | Understand subject |
|---|---|---|---|
| `exam`, `homework`, `practice` | a submission of that kind is returned | no | yes |
| `teacherGrade` | the teacher enters paper exam marks (B-19) | no | yes |
| `recitation` | the teacher saves a recitation mark, in class or from a recording | yes | yes |
| `diagnostic` | a diagnostic submission is returned, or a recitation mark has `isDiagnostic` | recitation marks only | yes |
| `placement` | the teacher sets a placement ([cold start](#cold-start)) | yes | yes |
| `override` | the teacher sets a level | yes | yes |

In a Recite subtopic a quiz or homework item is still marked, shown and paid in XP, but it writes no evidence (LM-01).

### How a recitation mark becomes evidence

A recitation mark is one teacher listening result, from class (B-12) or from a recording, tagged with one to three subtopics. It writes one event per subtopic (D-29). `SubmissionMarked` skips recitation items, so nothing counts twice.

| Mark field | Becomes | Rule |
|---|---|---|
| `rating`, 1 to 5 | `score` | `recitationScore[rating]`, which is 0.2, 0.4, 0.6, 0.8, 1.0 |
| `part` | `weight` | new lesson (sabaq) 0.7, recent revision (sabqi) 0.9, old revision (manzil) 1.0 |
| `isDiagnostic` | `sourceType` | true writes a `diagnostic` event at weight 0.6, whatever the part |
| the recording's question | `difficulty` | that question's difficulty; a class mark uses 50 |
| five mistake counts | `mistakePoints` | move the next review date only |
| four rubric scores | `weakestCriterion` | word a focus point only |
| `confirmsMemorised` | nothing | feeds the Hifz Steps achievement only |

The research gave every recitation weight 0.9. A first hearing of a new lesson is the weakest sign that it has stuck and old material recited well is the strongest, so the weight follows the part (LM-02). The amount a student is set for each part is the teacher's plan (D-29). It never enters the score or the weight.

The five mistake counts are `clearMistakes` (wrong letter, vowel or word), `tajweedSlips`, `stumbles`, `prompts` (the teacher gave a word) and `forgotten` (could not continue). They are optional counts per mark, never free text. Mastery ignores them because the rating already holds the teacher's judgement. They bring the next review sooner (LM-03):

```
mistakePoints = 2*clearMistakes + tajweedSlips + stumbles + 2*prompts + 3*forgotten
gapFactor     = max(0.5, 1 - 0.05*mistakePoints)
nextReviewAt  = occurredAt + max(1, round(gap[box] * gapFactor)) days
```

The four rubric criteria are `accuracy`, `articulation`, `rulesApplied` and `fluencyAndStops`, scored 1 to 4. Marking a recording shows them first (D-08) and pre-fills the rating as `round(5 * total / 16)`, half up, for the teacher to change. In class the rating alone saves the mark. The lowest criterion, the earlier one on a tie, is stored as `weakestCriterion`. It gives a rule-made focus point its note in child words: "saying the right letters", "where the sounds come from", "the Tajweed rules" or "flow and stopping".

## The evidence event

One event per source, per subtopic, per mark version. A marked item with k tags counts 1/k for each tag. Fields in the `evidence` collection (the research names, plus `schoolId`, `mistakePoints`, `weakestCriterion` and `label`, a short text for the trace):

```
id, schoolId, studentId, classId, subtopicId, sourceType, sourceId, markVersion,
itemCount, marksAwarded, maxMarks, score, difficulty, weight, attempt, isLate,
occurredAt, voidedAt, supersedesId, createdBy, mistakePoints, weakestCriterion, label
```

```
score    = marksAwarded / maxMarks
adjusted = clamp(100*score + 0.5*(difficulty - 50), 0, 100)
weight   = sourceWeight * attemptFactor * itemFactor
```

- `difficulty` is 30, 50 or 70 for easy, medium and hard. An event from several questions takes their mean difficulty weighted by max marks (LM-04).
- `attemptFactor` is 1.0, or 0.5 for a repeat attempt at the same assessment. Practice sets and recitation marks are always attempt 1.
- `itemFactor = min(1, 0.4 + 0.2*itemCount)` for returned question sets, so one item counts 0.6, two 0.8, three or more 1.0. Every other source uses 1.0.
- `occurredAt` is when the student did the work: a hand-in time, a class mark's listening time, or the date of a paper exam (LM-05).
- `isLate` never touches mastery. Lateness is behaviour, not knowledge, and it only costs the on-time XP bonus.
- `weight` is stored at write time, so a changed table affects new evidence only. The seed rewrites its own evidence, so tuning on demo data means re-seeding.

| Source | Weight |
|---|---|
| `exam`, `teacherGrade`, `placement` | 1.0 |
| `recitation`: new lesson, recent revision, old revision | 0.7, 0.9, 1.0 |
| `homework` | 0.7 |
| `diagnostic` | 0.6 |
| `practice` | 0.4 |

## Mastery replay

For one student and one subtopic, replay the non-void events in `occurredAt` order, ties by `createdAt`. Start at `M = 30` (the prior, never shown) and `E = 0` (evidence mass, about the number of full-weight results). For each event, using the E from before it:

```
step = max(0.2, 0.6 / (1 + 0.3*E)) * weight
M    = M + step * (adjusted - M)
E    = E + weight
```

An `override` event sets `M` to its `adjusted` value and `E = max(E, 3)` instead. Early results move mastery most: the step is 0.6 times the weight at E = 0 and falls to 0.2 times the weight from E = 6.67. Mastery does not decay, but confidence does:

```
confidence = min(1, E/3) * (0.4 + 0.6 * 0.5^(daysSinceLastEvidence / 45))
```

`daysSinceLastEvidence` counts from the latest non-void event of any source. The replay is `SubtopicProgress Replay(IReadOnlyList<EvidenceEvent> events, ModelConfig config, DateTime now)`. It also returns `bestStatus`, `resultCount`, `lastEvidenceAt`, the review fields and `trace`, the last eight steps. The best status is the highest band reached after a result, judged with no decay, so a placement or an override never raises it and a teacher's starting guess gives no star.

A trace entry holds `occurredAt, sourceType, sourceId, label, score, adjusted, weight, step, masteryBefore, masteryAfter, evidenceMassAfter, statusBefore, statusAfter`. "Why this number?" turns each into a sentence: "Class recitation, new lesson (sabaq): rating 4 of 5, 1 prompt. Counted at weight 0.7. Mastery 30 to 51." Voided events are not in the trace. The trace drawer reads them from `evidence`, marked "Voided", with the reason from the audit entry.

Stored as `subtopicProgress { schoolId, studentId, subtopicId, topicId, subjectId, mastery, evidenceMass, confidence, status, bestStatus, isStruggling, resultCount, reviewBox, nextReviewAt, lastEvidenceAt, trace[] }`.

## Status bands and the Struggling flag

Status is the first band that fits. Students see the child words and nothing else.

| Band | Rule | Student sees |
|---|---|---|
| Mastered | M at least 90, E at least 3, confidence at least 0.6 | Mastered |
| Secure | M at least 70, E at least 2 | Got it |
| Practising | M at least 40 (this includes M at least 70 with E under 2, which waits for more evidence) | Practising |
| Learning | has evidence, M under 40 | Getting going |
| Not started | E = 0 | Not started |

A Mastered subtopic (E is at least 3) falls back to Secure on day 72 after its last evidence, because confidence is 0.601 on day 71 and 0.598 on day 72. A review pass restores it. This follows from the confidence formula, so it has no key of its own in the config.

Struggling is a flag, recomputed on every replay. It is on when the last two results that weigh at least 0.3 both have `adjusted` under 50, or when M is under 35 with E at least 2. Placement and override events are not results, and results before the latest override are ignored, so a teacher's level wins over old low marks (LM-06). Staff see the flag as a marker on the heatmap and in a student's curriculum. A student meets it only as a Practise or Focus point card that says the subtopic is "tricky right now".

## Roll-up to topic and subject

Topic mastery is the importance-weighted mean of the topic's opened subtopics that have content, and a subtopic with no evidence counts 0. Subject mastery is the same mean over all the subject's opened subtopics, not a mean of topic means, so a large topic counts for more (LM-07). Importance is a whole number from 1 to 5, default 3, set per subtopic in B-04. A subtopic has content when it holds an approved lesson or question, or when the student has evidence on it. Bands use the same cut-offs on mastery alone (90, 70, 40), with no E or confidence gate, and a topic with no started subtopic is Not started.

Stored as `topicProgress` and `subjectProgress { schoolId, studentId, topicId or subjectId, mastery, coverage, status, strugglingCount, stars, litStars }`. `coverage` is started subtopics (`resultCount` at least 1) over opened ones. [Stars](05-gamification.md#stars) defines `stars` and `litStars`.

A heatmap cell for one student is that student's progress. A class cell (a column summary, or the classes heatmap) shows the mean mastery of students who have evidence, the share Struggling, the share Not started and the count `n`. It is hatched when no subtopic under it has content.

## The class scheme and student exceptions

```
ClassScheme      { schoolId, classId, subtopicId, openedAt, openedById }
StudentException { schoolId, classId, studentId, subtopicId, state (opened | locked | exempt), reason, setById, setAt }
```

A teacher opens subtopics for the whole class (B-05), and one student can differ from that scheme through an exception (D-09). A subtopic is open for a student when its state is not `locked` or `exempt` and an `opened` exception exists, the class scheme holds it, or the student already has evidence on it (LM-08). The last clause stops a mark on an unopened subtopic from vanishing into a hidden number. A New card still needs the scheme or an `opened` exception. A teacher-led subtopic (D-68) is closed for a student until a teacher sets work on it for them, and then it follows the same rules (LM-22).

| | New cards | Other cards | Roll-ups | As a prerequisite |
|---|---|---|---|---|
| Open | yes, if the gate passes | yes | counted | must reach mastery 60 |
| Closed, `locked` or `exempt` | no | no, except Due work | left out | skipped |

A prerequisite that is closed, exempt or without content is skipped, or a teacher who opened only the later subtopic would get no New card (LM-09). Exempt (A-16) is a `locked` exception that also needs a reason and an audit entry, and the student's curriculum hides it instead of showing it as closed. "Follow class scheme" deletes the exception.

Every scheme or exception change writes an `auditLog` entry and rebuilds the topic and subject progress of the affected students, inline or through `EvidenceChanged`. Evidence is never deleted. Closing a subtopic hides it, and opening it again shows its history (D-81).

## Review boxes and due reviews

| Box | 1 | 2 | 3 | 4 | 5 |
|---|---|---|---|---|---|
| Gap in days | 3 | 7 | 14 | 30 | 60 |

The replay applies these rules after every result:

1. A subtopic that first reaches Secure or Mastered with no box gets `reviewBox = 1` and `nextReviewAt = occurredAt + gap`.
2. With a box, M under 70 clears it (`reviewBox = null`, `nextReviewAt = null`), and box 1 starts again when the subtopic is next Secure. Otherwise `adjusted` under 60 returns the box to 1. Otherwise a result on or after `nextReviewAt` moves up a box at 70 or more (at most 5) and holds at 60 to 69. An earlier result leaves the box alone.
3. Each change or hold sets `nextReviewAt` with the mistake-shortened gap above.

Due means `now >= nextReviewAt`. A review pass is a due result with `adjusted` of 70 or more, and it earns 15 XP. The research moved the box on any later result, which lets three practices in one evening climb the boxes, and dated `nextReviewAt` from `now`, which a replay does not have (LM-10). In a Recite subject an old revision (manzil) mark in class is the usual review pass.

## Next up

Next up is the student's ordered list of cards, computed on read from `subtopicProgress`, `focusPoints`, the student's open assignments, the class scheme and the exceptions. Nothing is stored. `NextUp.Build(...)` serves the student app, and the preview in B-15 calls it with staff wording. Each card has a stable `key` (`assignment:{id}` or `subtopic:{id}`), which a hand-in started from the card records as `cardKey` (LM-20).

`priority = tierBase + 100 * urgency`, urgency 0 to 0.99, highest first. Priorities show rounded to the nearest whole number and sort unrounded. Ties go to the earlier due date, then curriculum order. The research calls tier 3 Struggling. The brief names the card Practise, and students never see the other word.

| Tier | Base | Urgency | Student line | Staff line |
|---|---|---|---|---|
| Due work | 500 | `overdue ? 0.99 : max(0.05, 0.9*(1 - hoursLeft/168))` | "Due {weekday}: {title}. It practises {subtopic}." Late: "{title} was due {weekday}. Late work still counts." | "Due {weekday} {date}: {title}, tagged {subtopic}." Late: "Overdue since {weekday} {date}: {title}, tagged {subtopic}." |
| Focus point | 400 | `0.5*(1 - M/100) + 0.3*pinned + 0.19*min(1, daysOpen/14)` | `teacher`: "{Teacher} picked {subtopic} for you: {note}." With no note: "Your teacher would like you to practise {subtopic}." `struggling`: "{Subtopic} is tricky right now. A short practice will help." `slipped`: "You knew {subtopic} well. A short practice will bring it back." `blocking`: "{Subtopic} comes first. A short practice will get you ready for what is next." | "Focus point, {kind}: {subtopic}. {note}" |
| Practise | 300 | `0.99*(1 - M/100)` | "{Subtopic} is tricky right now. A short practice will help." | "Struggling on {subtopic}: mastery {M}, last two results {a}% and {b}%." |
| Review | 200 | `0.7*min(1, daysOverdue/gap) + 0.29*(1 - M/100)` | "You last did {subtopic} {n} days ago. A quick refresh keeps your stars shining." | "Review due: {subtopic}, box {box}, due {date}." |
| Build up | 150 | `0.99*(1 - M/100)` | Learning: "You have started {subtopic}. Another go will help it stick." Practising: "{Subtopic} is nearly there. A good result or two will make it Got it." | "Build up: {subtopic} at {M} after {n} results." |
| New | 100 | `0.99 - 0.02*index` | "You are ready for {subtopic}. You have worked through {prerequisite}." With no prerequisite: "{Subtopic} is open for you. Have a look." Opened for this student alone: "Your teacher opened {subtopic} for you." | "New: {subtopic}, open since {date}." |

When a rule-made Focus point has a rubric note, it replaces the closing sentence: "{Subtopic} is tricky right now. Think about the Tajweed rules." The research Build up line, "One more good result makes {subtopic} secure", is false below Practising and uses a word students do not see, so there are two lines by band (LM-13).

Rules:

1. One card per subtopic. A subtopic that qualifies for several tiers shows once, at its highest priority, and its line may add one sentence for the next tier that also applies: Due work "{title} is due {weekday}.", Focus point "Your teacher picked it too.", Practise "It is tricky right now.", Review "It is due a refresh." Staff lines add "(also Review)" in the same way (LM-11).
2. Due work is per assignment. A Due work card covers every subtopic its assignment is tagged with, and those subtopics get no card of their own. `{subtopic}` is the covered one with the most marks, ties by curriculum order (LM-12). The card shows from the assignment's open date until hand-in.
3. Practise means Struggling with no open focus point, for example after a teacher removed it. Build up means results exist, status is Learning or Practising and the flag is off. New means open, with content, no result yet and every prerequisite met. A closed, locked or exempt subtopic gets no card.
4. Only the first New candidate shows (`newCardsAtOnce = 1`), and `index` is its position in the candidate list, 0 for the first. Candidates sort by `openedAt` (or the exception's `setAt`), then curriculum order. A placement event is not a result, so a placed subtopic still gets a New card.
5. Show five cards, the first large. In the 7 days after `studentStats.returnedAt`, at most two of them are Review cards ([edge cases](#edge-cases)).
6. Order follows priority, not strict tier. Tiers 1 to 3 cannot overlap (500 to 599, 400 to 499, 300 to 399). Review, Build up and New can, so a barely started Build up card (up to 249) may outrank a Review card with little urgency. Students finish what they started.

### Practice sets

A card's button opens a practice set (A-10) of up to five approved questions on the card's subtopic, and never fewer than three, or the card has no button. Only auto-marked types are used, so the result is instant: multiple choice, true or false, matching, ordering and fill the gap.

Difficulty follows mastery, so M under 40 starts with easy questions, 40 to 69 with medium and 70 and over with hard, filling from the nearest level. Questions answered in the last 14 days are skipped unless that leaves fewer than three. A Recite subtopic offers its approved recitation question as a recording task, and with none the card has no button. A New card also links the subtopic's approved lesson. The set becomes a `practice` submission, attempt 1, weight 0.4 (LM-15).

## Focus points

```
FocusPoint { id, schoolId, scope, studentId, classId, subtopicId, kind, status, isPinned, note, dueAt, createdBy, createdAt, resolvedAt, dismissedUntil }
```

`scope` is `student` or `class`. `kind` is `struggling`, `slipped`, `blocking`, `classStruggle` or `teacher`. `status` is `open`, `resolved`, `expired` or `dismissed`, and the staff screens call a dismissed point "Removed". `createdBy` is a staff id or `system`, and `note` holds at most 140 characters. A student has one open point per subtopic. A teacher cannot add a second one, so the API answers 400 and the teacher edits the open one. Editing a rule-made point's note, or pinning it, makes it a `teacher` point (LM-23).

| Kind | Opens when | Closes when |
|---|---|---|
| `struggling` | the flag turns on and no point is open for that student and subtopic | the flag is off and a later result has `adjusted` of 70 or more |
| `slipped` | a subtopic that was Secure or Mastered gets an `exam`, `teacherGrade` or `recitation` result under 50 | as `struggling` |
| `blocking` | a subtopic that needs this one has been open for the student 14 days or more and this one's mastery is still under 60 | this subtopic's mastery reaches 60 |
| `teacher` | a teacher adds one with a note and an optional due date | the teacher resolves it, or as `struggling` unless it is pinned |
| `classStruggle` | 40% or more of the class's students who have the subtopic open are Struggling on it, and at least three | the share drops under 40%, the count under three, or a teacher taps "Taught again" (LM-18) |

An open, unpinned student point expires after 42 days without evidence on its subtopic. Nothing about urgency is stored, because each new result changes the card through M and `daysOpen`. Pinning adds 0.3 to urgency and stops auto-close and expiry.

Teachers (B-15, B-16) can add a point for a student or the class, edit its note or due date, pin or unpin it, resolve it or remove it. They can also set homework from it, which opens the assignment builder with the subtopic tagged and leaves the model alone. A removed point becomes `dismissed` with `dismissedUntil` 14 days ahead. The rules do not recreate it before then unless two later results both fall under 50.

The class point is the "Reteach?" marker on the heatmap at subtopic, topic and subject level and on the teacher dashboard (B-16). It makes no student card, since each Struggling student has their own point. A teacher can set work for the class from it, or tap "Taught again", which resolves it and pauses it for 14 days. Students never see it.

Two notifications come from here, in-app only. The class's teachers get one per class point: "Reteach? {n} of {total} students in {class} are finding {subtopic} hard." A student gets one when a teacher adds a point: "{Teacher} picked {subtopic} for you." Their keys are `reteach:{focusPointId}` and `focus:{focusPointId}`.

Demo seed (A-06): to show "Reteach?" on one Tajweed subtopic, give 6 of the 15 students in the demo class two recitation marks rated 1 or 2 on it, since 40% of 15 is 6.

## The worker and the nightly tick

Three progress updaters turn a cause into progress. `ProgressUpdater` consumes `SubmissionMarked`, `RecitationProgressUpdater` consumes `RecitationMarked`, and `EvidenceProgressUpdater` consumes `EvidenceChanged` (overrides, voids, exemptions and placements, whose endpoints write the evidence first). They share `ProgressRebuild.ReplayAffected(schoolId, studentId, subtopicIds)`. The first two run these steps (A-05, A-08):

1. Load the source. If it is missing, or its stored `markVersion` is higher than the message's, log and stop.
2. Void this source's earlier events (`voidedAt = now`). Then build one event per subtopic: `SubmissionMarked` takes the returned items on Understand subtopics and skips recitation items, and `RecitationMarked` takes the mark. Tags and difficulty come from the submission's snapshot of each question.
3. `AppendIfAbsent` the new events. The idempotency key is `{sourceType, sourceId, subtopicId, markVersion}`, a unique index with `schoolId` first.
4. `ReplayAffected`: for each affected subtopic, load the student's events, call `LearningEngine.Replay` and replace `subtopicProgress`. Keep the larger of the old and new `bestStatus`, so a re-mark or a void never takes a star away (LM-21).
5. Roll up the affected topics and subjects, then run `FocusRules` for the student and the class rule for each affected subtopic.
6. Set `evidenceVersion` on the source to its `markVersion`, then publish `ProgressChanged` on every delivery, with `changes[]` empty when nothing moved. Focus point notices follow.

`ProgressChanged` carries the cause, the student, the class and, for each changed subtopic, the band, `bestStatus`, mastery and flag before and after, plus the focus points opened and resolved. A redelivered message rewrites the same rows and publishes again, which is safe because every consumer after it is idempotent (unique keys, notice keys). The consumers that award XP, achievements and board totals are in [05-gamification.md](05-gamification.md#the-gamification-consumers). The progress updaters change `evidence`, `subtopicProgress`, `topicProgress`, `subjectProgress`, `focusPoints` and `evidenceVersion`, and publishing sits in a private `Tell...` method with try and catch (the BlueWave pattern), so a Pub/Sub outage never fails a saved write.

The nightly tick runs in scheduler mode at 03:00 school time, and `make tick` runs one pass (A-11):

1. `DecayProgress`: recompute `confidence` and `status` for every progress document with evidence. This is what turns Mastered into Secure. A changed band publishes `ProgressChanged` with cause `nightlyTick`, which earns no XP.
2. `AgeFocusPoints`: expire points after 42 days without evidence, end dismissals that have run out, create `blocking` points and re-check class points.
3. `DeleteExpiredRecordings`: delete recordings past 60 days (A-18).
4. `RepublishMissedMarks`: publish `SubmissionMarked` or `RecitationMarked` again for any source whose `evidenceVersion` is below its `markVersion`.

The weekly board close is a second scheduler job ([08-api-and-events.md](08-api-and-events.md#weekly-board-close-c-10-c-14), [05-gamification.md](05-gamification.md#class-goal-and-streaks)).

## Teacher overrides and the audit log

`AuditEntry { at, actorId, actorRole, kind, studentId, classId, refId, reason, detail }`, with `detail` holding the before and after values. A reason of 3 to 200 characters is required to set a level, void evidence or exempt a subtopic. Overrides never change XP already earned.

| Override | Effect | `kind` |
|---|---|---|
| Set a level | the teacher gives a number from 0 to 100; it writes an `override` event with `score` of that number over 100 (difficulty 50, weight 1.0), so M becomes the number and E rises to at least 3; `EvidenceChanged` follows | `levelSet` |
| Void evidence | `voidedAt` is set on one event or a whole source, and replay skips it | `evidenceVoided` |
| Re-mark | a new `markVersion`; old events void, new ones keep `occurredAt`; XP stays | `submissionRemarked` |
| Exempt, lock, open, open again | scheme and exception rows ([above](#the-class-scheme-and-student-exceptions)) | `subtopicExempted`, `subtopicScheme` |
| Edit prerequisites or importance | changes `subtopics`; the next replay and a school-wide roll-up rebuild use it | `subtopicEdited` |
| Focus points | add, pin, remove, resolve | `focusPointChanged` |

[07-data-model.md](07-data-model.md) lists the other audit kinds. The research raised E to at least 2 on a level. At 2 a teacher could never set Mastered, which needs 3, so the floor is 3 (LM-14). Only staff see a level override, in "Why this number?" as "Level set by {teacher}: {reason}". The student sees the band.

## Cold start

Every subtopic starts Not started, and the prior of 30 is never shown.

- Placement (A-17), per student and subject. Beginner writes nothing. Some knowledge writes a `placement` event with `score` 0.5 and weight 1.0 on each subtopic open for the student at that moment, giving M 42.0, E 1.0 and Practising. Confident does the same with `score` 0.8, giving M 60.0, which passes the prerequisite gate. Neither can reach Secure on one result, because Secure needs E of 2 (LM-17).
- Placement can be saved at any time and is one event on the replay. After results the step has shrunk, so it moves M less, and the teacher sees a warning. Saving again voids the earlier events and writes new ones. Subtopics opened later start Not started.
- Diagnostic quiz. A diagnostic holds one question for the first subtopic by `order` of each topic that has an approved question, so 6 to 8 items per subject. The seed ships one per subject and the teacher sets it from the placement grid (A-17). In a Recite subject each item is a recitation question that the teacher marks. A question set weighs 0.36 (0.6 times the item factor 0.6) and a recitation mark weighs 0.6.

## Worked example

One student. Fiqh subtopics S1 Clean and unclean, S2 Steps of wudu and S3 What breaks wudu (S2 and S3 each need S1) are open from day 0, each at M = 30, E = 0. The research used Tajweed subtopics, which under D-28 move only on listening results, so this example uses Fiqh and keeps every number. Every event has three or more questions.

Days are whole days, each Next up list is read at the start of the day, and a due date is the start of its day. On day 10 the teacher sets a homework on S3 due day 15, and on day 11 an individual homework on S2. Hifz subtopic H1 Al-Ikhlas (Recite, no prerequisite) is opened for the class on day 14.

| Day | Evidence | Subtopic after | Next up (priority) |
|---|---|---|---|
| 1 | Homework, S1, 80%, medium (weight 0.7) | S1: step 0.42, M 51.0, E 0.7, Practising | Build up S1 (199). S2 and S3 wait: S1 is under 60 |
| 3 | Practice quiz, S1, 90%, easy, adjusted 80 (weight 0.4) | S1: step 0.198, M 56.8, E 1.1, Practising | Build up S1 (193) |
| 6 | Exam, S1, 100%, medium (weight 1.0) | S1: step 0.451, M 76.3, E 2.1, confidence 0.70, Secure; review box 1, due day 9 | New S2 (199). S3 waits |
| 8 | Homework, S2, 20% (weight 0.7) | S2: M 25.8, E 0.7, Learning; one low result, no flag | Build up S2 (223), New S3 (199) |
| 10 | Practice quiz, S2, 30% (weight 0.4) | S2: M 26.6, E 1.1, Learning, now Struggling; focus point opens | Homework S3 (526), Focus point S2 (437), Review S1 (230, one day late) |
| 13 | Individual homework, S2, 80% (weight 0.7) | S2: step 0.316, M 43.5, E 1.8, Practising; flag off, focus point resolved | Homework S3 (564, due in 2 days), Review S1 (277), Build up S2 (206) |
| 14 | Class recitation mark, H1, new lesson (sabaq), rating 4 (weight 0.7) | H1: step 0.42, M 51.0, E 0.7, confidence 0.23, Practising | Homework S3 (577, due tomorrow), Review S1 (277), Build up S2 (206), Build up H1 (199) |

The research printed 198 on day 1. That is 198.51 cut short, and every other row rounds, so this file shows 199 (LM-16). Day 14 repeats the day 1 numbers on purpose: a new lesson rated 4 weighs 0.7 and scores 80, exactly like that homework.

## Parameters

`model.config.json` is one of three config files in `backend/Services/Config/` ([07-data-model.md](07-data-model.md#config-files)). It is read once at start-up into an immutable `ModelConfig` record, and every pure function takes it as an argument. This is the whole file with its defaults. The XP, board and streak numbers sit in `gamification.config.json` ([05-gamification.md](05-gamification.md#configuration)).

```json
{
  "mastery": { "priorMastery": 30, "stepStart": 0.6, "stepDecay": 0.3, "stepFloor": 0.2, "difficultyShift": 0.5, "difficulty": { "easy": 30, "medium": 50, "hard": 70 }, "recitationScore": { "1": 0.2, "2": 0.4, "3": 0.6, "4": 0.8, "5": 1.0 }, "traceLength": 8 },
  "weights": { "exam": 1.0, "teacherGrade": 1.0, "placement": 1.0, "homework": 0.7, "diagnostic": 0.6, "practice": 0.4, "recitation": { "newLesson": 0.7, "recentRevision": 0.9, "oldRevision": 1.0 }, "repeatAttempt": 0.5, "itemFactor": { "base": 0.4, "perItem": 0.2 } },
  "confidence": { "fullAtMass": 3, "halfLifeDays": 45, "floor": 0.4 },
  "bands": { "practisingFrom": 40, "secureFrom": 70, "secureMinMass": 2, "masteredFrom": 90, "masteredMinMass": 3, "masteredMinConfidence": 0.6 },
  "struggling": { "lastResults": 2, "belowAdjusted": 50, "minWeight": 0.3, "belowMastery": 35, "minMass": 2 },
  "placement": { "someKnowledgeScore": 0.5, "confidentScore": 0.8 },
  "override": { "minMass": 3 },
  "review": { "gapDays": [3, 7, 14, 30, 60], "passFrom": 70, "failBelow": 60, "clearBelowMastery": 70, "mistakePoints": { "clearMistakes": 2, "tajweedSlips": 1, "stumbles": 1, "prompts": 2, "forgotten": 3 }, "gapShortenPerPoint": 0.05, "gapShortenMax": 0.5 },
  "prerequisiteGate": 60,
  "nextUp": { "cards": 5, "newCardsAtOnce": 1, "maxUrgency": 0.99, "bases": { "dueWork": 500, "focusPoint": 400, "practise": 300, "review": 200, "buildUp": 150, "new": 100 }, "due": { "horizonHours": 168, "scale": 0.9, "floor": 0.05 }, "focus": { "masteryWeight": 0.5, "pinnedWeight": 0.3, "ageWeight": 0.19, "ageDays": 14 }, "review": { "overdueWeight": 0.7, "masteryWeight": 0.29 }, "newIndexStep": 0.02, "welcomeBack": { "awayDays": 14, "backDays": 7, "reviewCap": 2 } },
  "focusPoints": { "classShare": 0.4, "classMinStudents": 3, "slippedBelowAdjusted": 50, "blockingDays": 14, "resolveFromAdjusted": 70, "expireDays": 42, "quietDaysAfterRemoval": 14, "noteMaxLength": 140 },
  "practiceSet": { "size": 5, "minQuestions": 3, "freshDays": 14 }
}
```

| Keys | Meaning |
|---|---|
| `mastery.priorMastery` | M before any evidence; never shown |
| `mastery.stepStart`, `stepDecay`, `stepFloor` | first step size; how fast it shrinks as E grows; smallest step |
| `mastery.difficultyShift`, `difficulty.*` | `adjusted` points per difficulty point away from 50; the easy, medium and hard values |
| `mastery.recitationScore.*`, `traceLength` | score for each rating; steps kept in `trace` |
| `weights.*` | source weights; recitation weights by part; the repeat-attempt factor; the item factor `base + perItem * itemCount`, capped at 1 |
| `confidence.*` | E at which evidence stops limiting confidence; days to lose half the rest; lowest share kept |
| `bands.*` | cut-offs on M, E and confidence. The fall from Mastered to Secure has no key, because it follows from `confidence` |
| `struggling.*` | results compared; `adjusted` ceiling; least weight of a result; the M and E test |
| `placement.*`, `override.minMass` | scores written by Some knowledge and Confident; E floor for a level |
| `review.*` | box gaps; `adjusted` to move up, to return to box 1, and the M that clears a box; points per mistake type; gap shortened per point and at most |
| `prerequisiteGate` | mastery a prerequisite needs before a New card |
| `nextUp.cards`, `newCardsAtOnce`, `maxUrgency`, `bases.*` | cards shown; New cards shown; urgency ceiling; the six tier bases |
| `nextUp.due.*`, `focus.*`, `review.*`, `newIndexStep` | urgency terms of [the table](#next-up) |
| `nextUp.welcomeBack.*` | days away that count as a break; days the cap lasts; Review cards allowed |
| `focusPoints.*` | class share and minimum count; `adjusted` ceiling for `slipped`; days for `blocking`; `adjusted` that resolves; days to expire; quiet days after removal; note length |
| `practiceSet.*` | questions per set; fewest allowed; days before a question may return |

## Edge cases

| Case | Rule |
|---|---|
| Late work | Counts in full for mastery. Only the on-time XP bonus is lost. |
| Retake | A repeat attempt weighs 0.5. The gain shows as a personal best ([XP](05-gamification.md#xp)). |
| Re-mark | Old events void, new events keep `occurredAt`, replay runs. XP earned stays. |
| Subtopic with no content | `hasContent = false` hides it from Next up and roll-ups until the student has evidence on it. A teacher recitation mark makes it active. |
| Long break | Mastery stays and confidence falls. For 7 days after a student returns from 14 or more days away (`studentStats.returnedAt`, set by the hand-in and attendance endpoints), Next up shows at most two Review cards (LM-19). |
| Question edited after hand-in | Tags and difficulty come from the submission's snapshot, so an edit never rewrites evidence. |
| Student moves class | Evidence stays with the student. The new class's scheme decides what is open. |
| Absent for an exam | Nothing is written. There is no zero. |
| Message for an older `markVersion` | Dropped as stale. |

## Unit tests the calculator must pass

They live in `backend/Tests/LearningEngineTests` (xunit 2.x). The calculator needs no database, except for tests 18 and 19.

1. `WorkedExample_MatchesEveryRow`: the table above, M to one decimal and priorities to whole numbers.
2. `FirstResult_UsesFullStep`: homework 80% medium gives M 51.0, E 0.7. No events give Not started, M 30, E 0, confidence 0.
3. `Step_ShrinksThenHitsFloor`: 0.6 times weight at E 0, 0.2 times weight from E 6.67.
4. `Difficulty_Shifts`: hard at 0.8 gives adjusted 90, easy at 0.9 gives 80, and results clamp to 0 and 100.
5. `Weights`: item factor 0.6, 0.8 and 1.0 for one, two and three items; a repeat attempt halves the weight; a recitation mark has item factor 1.0.
6. `Replay_IgnoresVoidedEvents_AndInputOrder`.
7. `Bands_AtTheBoundaries`: M 39.9 and 40; M 70 with E 1.9 and 2.0; M 90 with E 2.9 and 3.0; confidence 0.59 and 0.6.
8. `Mastered_FallsToSecure_OnDay72`: M 95 with E 3 stays Mastered through day 71 and reads Secure on day 72.
9. `Struggling`: two low results turn it on; a later 70 turns it off; M 34 with E 2 turns it on; a result of weight 0.2, a placement and a result older than an override are ignored.
10. `ReviewBox`: first Secure starts box 1 due in 3 days; a due result of 70 moves up; under 60 returns to box 1; 60 to 69 holds; an early result holds; box 5 is the top; M under 70 clears the box.
11. `ReviewGap`: box 2 with one clear mistake, one tajweed slip and one prompt (5 points) gives 5 days; 10 points or more halves the gap.
12. `Recitation`: rating 1 to 5 gives score 0.2 to 1.0; parts give M 51.0, 57.0 and 60.0; a diagnostic mark weighs 0.6; homework on a Recite subtopic writes nothing; rubric totals 4, 8, 12 and 16 pre-fill ratings 1, 3, 4 and 5.
13. `PlacementAndOverride`: Some knowledge gives M 42.0 and Confident 60.0, both Practising; a placement after results moves M less than the same placement first; a level sets M and raises E to 3, so Mastered is reachable.
14. `BestStatus`: results raise it, placement and override do not, and the worker never lowers it after a void.
15. `RollUp`: importance 3 at M 80 plus importance 1 unstarted gives 60; closed, exempt and content-free subtopics are left out.
16. `NextUp`: the worked example's lists; one card per subtopic; a Due card covers its subtopics; one New card; the gate at mastery 59 and 60; a locked subtopic has no card; five cards at most; welcome-back caps Review at two; due urgency 0.99 when overdue and 0.05 beyond 168 hours.
17. `FocusRules`: create, resolve and expire; one open point per student and subtopic; a removed point stays quiet for 14 days unless two new results are under 50; the class trigger (5 of 15 no, 6 of 15 yes, 2 of 4 no, 3 of 7 yes).
18. `Evidence_AppendIfAbsent_IsIdempotent` and `ProgressUpdater_Redelivery_ChangesNothing`, against MongoDB.
19. `Rebuild_FromEvidence_EqualsIncremental`: replaying all seed evidence from scratch gives the same progress as the worker path, apart from `bestStatus`, which the worker never lowers.

## Decisions made here

| Id | Decision |
|---|---|
| LM-01 | Recite subtopics take evidence from recitation marks only |
| LM-02 | Recitation weight by part: 0.7, 0.9, 1.0 |
| LM-03 | Mistake counts shorten review gaps; the rubric words focus points and pre-fills a recording's rating |
| LM-04 | Multi-question events use mark-weighted difficulty |
| LM-05 | `occurredAt` is when the work was done; `weight` is stored at write |
| LM-06 | Struggling ignores placement, override and older results |
| LM-07 | Subject mastery is a flat weighted mean |
| LM-08 | Evidence opens a subtopic for roll-ups unless locked |
| LM-09 | The gate skips closed, exempt and empty prerequisites |
| LM-10 | Review boxes move on due results only, dated from `occurredAt` |
| LM-11 | One joining sentence per card |
| LM-12 | A Due work card covers all its assignment's subtopics |
| LM-13 | Two Build up lines by band; student lines say "Got it" |
| LM-14 | A level is a number from 0 to 100 and raises E to at least 3 (research: 2) |
| LM-15 | Practice set rules |
| LM-16 | Priorities round to whole numbers; day 1 reads 199 |
| LM-17 | Placement writes events on open subtopics, any time, and saving again replaces it |
| LM-18 | A class point closes under 40% or three students, or on "Taught again" |
| LM-19 | `studentStats.returnedAt` drives the welcome-back cap |
| LM-20 | Cards carry a `key`; hand-ins record it as `cardKey` |
| LM-21 | `bestStatus` rises on results only, and the worker never lowers it |
| LM-22 | A teacher-led subtopic is closed for a student until work is set on it |
| LM-23 | A second point is refused; editing or pinning a rule-made point makes it a `teacher` point |
