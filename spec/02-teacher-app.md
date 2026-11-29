# Teacher app

The teacher app is the `/teacher` area of the one Next.js app (D-11). Heads and teachers use it on a laptop or a tablet. This file covers every lane B feature (B-01 to B-21) and the staff side of A-12, A-13, A-16 and A-17. The model's logic lives in [04-learning-model.md](04-learning-model.md), boards and XP in [05-gamification.md](05-gamification.md), tables in [07-data-model.md](07-data-model.md), and every action named here maps to an endpoint in [08-api-and-events.md](08-api-and-events.md). Every person and class in the examples is fictional; the demo school code is shown as `DEMO`.

## Screen map

```
/login                                Staff sign-in (B-01)
/accept-invite                        Set a password from an invite (B-03)
/teacher                              Dashboard (B-16)
/teacher/classes                      Classes (B-02)
/teacher/classes/:classId             Class page, tabs: Students, Heatmap, Scheme, Work, Board, Attendance
    ?tab=students                     Students (B-02), placement grid (A-17)
    ?tab=heatmap                      Class heatmap and trace drawer (B-13)
    ?tab=scheme                       Class scheme and student exceptions (B-05)
    ?tab=work                         Work set to this class (B-10)
    ?tab=board                        Board settings and the full board (B-17)
    ?tab=attendance                   Attendance (B-18)
/teacher/classes/:classId/screen      Class screen (C-15, built by lane C, spec in 03)
/teacher/students/:studentId          Student page (B-15), tabs: Curriculum, Next up, Focus points, Work, Recitation, Placement
/teacher/heatmap                      Classes heatmap (B-14)
/teacher/marking                      Marking queue, tabs: To mark, Recordings (B-11, B-12)
/teacher/marking/:assignmentId        Marking screen (B-11)
/teacher/recitation                   In-class recitation marking (B-12)
/teacher/work                         Set work list (B-10)
/teacher/work/:assignmentId           Set work detail and paper results (B-10, B-19)
/teacher/assessments                  Assessments (B-09)
/teacher/assessments/:assessmentId    Assessment builder (B-09)
/teacher/questions                    Question bank (B-06, B-08)
/teacher/questions/:questionId        Question editor (B-06)
/teacher/lessons                      Lessons (B-07, B-08)
/teacher/lessons/:lessonId            Lesson editor (B-07)
/teacher/curriculum                   Curriculum tree (B-04)
/teacher/school                       School set-up, head only, tabs: Settings, Terms, Staff, Classes, Audit log (B-03, A-16)
/teacher/reports/:classId             Printable termly reports (B-20)
/teacher/notifications                All notifications (A-13)
/signup                               Create a school (B-21)
```

Sidebar items, top to bottom: Dashboard, Classes (Classes, Heatmap), Marking (To mark, Recitation, with a badge for submissions waiting), Work (Set work, Assessments), Content (Question bank, Lessons, Curriculum), and School (head only). A group opens when one of its pages is open. On the icon rail each group is one icon that opens the first page in that group.

## Layout rules

- Widths (D-75): from 1024 px, a 240 px sidebar with labels and content up to 1280 px wide; from 768 to 1023 px, a 72 px rail with an icon and a short label per item. Under 768 px the navigation moves to a drawer and a banner says "Sabaq for staff works best on a tablet or computer." Only the in-class recitation screen is designed for 360 px.
- Top bar, 56 px: the class picker, the notification bell (A-13) and the user menu (display name and "Sign out").
- Footer on every page: "Quran text: Tanzil Project, tanzil.net. Licence CC BY 3.0." with a link (D-36).
- Touch: every target is at least 44 by 44 px. Nothing works on hover alone: a tooltip also opens on tap and on keyboard focus.
- Tables and the heatmap scroll inside their own frame with a sticky header; the page never scrolls sideways.
- Arabic: every Arabic run is a span with `lang="ar" dir="rtl"`, and text a person typed sits in `<bdi>`. Ayat use Amiri Quran at 24 px or more with a line height of 2 and are never cut inside an ayah; other Arabic uses Noto Naskh Arabic. Arabic never gets letter-spacing or text-transform (domain.md section 6).
- Words: sentence case everywhere. Staff see the band names Not started, Learning, Practising, Secure and Mastered, and the word "Struggling". Copy about a student never uses "he" or "she", because no record stores gender.
- Dates and times: "Thu 3 Dec", "17:00", Europe/London (D-83). Light theme only (D-74).

Shared states, used by every screen unless a section says otherwise:

| State | Behaviour and words |
|---|---|
| Loading | A skeleton of the final layout. After 10 s with no answer it becomes the error state. |
| Error | An inline panel: "Something went wrong. Try again." with a "Try again" button. A 403 says "You can only see your own classes." A 404 says "This page does not exist any more." |
| Empty | One sentence that says why the screen is empty, and the one action that fills it. |
| Success | A toast for 4 s, for example "Work set for Class 3A". |
| Destructive action | A confirm dialog that names the object and the effect, with the action as the button label ("Close Madd", never "OK"). |

## B-01 Teacher shell (P0)

Purpose: the frame every staff screen sits in: sign-in, navigation, class picker and footer.

Screen: the sign-in page, `/login`, has the title "Sign in to Sabaq", fields "Email" and "Password", the button "Sign in" and the link "I am a student" to `/student/login`. After sign-in the shell shows the sidebar, the top bar and the footer. The class picker reads "Class: 3A" and lists the teacher's classes; a head sees "My classes" first and then "All classes". Picking a class on a class page switches that page; on other pages it sets the class the next class page opens with. The choice is remembered on the device.

States: wrong credentials show the API's message, "Check your email and password." A teacher with no class sees "You are not in any class yet. Ask your head to add you to one." A head with no class sees "Create your first class" (B-03).

Stories:
- Given a teacher with a valid email and password, when they press Sign in, then the Dashboard opens and the sidebar has no School item.
- Given a head, when they sign in, then the sidebar shows School.
- Given a signed-in student, when the browser opens `/teacher`, then the app redirects to `/student`.
- Given an expired session, when a request returns 401, then the sign-in page shows "Please sign in again." and returns to the same page after sign-in.

Rules:
- The API checks role, school and class scope on every call (A-03); a hidden sidebar item is never the control.
- Sessions last 12 hours (A-02). Staff password reset is out of scope (D-76).

Logic and data: staff sign-in and the JWT claims in [06-architecture.md](06-architecture.md) and [08-api-and-events.md](08-api-and-events.md).

## B-02 Classes and students (P0)

Purpose: list a teacher's classes, show a class's students, add a student and reset a PIN.

Screen:
- Classes: a table with Class, Level, Audience, Teachers, Class sessions ("Mon 17:00 to 18:30, Wed 17:00 to 18:30"), Students and Board mode. A head also sees "New class" (B-03).
- Class page header: name, level, audience label, class sessions and teachers, above the tabs Students, Heatmap, Scheme, Work, Board and Attendance.
- Students tab: a table with Student (avatar tile and display name), Username, Age band, Last active, Status ("Active" or "Locked out") and a menu: "Reset PIN", "Edit", "Open curriculum", and for the head "Move to class" and "Archive".
- "Add student" dialog: Display name (2 to 20 characters: a first name and an initial, or a nickname), Username (suggested from the display name, for example `aminar`), Age band (A 5 to 7, B 8 to 10, C 11 to 13, D 14 to 16), PIN (four digits, with "Make a PIN" to fill a random one) and the button "Add student".
- PIN card dialog, after adding or resetting: school code, username and PIN in large type, the warning "You will not see this PIN again. Print the card or write it down now.", and the buttons "Print sign-in card" and "Done".

States: empty class: "No students in this class yet." with "Add student". A taken username: "That username is taken in this school. Try aminar2."

Stories:
- Given a teacher on Class 3A, when they add Amina R. with a free username and a valid PIN, then the student appears as Active and the PIN card shows `DEMO`, the username and the PIN once.
- Given a PIN of 0000, 1234 or four equal digits, when the teacher presses Add student, then the form says "Choose a PIN that is harder to guess."
- Given Rayan K. is locked out after five wrong tries, when a teacher chooses Reset PIN and saves a new PIN, then the PIN card shows it once, the lockout clears, the status reads Active, and the teacher who reset it and the head get an email notice without the PIN (D-60).
- Given the head moves a student to another class, when the move saves, then the student keeps all progress, stars and XP, and XP earned before the move stays on the old class's archived boards.

Rules:
- A student record holds no email, photo, date of birth or gender (D-25). Students cannot change their display name.
- Usernames are 3 to 20 lowercase letters or digits, unique in the school, and fixed once created (D-61).
- A student is in one class at a time (D-50). Archive stops sign-in and removes the student from lists and boards; the records stay.
- Young learner mode (C-19) adds "Picture password" to the dialog for band A: the teacher picks three of nine pictures, and the card prints the pictures.

Logic and data: `students` and `classes` in [07-data-model.md](07-data-model.md); add a student, edit a student, reset a PIN and move a student in [08-api-and-events.md](08-api-and-events.md); the PIN derivation and lockout in A-02.

## B-03 School set-up (P1)

Purpose: let the head run the school's settings, terms, staff and classes.

Screen: `/teacher/school`, head only, with five tabs.
- Settings: "School name"; "School code" (4 to 8 capital letters or digits); "School race" switch with the help text "Shows the School race to classes in full mode" (on in the demo, D-06); "Default tradition" (Any, Hanafi, Shafi'i, Maliki, Hanbali; D-10); "Save".
- Terms: a list of terms (name, start date, end date) with "Add term". Inside each term, break weeks (the Monday the week starts and a label such as "Eid break") with "Add break week".
- Staff: a table with Display name, Email, Role, Classes and Status ("Invited" or "Active"). "Invite staff" opens a dialog with Display name (the name students see, for example "Ustadha Huda", D-84), Email, Role (Teacher or Head) and Classes, and the button "Send invite". Each invited row has "Resend invite". The email's link opens `/accept-invite`, where the new staff member sets a password.
- Classes: "New class" opens a dialog with Name, Level (short text such as "Qaida 2"), Audience (Boys, Girls or Mixed; default Mixed), Teachers (one or more) and Class sessions (weekday, start and end, with "Add session").
- Audit log: see A-16 below.

States: no terms: "Add your first term so boards and streaks know your weeks." with "Add term".

Stories:
- Given the head invites a teacher, when they press Send invite, then Mailpit holds an email with a set-password link valid for 7 days, and the row reads Invited until the teacher sets a password.
- Given a school with at least one student, when the head opens Settings, then the school code is read-only with "The school code is part of every student's sign-in, so it cannot change." (D-61).
- Given a break week, when that week arrives, then every class's boards pause and streaks skip the week ([05-gamification.md](05-gamification.md)).
- Given a teacher, when they open `/teacher/school`, then the page shows the 403 state.

Rules:
- Terms never overlap and break weeks lie inside a term. The app never hard-codes Ramadan or Eid (D-37).
- The last head cannot remove their own Head role.
- The default tradition filters the question bank and lessons: items tagged with another tradition are hidden unless "Show other traditions" is on. Untagged items always show.
- A forgotten staff password is handled by "Resend invite" (D-76).

Logic and data: `schools`, `terms`, `staff` and `classes` in [07-data-model.md](07-data-model.md); invite staff, resend an invite and save settings in [08-api-and-events.md](08-api-and-events.md); invite email in A-13.

## B-04 Curriculum tree (P1)

Priority: P1. The seed provides the tree for P0.

Purpose: browse the school's subjects, topics and subtopics, and let the head change them.

Screen: three columns on desktop (Subjects, Topics, Subtopics); on a tablet each level opens the next. Each row shows the English name, the Arabic name if set, and chips: "Teacher-led", the tradition tag and "No content yet". A "Bespoke for your madrasah" panel lets any teacher add topics and subtopics and save free-text notes on a subject, topic or subtopic; subtopic notes appear on the student subtopic screen. The head can still archive nodes and change structure (D-52).

Edit panel:
- Subject: Name, Arabic name, Subject kind (Recite or Understand).
- Topic: Name, Arabic name, Order.
- Subtopic: Name, Arabic name, Transliteration, Order (drag rows), Prerequisites (pick subtopics), Importance (1 Minor, 2 Normal, the default, 3 Core), Tradition tag (empty means neutral core), "Teacher-led" (D-68) and Honorific (none; "the Prophet Muhammad ﷺ"; "peace be upon him"; "may Allah be pleased with him"; "may Allah be pleased with her") (D-85).

States: empty column: "No topics in Tajweed yet." with "Add topic" for the head.

Stories:
- Given the head adds a prerequisite that makes a loop, when they press Save, then the panel says "That makes a loop: Madd needs Throat letters, which needs Madd." and nothing saves.
- Given a subtopic with content or evidence, when the head opens its menu, then "Archive" is offered and "Delete" is not. An archived subtopic leaves Next up, the heatmap and new work, and keeps its evidence.
- Given the head changes a subject from Understand to Recite, when they press Save, then a confirm says "Quizzes and homework will stop moving mastery in Hifz. Results so far stay." (D-28).

Rules:
- Subject kind decides which evidence moves mastery (D-28). Edits to importance or prerequisites rebuild progress for the school ([04-learning-model.md](04-learning-model.md)).
- A subtopic has content when at least one approved question or lesson carries its tag; otherwise it shows "No content yet" and is hatched on the heatmap.
- Every change writes an audit entry (A-16).

Logic and data: `subjects`, `topics` and `subtopics` in [07-data-model.md](07-data-model.md); prerequisites, importance and roll-up in [04-learning-model.md](04-learning-model.md).

## B-05 Class scheme (P0, P1)

Priority: P0 for the class, P1 for one student.

Purpose: the teacher opens subtopics for the whole class (D-09), and can open or lock one subtopic for one student.

Screen: class page, Scheme tab. A tree of subjects, topics and subtopics with an "Open" switch per subtopic, "Open all" per topic, the date each was opened, prerequisite chips and the filter "Show open only". From P1, each subtopic row has an "Exceptions (2)" chip that lists the students with an exception. A student picker beside it offers "Open for this student", "Lock for this student" and "Follow class scheme", the same three actions as the student page (B-15).

States: nothing open yet: "Nothing is open for Class 3A yet. Open the subtopics you are teaching this term."

Stories:
- Given Idgham is closed for Class 3A, when the teacher switches it to Open, then its column appears on the heatmap and each student can get it as a New card once its prerequisites reach the gate in [04-learning-model.md](04-learning-model.md).
- Given Madd needs Throat letters and Throat letters is closed, when the teacher opens Madd, then a dialog says "Madd needs Throat letters, which is not open. Open both?" with "Open both" and "Open Madd only".
- Given Madd is open, when the teacher switches it off, then the confirm says "Close Madd for Class 3A? Madd will not be offered as a New card. Results so far stay." (D-81).
- Given Idgham is open for the class, when the teacher locks it for Rayan K., then Rayan's curriculum shows it as "Not open yet" and Next up offers it only as set work.

Rules:
- The scheme and the exceptions decide New cards and, with the student's own evidence, what counts in the roll-ups ([the class scheme in 04](04-learning-model.md#the-class-scheme-and-student-exceptions)). Work set on any subtopic still makes evidence.
- A teacher-led subtopic stays hidden from students until work is set on it, even when open (D-68).
- Opening, closing and every exception write an audit entry (A-16).

Logic and data: `classSchemes` and `studentExceptions` in [07-data-model.md](07-data-model.md); open or close a subtopic for a class and set a student exception in [08-api-and-events.md](08-api-and-events.md).

## B-06 Question bank (P0, P1)

Priority: P0 for multiple choice, true or false and short answer; P1 for matching, ordering, fill the gap, recitation and teacher check.

Purpose: the school's questions, each tagged to one to three subtopics, which assessments and practice sets draw on.

Screen:
- List: filters Subject, Topic, Subtopic, Type, Difficulty, Status and Tradition, a search box (Postgres full text, D-21), and columns Question, Type, Tags, Difficulty, Status, Used in and Updated. Button "New question".
- Editor: Type; Question text with "Add Arabic term" and "Add Quran reference"; the fields for the type; Tags (one to three subtopics, required); Difficulty (Easy, Medium, Hard); Marks; Tradition tag; Status (B-08). A preview shows the question in a 360 px frame as a student sees it. Buttons "Save" and, for a used question, "Make a copy".

| Type | Fields | Marked by |
|---|---|---|
| Multiple choice | 2 to 6 options, one right; options shuffle at render | The API at hand-in |
| True or false | A statement and the answer | The API |
| Matching | 3 to 6 pairs; the right column shuffles at render | The API, partial credit (D-80) |
| Ordering | 3 to 8 items in the right order; they shuffle at render; Arabic items run right to left | The API, partial credit |
| Fill the gap | Text or a Quran reference; the teacher taps words to make gaps; the word bank holds the gap words and up to four distractors | The API, partial credit |
| Short answer | A prompt, a model answer for staff, and marks from 1 to 10 | A teacher (B-11) |
| Recitation | A portion (surah and ayah range, or a Qaida page) and instructions | A teacher (B-12) |
| Teacher check | Up to 12 steps, one mark each | A teacher in class (B-11) |

The Quran reference picker has Surah (1 to 114 by number and name), From ayah and To ayah, and a preview of the text from the Tanzil file in Amiri Quran. For a fill the gap question on a reference, the teacher picks distractors from a list of words in the same surah, so every word the student sees is a real word of the file. The question stores the reference and the word positions, never the text (D-36).

States: empty bank: "No questions yet." with "New question". No match: "No questions match these filters." with "Clear filters".

Stories:
- Given a new multiple choice question with no tag, when the teacher presses Save, then the form says "Add at least one subtopic tag."
- Given a question used in a handed-in submission, when a teacher opens it, then every field is read-only and "Make a copy" is offered (D-56).
- Given a fill the gap question on Al-Ikhlas, 112:1 to 4, when a student opens it, then the ayat render from the Tanzil file with gaps at the stored positions.
- Given an unused question, when the teacher deletes it, then it goes; a used one offers "Archive" only.

Rules:
- Quran text enters a question only through the reference picker. "Add Arabic term" is for vocabulary, and its panel says "For Quran text, use Add Quran reference."
- Demo items show "Demo content, not yet reviewed by a scholar" (D-35).
- A question's marks feed evidence as marks awarded over maximum marks ([04-learning-model.md](04-learning-model.md)).

Logic and data: `questions` and `quranAyahs` in [07-data-model.md](07-data-model.md); auto-marking rules (A-07) and save, copy and archive actions in [08-api-and-events.md](08-api-and-events.md).

## B-07 Lessons (P1)

Purpose: teaching resources tagged to subtopics, which students read from their curriculum and from New cards.

Screen: a list like the question bank. The editor has Title and blocks: Text, Arabic term (Arabic, transliteration and English meaning), Quran reference (surah and ayah range, shown from the Tanzil file) and Link (an https address and a label). Then Tags (one to three), Tradition tag and Status, with a 360 px preview.

States: empty: "No lessons yet." with "New lesson".

Stories:
- Given a lesson with an Arabic term, when a student taps the term, then a bottom sheet shows the Arabic, the transliteration and the meaning ([03-student-app.md](03-student-app.md#c-06-my-curriculum-p0)).
- Given a link that starts with "http:", when the teacher presses Save, then the form says "Links must start with https://" (D-72).
- Given a lesson tagged with Idgham and approved, when a student opens Idgham, then the lesson is listed under "Learn".

Rules: a link opens only after the notice "This opens a website outside Sabaq." (D-72). Only approved lessons reach students (D-35). Lessons follow the same copy and archive rule as questions (D-56).

Logic and data: `lessons` in [07-data-model.md](07-data-model.md).

## B-08 Content review status (P2)

Purpose: no item reaches a student until a person has reviewed it (D-35).

Screen: a status chip on every question and lesson: "Draft", "Reviewed by Ustadh Kamal, 2 Dec" or "Approved by Ustadha Huda, 3 Dec". The actions are "Mark as reviewed" (any staff member except the author) and "Approve" (the head, at any status). The bank and lesson lists gain the filter "Needs review".

Stories:
- Given B-08 is live and an assessment holds two draft questions, when a teacher sets work, then the dialog lists them and refuses with "2 questions are not approved yet."
- Given an approved question, when a teacher changes its text, then it returns to Draft with "Changing the text sends it back for review." (D-57).
- Given a teacher wrote a question, when they open it, then "Mark as reviewed" is not offered to them.

Rules: before B-08 ships, new items save as approved, so the P0 loop works (D-57). Seed items are approved and carry the demo note (D-35). Changing tags or difficulty keeps the status.

Logic and data: the review fields on `questions` and `lessons` in [07-data-model.md](07-data-model.md).

## B-09 Assessment builder (P0)

Purpose: group questions into a named assessment that can be set as work.

Screen: on the left, a question picker with the bank's filters and "Add". On the right, the assessment: Title, Kind (Homework, Exam, Practice, Diagnostic), Instructions (optional, 300 characters) and the question list (drag to reorder, marks editable per question). Below the list: Total marks and Time limit (exams only, 5 to 120 minutes). Then "Show answers" ("After hand-in", the default, or "After return", the default for an exam; D-55), "Shuffle question order" and, for exams from P2, "Done on paper" (D-62). Buttons "Save", "Preview as student" and "Set work".

States: empty: "Add questions from the bank on the left."

Stories:
- Given an exam with no time limit, when the teacher presses Save, then the form says "Exams need a time limit."
- Given a saved homework, when the teacher presses Set work, then the set work dialog opens with it chosen (B-10).
- Given "Done on paper" is ticked, when the teacher edits, then the question list becomes a list of subtopics with a maximum mark each.
- Given an assessment with handed-in work, when a teacher opens it, then its questions are read-only and "Make a copy" is offered.

Rules: for the Diagnostic kind, "Build a diagnostic" picks one medium question for the first subtopic of each topic in a subject, 6 to 8 in all ([cold start in 04](04-learning-model.md#cold-start)). The kind sets the evidence weight ([04-learning-model.md](04-learning-model.md)) and the XP rule ([05-gamification.md](05-gamification.md)).

Logic and data: `assessments` in [07-data-model.md](07-data-model.md).

## B-10 Set work (P0)

Purpose: set an assessment to a class or to chosen students with an open date and a due date, and follow the hand-ins.

Screen:
- Set work dialog: Assessment (search, or "Quick set" from a subtopic, D-63); Set to ("Whole class" or "Chosen students", a list with checkboxes and, when opened from the heatmap, "Select struggling students"); Opens (default now); Due (default the start of the class's next class session); Note to students (optional, 140 characters); the button "Set work". For an exam, Opens and Due bound the window in which a student can start.
- Set work list: Title, Kind, Set to ("Class 3A" or "3 students"), Opens, Due, Handed in ("9 of 14"), To mark and Status (Upcoming, Open, Past due, Closed).
- Detail: a row per student with Status, Score, Handed in and Late, and the actions "Mark" (B-11), "Change due date" (for everyone or one student), "Close" (no more hand-ins) and "Remove" (only while nobody has started).

States: no work yet: "No work set yet." with "Set work".

Stories:
- Given the heatmap shows "Reteach?" on Idgham, when the teacher chooses "Quick set", then a homework of up to five approved Idgham questions, easiest first, opens in the dialog for editing.
- Given work set to one student, when it saves, then only that student gets a Due work card and the notification "New work: Idgham homework. Due Thursday."
- Given work tagged with a subtopic that is closed for the class, when the teacher presses Set work, then the dialog says "1 subtopic in this work is not open for Class 3A. Open it now?" with "Open and set work" and "Set work anyway".
- Given work past its due date, when a student hands in, then the detail shows "Late" and the work counts in full for mastery but loses the on-time XP ([05-gamification.md](05-gamification.md)).

Rules: students see work from its open date. Each student the work is set to gets one notification (A-13). Closing an assignment stops new hand-ins and keeps every submission.

Logic and data: `assignments` and `submissions` in [07-data-model.md](07-data-model.md); set work, change a due date, close and remove in [08-api-and-events.md](08-api-and-events.md).

## B-11 Marking queue (P0)

Purpose: mark what the API cannot (short answers and teacher checks), write feedback, return work and re-mark.

Screen:
- Queue: one row per assignment with Title, Class, Waiting and Oldest handed in, and filters Class and Type (Short answer, Teacher check, Recitation). Exams appear even when every item was auto-marked, because an exam always waits for a teacher's return ([08](08-api-and-events.md)). "Return all marked (6)" returns every submission saved for later.
- Marking screen: on the left, the assignment's students with a status dot; in the centre, one submission item by item. An auto-marked item shows the answer with "Right" or "Wrong" and "Change mark". A short answer shows the answer, the model answer and a marks box with "Full marks", "Half" and "Zero". A teacher check shows its steps with a tick each. Under the items, "Feedback" (500 characters) for the whole submission. Buttons: "Return to student" (primary), "Save for later" and "Next student".
- Class marking grid: for an assessment of teacher checks only, students by steps with a tick per cell and "Save and return", marked in class with no hand-in.
- On a returned submission: "Change marks", then "Return again".

States: empty: "Nothing to mark."

Stories:
- Given a submission with two short answers, when the teacher marks both and presses Return to student, then its status is returned, `SubmissionMarked` is raised and the student sees the score, the feedback, XP and stars (D-54).
- Given a teacher presses Save for later, when the student opens Work, then the item still reads "Handed in".
- Given a returned submission, when the teacher changes a mark and presses Return again, then the old evidence is voided and replayed, and XP already earned stays ([04-learning-model.md](04-learning-model.md)).
- Given a wudu teacher check, when the teacher ticks four of five steps for a student in the grid and saves, then that student gets 4 of 5 marks with no hand-in.

Rules: marks are whole or half marks. Feedback sits on the work, and students cannot reply (D-34). Marks count from return (D-54).

Logic and data: `submissions` and `evidence` in [07-data-model.md](07-data-model.md); save marks, return, return all and re-mark, and the `SubmissionMarked` payload, in [08-api-and-events.md](08-api-and-events.md).

## B-12 Recitation marking (P1)

Purpose: record a teacher's listening result in two or three taps in class, and mark recordings later. Only these results move Qaida, Tajweed and Hifz (D-28).

Screen:
- In class, `/teacher/recitation`, which also works from 360 px (D-75): pick a class, then a grid of student tiles with the last portion and last rating. Tapping a student opens a panel with Subtopics (one to three; default: the last ones marked for this student), Portion (surah and ayah range, or a Qaida page; default: the last portion for this part), Part ("New lesson (sabaq)", "Recent revision (sabqi)", "Old revision (manzil)"; default new lesson) and five rating buttons. Tapping a rating saves the mark. The toast says "Saved for Amina R." with "Change" and "Add details".
- "Add details": five mistake counters with plus and minus buttons, the Tajweed rubric (four criteria, each 1 to 4), a note (300 characters) and, on a Hifz new lesson (sabaq) mark, the switch "Memorised", which counts towards the Hifz Steps achievement ([05](05-gamification.md)).
- Recordings, in the Recordings tab of `/teacher/marking`: a list with Student, Question or portion, Length, Handed in and "Deleted in 52 days", oldest first. The player has play, pause and seek (A-18), above the same mark form and "Return to student".
- Hifz record and hifz plan, on the student page's Recitation tab (B-15): the record lists date, part, portion, rating, mistakes and source ("Class" or "Recording"). The plan has Unit (Lines or Pages), New lesson size, Recent revision window and Old revision cycle.

Labels (D-70):

| Field | Values |
|---|---|
| Rating | 5 Excellent, 4 Very good, 3 Good, 2 Needs practice, 1 Repeat |
| Mistakes | Clear mistake (lahn jali), Tajweed slip (lahn khafi), Stumble, Prompt (luqma), Forgotten |
| Rubric, each 1 to 4 | Accuracy, Articulation, Rules applied, Fluency and stops |

States: no recordings: "No recordings waiting." A deleted recording's row: "Recording deleted after 60 days."

Stories:
- Given the in-class screen, when the teacher taps Amina R. and then "4 Very good", then a recitation mark saves with the default subtopic, portion and part in two taps, `RecitationMarked` is raised and Amina's hifz record shows it.
- Given a wrong rating, when the teacher taps Change in the toast and picks another rating, then the mark updates, its `markVersion` rises and its evidence is replaced.
- Given a recording from a recitation question, when the teacher plays it, rates it and presses Return to student, then the submission is returned and the student's result shows the rating word.
- Given a recording handed in 60 days ago, when the nightly tick runs, then the audio is deleted and the mark stays (A-18).

Rules:
- Hifz records say "new lesson (sabaq)", "recent revision (sabqi)" and "old revision (manzil)" (D-01, D-29). Hifz has no board (D-29).
- The rating becomes a score from 0.2 to 1.0 ([04-learning-model.md](04-learning-model.md)).
- A recording plays only for the class's teachers (D-08, D-53). The hifz plan defaults to lines for bands A and B and pages for C and D (D-71).
- Students see the rating word and the note, never the mistake counts or the rubric ([08](08-api-and-events.md)).

Logic and data: `recitationMarks` and `recordings` in [07-data-model.md](07-data-model.md); save a recitation mark, undo it and stream a recording in [08-api-and-events.md](08-api-and-events.md).

## B-13 Class heatmap (P0)

Purpose: show at a glance which students have and have not learned what, from subjects down to subtopics, and where a class needs reteaching.

Screen: class page, Heatmap tab.
- Above the grid: the legend (always visible), the breadcrumb ("All subjects / Tajweed / Noon sakinah and tanween"), "Sort: Name" or "Sort: Lowest first", and "Show struggling only".
- The grid: a CSS grid built by hand (D-39). The first column (students) and the header row (subjects, topics or subtopics) are sticky; the top row, "Class", summarises the class. Cells are 44 by 44 px with a 2 px gap, and the grid scrolls sideways inside its frame.
- Drill: clicking a column header goes down one level, from subjects to the subject's topics to the topic's subtopics. The breadcrumb goes back up. The subtopic level shows the subtopics open in the class scheme.
- A cell shows the student's progress at that level (subject, topic or subtopic): its colour is the status band, and its number is the mastery rounded to a whole number. A Not started cell shows no number.

Colours. The bands use one blue hue from light to dark, the 250, 500, 600 and 700 steps of the blue ramp in the dataviz reference palette. A single hue reads its order by lightness, so every type of colour-vision deficiency sees the same order. The ramp passed the ordinal checks of the dataviz validator: lightness falls at every step, each adjacent step differs by at least 0.06 in lightness, and the lightest band reaches 2.1:1 against white. Each number ink passes WCAG AA (4.5:1) and APCA 60 on its fill.

| Band | Fill | Number ink | Contrast of ink |
|---|---|---|---|
| Not started | `#f0efec` with a 1 px `#e1e0d9` border | No number | n/a |
| Learning | `#86b6ef` | `#0b0b0b` | 9.3:1 |
| Practising | `#256abf` | `#ffffff` | 5.4:1 |
| Secure | `#184f95` | `#ffffff` | 8.1:1 |
| Mastered | `#0d366b` | `#ffffff` | 12.0:1 |
| No content | 45 degree lines of `#c3c2b7` on `#ffffff` | No number | n/a |
| Exempt (A-16) | `#ffffff` with a 1 px dashed `#898781` border | No number | n/a |

- Struggling marker: a `#0b0b0b` triangle with 14 px sides in the cell's top-right corner, inside a 2 px `#ffffff` ring. It is a shape, so it never depends on colour, and on every band either its fill or its ring clears 3:1. At subject and topic level it shows when any subtopic below is Struggling.
- "Reteach?" marker: a chip on a subtopic's column header, `#fab219` fill with `#0b0b0b` text ("Reteach?", 10.7:1). It appears while a class focus point is open on that subtopic: at least 40% of the class, and at least three students, Struggling ([04-learning-model.md](04-learning-model.md)). At topic and subject level the header shows "Reteach? 2" for the count below.
- Class row: the mean mastery of the students with evidence, coloured by the band of that mean (same cut-offs, no gate, per 04).

Tooltip: on hover on desktop, on tap on a tablet and on keyboard focus. It shows the student, the path ("Tajweed / Noon sakinah and tanween / Idgham") and the band with mastery ("Practising, 56"). Then the number of results and the date of the last one ("4 results, last on 21 Nov"). When they apply, it adds "Struggling" (in `#d03b3b` with the triangle), "Review due" and "Focus point open". At topic and subject level it adds "Secure or better: 3 of 6 subtopics". On the class row: "Students with results: 11 of 14. Struggling: 6 (43%). Not started: 3 (21%)."

Trace drawer, "Why this number?": a click (or Enter) on a cell opens a 480 px drawer on the right. At subtopic level it shows the band, mastery, confidence, review box and next review date. Below them come the last eight evidence steps, each with date, work title, score, difficulty, weight, and mastery before and after, labelled "Late" or "Voided" where that applies. Buttons: "Open curriculum" (B-15), "Set work for Rayan K." (B-10) and, from P2, the overrides (A-16). At topic or subject level it lists each child node with importance, mastery and band, and whether it counts in the roll-up; clicking a row opens that node's trace.

"Reteach?" popover: "6 of 14 students are finding Idgham hard." with "Set work for the class", "Set work for these 6" and "Taught again". Taught again resolves the class focus point and pauses it for 14 days ([focus points in 04](04-learning-model.md#focus-points), LM-18).

States: no students: "Add students to see the heatmap." Nothing open at a level: "Nothing is open in Noon sakinah and tanween yet. Open subtopics in the Scheme tab." Loading: a grey skeleton grid. The grid fetches on open, on window focus and every 30 s while visible.

Stories:
- Given Class 3A at subject level, when the teacher clicks the Tajweed header, then the grid shows Tajweed's topics and the breadcrumb reads "All subjects / Tajweed".
- Given 6 of 14 students are Struggling on Idgham, when the teacher opens Noon sakinah and tanween, then the Idgham header shows "Reteach?" and its popover offers "Set work for the class".
- Given Rayan K.'s Idgham cell, when the teacher clicks it, then the trace drawer opens with Rayan's last eight steps on Idgham and "Open curriculum".
- Given Amina R.'s Idgham homework is returned, when the grid next fetches, then Amina's Idgham cell shows the new band colour and number.
- Given a keyboard user, when they tab into the grid, then the arrow keys move between cells, Enter opens the trace and Esc closes it.

Rules: only staff see a heatmap (A-03). A Struggling marker or "Reteach?" never appears in the student app.

Logic and data: bands, the Struggling flag, roll-up and the class focus point in [04-learning-model.md](04-learning-model.md); `subtopicProgress`, `topicProgress`, `subjectProgress` and `focusPoints` in [07-data-model.md](07-data-model.md); read the class heatmap and read a trace in [08-api-and-events.md](08-api-and-events.md).

## B-14 Classes heatmap (P1)

Purpose: compare classes by subject and topic, for a teacher with several classes and for the head.

Screen: `/teacher/heatmap`. Rows are classes (own classes; the head sees all); columns are subjects, and clicking a subject header shows its topics. A cell shows the mean mastery of the class's students with evidence, coloured with the B-13 palette, and a "Reteach? 2" chip when class focus points are open below it. Hatched means nothing with content is open.

Tooltip: "Class 3A, Tajweed: mean 58, Practising. Results from 11 of 14 students. Struggling: 3 (21%). Not started: 2 (14%)."

States: a class with no students shows its row with "No students".

Stories:
- Given the head, when they open Heatmap, then every class appears; given a teacher, only their classes.
- Given a click on the Class 3A Tajweed cell, then Class 3A's heatmap opens drilled into Tajweed.

Rules: means use only students with evidence ([04-learning-model.md](04-learning-model.md)).

Logic and data: read the classes heatmap in [08-api-and-events.md](08-api-and-events.md).

## B-15 A student's curriculum for teachers (P0, P1)

Priority: P0 for the view, P1 for the actions.

Purpose: the same curriculum the student sees, with the numbers, flags and traces behind it, and the teacher's actions on one student.

Screen: `/teacher/students/:studentId`. The header shows the avatar tile, display name, class, age band, level, streak, last active and status. Tabs:
- Curriculum: the student's tree in staff words. Each row has stars, band, mastery number, the Struggling marker, "Review due", a focus point chip, an exception chip ("Open for this student" or "Locked for this student") and "Exempt". Each subtopic row opens the trace drawer of B-13.
- Next up: the student's five cards in order, each with the staff line and priority from [04](04-learning-model.md#next-up) ("Focus point, teacher: Idgham. Listen for the nasal sound", 437). The switch "Show student words" swaps in the lines the student reads ([03-student-app.md](03-student-app.md#a-09-next-up-cards-p0)).
- Focus points: see A-12 below.
- Work: the student's assignments with status, score and "Late", each opening the submission.
- Recitation: the hifz record and hifz plan (B-12).
- Placement: see A-17 below.

P1 actions: "Add focus point", "Set work for this student", "Open for this student", "Lock for this student", "Follow class scheme" and "Helper award" (one tap, no text, [05](05-gamification.md)).

States: a student with no evidence: "No results yet. Set work or mark a recitation to start."

Stories:
- Given a teacher of Class 3A, when they open Amina R.'s page, then they see Amina's curriculum with mastery numbers and Struggling markers, and an audit entry "Viewed curriculum" is written (D-77).
- Given a teacher who does not teach Amina's class, when they open Amina's page from a link, then the API returns 403 and the page says "You can only see students in your classes."
- Given the teacher pins a focus point on Idgham with the note "Listen for the nasal sound", when they open the Next up tab with "Show student words" on, then the focus card reads "Ustadha Huda picked Idgham for you: Listen for the nasal sound."

Rules: only the class's teachers and the head can open this page (D-34). The Next up tab shows what the API computes for the student and is never edited here.

Logic and data: read a student's curriculum, read Next up for a student and read a trace in [08-api-and-events.md](08-api-and-events.md); Next up tiers in [04-learning-model.md](04-learning-model.md); `auditLog` in [07-data-model.md](07-data-model.md).

## B-16 Teacher dashboard (P1)

Purpose: what needs the teacher today, on one screen.

Screen: five cards.
- To mark: submissions waiting, grouped by assignment, oldest first, with "Mark now".
- Recordings waiting: a count, and "The oldest is deleted in 9 days."
- Due this week: set work with class, due date and "9 of 14 handed in".
- Focus points: open focus points in the teacher's classes, pinned first, then "Reteach?" markers with class and subtopic, each with "Open".
- Class goals: per class, "Class 3A: 860 of 1,400 XP" with a small 36-tile mosaic.

States: each card has its own empty line: "Nothing to mark.", "No recordings waiting.", "No work due this week.", "No open focus points." and "Class goals start when your classes earn XP."

Stories:
- Given hand-ins waiting in two classes, when the teacher opens the Dashboard, then To mark lists both assignments, oldest first.
- Given a new class focus point on Idgham, when the Dashboard loads, then it is the first row of Focus points with "Reteach?".
- Given a head, when they open the Dashboard, then it shows "My classes", with the switch "All classes".

Logic and data: read the dashboard in [08-api-and-events.md](08-api-and-events.md); class goals in [05-gamification.md](05-gamification.md).

## B-17 Board settings (P1)

Purpose: the teacher decides how the class's boards look and can start the class screen.

Screen: class page, Board tab. The settings sit on the left. On the right is the full board as staff see it: every row, rank, weekly XP and a "Hidden" or "Away" marker. Each row has the action "Helper award", which is also on the student page (B-15).
- Mode: "Goal only" ("Students see the class goal and their own progress."), "Kind" ("Students see the top 10 and their own place.") and "Full" ("Adds the term board, Most improved and the School race."). Until a teacher picks one, the mode is Goal only while any student in the class is in band A, and Kind otherwise (D-31).
- "Show tiers instead of ranks" (Leading, Rising, Starting). Students see the Leading and Rising names and only their own Starting chip.
- Board line (80 characters), default "We learn to please Allah, not to beat each other."
- Class goal: XP target, default 100 per student ([05-gamification.md](05-gamification.md)).
- Hidden boards: Term board, Most improved, School race.
- Hidden students: "Hide from boards" per student, and "Tag as away" for a student who is away for a while. Both keep the student's XP in the class goal ([05](05-gamification.md)).
- Pause weeks: weeks this class's boards pause, for exam weeks. School break weeks pause every class by themselves (B-03).
- "Reset this week": the confirm asks for a reason, archives the week and starts the board from zero.
- "Start class screen": opens [C-15](03-student-app.md#c-15-class-screen-p1) in a new window.

States: no XP yet this week: "Nobody has earned XP this week yet."

Stories:
- Given a class with a band A student and no mode chosen, when the Board tab opens, then the mode reads Goal only.
- Given the teacher hides Rayan K., when students open Boards, then Rayan's row is gone, Rayan's XP still counts for the class goal, and Rayan sees the board without a rank (D-64).
- Given an exam week is paused, when students open Boards, then they see "Boards are paused this week." and their XP still counts for levels.
- Given the teacher gives Zayd A. a Helper award, when it saves, then Zayd gets the award's XP; a third award in one week is refused with "Zayd has had two Helper awards this week." (D-78).

Rules: settings live in `boardSettings` with the field names of [05-gamification.md](05-gamification.md). Hiding, pausing and resetting write an audit entry (A-16).

Logic and data: save board settings, give a Helper award and reset a week in [08-api-and-events.md](08-api-and-events.md).

## B-18 Attendance (P2)

Purpose: mark who came to a class session. Attendance feeds XP and streaks.

Screen: class page, Attendance tab. Pick a class session and date (default today's session, or the latest one). Each student row has three buttons: "Present", "Absent" and "Excused" (D-69). "Mark all present" and "Save" sit above the list.

States: a break week: "Break week. No classes." A class with no class sessions: "This class has no class sessions. Ask your head to add them."

Stories:
- Given a student marked Present, when the teacher saves, then the student gets attendance XP once for that day and the day counts as active for the streak ([05-gamification.md](05-gamification.md)).
- Given a student marked Excused, when the week closes, then the student's streak is frozen for that week.
- Given attendance saved 8 days ago, when the teacher opens it, then it is read-only.

Rules: attendance is per class session and date. Staff can change it for 7 days (D-69).

Logic and data: `attendance` in [07-data-model.md](07-data-model.md).

## B-19 Paper exam results (P2)

Purpose: put the results of an exam sat on paper into the model.

Screen: on the detail of an exam set as "Done on paper" (D-62), "Enter paper results" opens a grid of students by subtopics. Each cell takes marks out of that subtopic's maximum, and each student row has an "Absent" switch. Button "Save and return".

Stories:
- Given marks for 14 students, when the teacher presses Save and return, then each student gets a returned submission, evidence per subtopic with the exam weight, and the heatmap updates.
- Given a mark above the maximum, when the teacher leaves the cell, then it says "Marks cannot be more than 10."
- Given a student set to Absent, when results save, then that student gets no evidence and the work reads "Absent".

Rules: the students' app shows a paper exam as "On paper in class" with its date and no player ([03-student-app.md](03-student-app.md#c-07-my-work-and-schedule-p0-p1-p2)).

Logic and data: enter paper results in [08-api-and-events.md](08-api-and-events.md); weights in [04-learning-model.md](04-learning-model.md).

## B-20 Printable termly report for parents (P3)

Purpose: parents have no login (D-26), so a paper report each term tells them how their child is doing.

Screen: class page, "Print reports" opens `/teacher/reports/:classId`. Each student gets one A4 portrait page with school name, term, display name and class. Per subject it shows stars and the staff band name, never "Struggling". Then attendance ("Present at 22 of 24 classes"), hifz this term (new lesson portions passed) and achievements earned this term. Last comes "Teacher's comment" (600 characters, typed on the screen and saved per student per term). Button "Print".

Stories:
- Given the report screen, when the teacher prints, then each student fills one page with no navigation.
- Given a student with no hifz marks, when the report renders, then the hifz block is left out.

Rules: a report shows no XP, ranks or boards (D-07).

Logic and data: read the term report in [08-api-and-events.md](08-api-and-events.md).

## B-21 Create a school (P3)

Purpose: the SaaS story: a head signs up a new madrasah.

Screen: `/signup` with "Madrasah name", "School code", "Your name", "Email" and "Password", and the button "Create school".

Stories:
- Given a free school code, when the head presses Create school, then the school, the head and a copy of the seed curriculum tree (no content) are created, Mailpit gets "Welcome to Sabaq", and the head lands on School set-up.
- Given a taken code, when they press Create school, then the form says "That school code is taken."

Rules: no payment step (01, out of scope).

Logic and data: create a school in [08-api-and-events.md](08-api-and-events.md).

## A-12 Focus points, staff side (P1)

Purpose: the subtopics a student, or a whole class, needs to work on, made by rules or by a teacher.

Screen: the Focus points tab of the student page, and the dashboard card. Columns: Subtopic, Kind (Struggling, Slipped, Blocked, Teacher, Class), Made by ("Rule" or the teacher's display name), Opened, Due, Pinned, Note and Status (Open, Resolved, Expired, Removed). Actions: "Add focus point" (Student or Whole class, Subtopic, Note of 140 characters, optional Due date, Pin), "Pin" or "Unpin", "Edit", "Set work from this", "Resolve", "Remove" and, on a class point, "Taught again" (B-13).

Stories:
- Given Rayan K. turns Struggling on Idgham, when the worker runs, then a focus point of kind Struggling opens and Rayan's Next up gets a Focus point card.
- Given a pinned focus point, when Rayan's results improve, then no rule closes it, and it comes first among the focus cards.
- Given a teacher removes a rule-made point, when the rule fires again within 14 days, then no new point opens unless two new low results arrive.

Rules: one open focus point per student and subtopic. Students see the teacher's note and never the kind ([03-student-app.md](03-student-app.md#a-09-next-up-cards-p0)).

Logic and data: rules, expiry and urgency in [04-learning-model.md](04-learning-model.md); `focusPoints` in [07-data-model.md](07-data-model.md).

## A-13 Staff notifications (P1)

Purpose: tell staff what needs them, in the app and, for account matters, by email.

Screen: the bell in the top bar with the unread count; a dropdown of the latest 10 with "See all" and "Mark all as read". A click opens the target and marks the notification read.

| Kind | Example | Email to Mailpit |
|---|---|---|
| Work handed in | "9 hand-ins for Idgham homework (Class 3A)", grouped per assignment per hour | No |
| Recording waiting | "Amina R. handed in a recitation." | No |
| Recordings expiring | "3 recordings in Class 3A are deleted in 7 days." | No |
| Reteach? | "Reteach? 6 of 14 students in Class 3A are finding Idgham hard." | No |
| Class goal reached | "Class 3A reached this week's goal." | No |
| Student locked out | "Rayan K. is locked out. Reset the PIN on the class page." | Yes, to the class's teachers (D-60) |
| PIN reset | "Ustadh Kamal reset the PIN for Rayan K. at 17:42." | Yes, to the staff member who reset it and the head, never the PIN |
| Staff invite | The set-password link | Yes, email only |
| Invite accepted | "Ustadha Huda joined Sabaq." (head) | No |

States: empty: "You are all caught up."

Stories:
- Given a notification is raised for a teacher, when the teacher has the app open, then it appears within 2 s through the live hub (A-14).
- Given five wrong PINs for Rayan K., when the lockout starts, then each of the class's teachers gets the notification and the email.

Rules: notifications never mention ranks or board changes (01, nudge techniques).

Logic and data: `notifications` in [07-data-model.md](07-data-model.md); `NotificationRaised` and the hub in [08-api-and-events.md](08-api-and-events.md).

## A-16 Overrides and the audit log (P2)

Purpose: let a teacher correct the model when they know better, with a reason on record.

Screen: in the trace drawer (B-13) and the Curriculum tab (B-15):
- "Set level": pick Learning, Practising, Secure or Mastered, with a required reason of 3 to 200 characters. The trace then shows "Level set by Ustadh Kamal: {reason}".
- "Void" on an evidence row, with a required reason. A voided row stays in the trace, struck through, with the reason.
- "Exempt" for one student and one subtopic, with a reason, and "Remove exemption".
- The audit log, head only, in School set-up: Who, When, Action, Student, Subtopic and Reason, with filters by staff member, student, action and date.

Stories:
- Given Amina R. read Madd well in class, when the teacher sets Madd to Secure with the reason "Read it to me in class", then Amina's mastery on Madd becomes 80, the band Secure, and the audit log records who, when and why ([overrides in 04](04-learning-model.md#teacher-overrides-and-the-audit-log)).
- Given a result marked against the wrong student, when the teacher voids it with a reason, then the model replays without it.
- Given an exempt subtopic, when Amina opens the curriculum, then the subtopic is hidden there and gone from Next up and the roll-ups.

Rules: overrides never change XP already earned. Every override, scheme change, board reset and curriculum view writes `auditLog` (D-77).

Logic and data: override events in [04-learning-model.md](04-learning-model.md); `auditLog` in [07-data-model.md](07-data-model.md).

## A-17 Placement (P2)

Purpose: a sensible start for a new student or a new subject.

Screen: the Placement tab on the student page, and "Set placement" on the class page's Students tab, which opens a grid of students by subjects. Each cell has "Beginner", "Some knowledge" and "Confident". "Set diagnostic quiz" per subject sets the subject's diagnostic (6 to 8 questions) to the chosen students (B-10).

Stories:
- Given "Some knowledge" for Hana M. in Fiqh, when it saves, then a placement event lands Hana's open Fiqh subtopics in Practising.
- Given "Beginner", when it saves, then nothing is written.
- Given Hana already has Fiqh results, when the teacher opens the cell, then it is read-only with "Hana already has results in Fiqh, so placement is closed."

Rules: placement writes events on the subtopics open for the student at that moment, never makes a subtopic Secure, and is allowed only before the student's first result in the subject. Saving again voids the earlier placement events ([cold start in 04](04-learning-model.md#cold-start)).

Logic and data: placement and the diagnostic in [04-learning-model.md](04-learning-model.md); set placement in [08-api-and-events.md](08-api-and-events.md).
