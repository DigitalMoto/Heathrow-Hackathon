# Student app

The student app is the `/student` area of the one Vite React app (D-11), a mobile-first PWA for children aged 5 to 16 (D-02) that also works on a tablet and a laptop. This file covers every lane C feature (C-01 to C-19) and what students see of A-09 (Next up), A-10 (practice sets) and A-15 (install). The model's logic lives in [04-learning-model.md](04-learning-model.md), XP, stars, boards and animations in [05-gamification.md](05-gamification.md), collections in [07-data-model.md](07-data-model.md), and every action named here maps to an endpoint in [08-api-and-events.md](08-api-and-events.md). Every person and class in the examples is fictional; the demo school code is shown as `DEMO`.

## Screen map

```
/student/login                         Sign in (C-01)
/student                               Home: Next up, level ring, streak chain, class goal (C-02, A-09)
/student/work                          Work, tabs: To do, Done, Agenda (C-07)
/student/do/:submissionId              Player for homework, practice, exams and recitation (C-03, C-04, C-05, A-10)
/student/do/:submissionId/result       Result screen (C-03)
/student/curriculum                    My curriculum: subjects (C-06)
/student/curriculum/:subjectId         A subject's topics
/student/topics/:topicId               A topic's subtopics
/student/subtopics/:subtopicId         Subtopic detail, results and lessons
/student/lessons/:lessonId             A lesson (content from B-07)
/student/boards                        Boards, tabs: This week, Term, Most improved, School (C-10, C-11, C-12)
/student/me                            Me: level, streak, links below (C-08, C-13, C-14, C-18)
/student/me/progress                   Progress (C-08)
/student/me/achievements               Achievements (C-13)
/student/me/settings                   Settings (C-18)
/student/notifications                 Notifications (C-17)
/teacher/classes/:classId/screen       Class screen (C-15), opened by staff
```

The bottom tab bar has five tabs: Home, Work, Curriculum, Boards and Me. Work shows a badge with the number of items due this week. The notification bell sits in the top bar of every screen.

## Layout rules

- 360 to 767 px: one column with a 16 px side gutter, a 56 px top bar (screen title and bell) and a 64 px bottom tab bar plus the device's safe-area inset. Content scrolls between the bars, and the page never scrolls sideways.
- 768 to 1023 px (tablet): the same bars; content is at most 720 px wide and centred. Home uses two columns.
- From 1024 px (laptop): the tab bar becomes an 88 px rail on the left with the same five items, and content is at most 960 px wide.
- Targets are at least 48 by 48 px with 8 px between them (56 px in young learner mode, C-19). Base text is 16 px (18 px in young learner mode). Numbers that count up use tabular digits.
- Arabic: every Arabic run is a span with `lang="ar" dir="rtl"`. Ayat use Amiri Quran at 28 px or more with a line height of 2 and are never cut inside an ayah; other Arabic uses Noto Naskh Arabic at 20 px. Arabic never gets letter-spacing or text-transform. Tapping an Arabic term opens a bottom sheet with the Arabic, the transliteration and the meaning; nothing depends on hover (domain.md sections 5 and 6).
- A screen that shows Quran text never runs confetti, bursts or sparkles (domain.md section 5).
- Words: students see the child words for bands (below), never the word "Struggling", and never another student's stars, marks, bands or progress. Copy never says "he" or "she" about a student.
- The Tanzil credit, "Quran text: Tanzil Project, tanzil.net. Licence CC BY 3.0.", sits at the foot of every screen that shows Quran text and in Me under About (D-36). Light theme only (D-74).

Shared states, used by every screen unless a section says otherwise:

| State | Behaviour and words |
|---|---|
| Loading | Skeleton cards in the shape of the final screen. After 10 s with no answer it becomes the error state. |
| Error | "Something went wrong. Check your internet and try again." with "Try again". A 403 says "You can only see your own work." |
| Offline | The full-screen offline message in PWA rules. |
| Empty | One friendly sentence and the next thing to do. |

## PWA rules

- Manifest (one for the app, D-11): name "Sabaq", short name "Sabaq", `start_url` "/student" (D-51), `scope` "/student/", `display` "standalone", icons at 192 and 512 px plus a maskable icon, and an `apple-touch-icon` link for iOS ([06-architecture.md](06-architecture.md)). Icons are geometric shapes, with no people or animals (D-33).
- Service worker (vite-plugin-pwa with `generateSW` and `autoUpdate`, as 06 sets): it precaches the app shell only, meaning the HTML, the JavaScript and CSS of the shell and the student area, the self-hosted fonts and the icons. Teacher chunks load from the network. API calls are network only: no API response and no student data is cached or written to the device for offline use.
- The device stores the access token, the school code, the sound setting and the install card's dismissal, and nothing else. In young learner mode it also stores the username.
- Offline: when the device has no connection, a full-screen message says "You are offline. Sabaq needs the internet to show your work." with "Try again". In the player, an answer that fails to save stays on screen with "Not saved yet. Check your internet." and is retried every 5 s; it is never written to device storage.
- Update: a new version installs by itself. Every answer is already saved on the server, so a reload in the player resumes at the same question.
- HTTPS: the phone reaches the app over HTTPS on the local network with an mkcert certificate (A-15, D-38). An iPhone also needs the mkcert root certificate installed as a profile (OQ-2).
- iOS installs a PWA only from Safari. Web Push (A-19, P3) stays off for every student until a teacher turns it on (`isPushAllowed` in [07-data-model.md](07-data-model.md)).

## Child words and age bands

Students see these words for the status bands. Staff words are in [02-teacher-app.md](02-teacher-app.md#b-13-class-heatmap-p0).

| Band (staff word) | Student sees | Stars |
|---|---|---|
| Not started | "Not started" | None |
| Learning | "Getting going" | A sprout, no star |
| Practising | "Practising" | 1 |
| Secure | "Got it" | 2 |
| Mastered | "Mastered" | 3 |

The Struggling flag has no student word. A student meets it only as a Focus point or Practise card that says "Idgham is tricky right now. A short practice will help." (04).

Stars: a lit star is `#eda100` with a 1.5 px `#8a5d00` outline (5.8:1 on white); an empty star is a 1.5 px `#898781` outline (3.6:1). A dim star keeps the outline and fills `#eda100` at 40% opacity. Stars never go down; a star dims when the work is stale and lights again when a review passes ([05-gamification.md](05-gamification.md)).

| Age band | What changes in the student app |
|---|---|
| A, 5 to 7 | The class board starts in goal only mode, so no names or ranks (D-31). Young learner mode (C-19, P3): 56 px targets, 18 px text, an icon beside every label, why lines cut to their first sentence, and a picture password. |
| B, 8 to 10 | Stars and band words. No mastery numbers (D-59). |
| C, 11 to 13 | Adds "Mastery 64 of 100" on subtopic detail and numbers on the Progress axis (D-59). |
| D, 14 to 16 | As band C. |

## Motion settings and sound

- Motion is a setting with three values (D-33, C-18). Auto, the default, follows the device's reduced-motion setting. Calm turns off movement: no rises, glides, bursts, confetti or pulses, and numbers show at once; colour and opacity changes stay. Full plays every animation, even when the device asks for reduced motion.
- In code: Motion's `MotionConfig` gets `reducedMotion` set to "user" for Auto, "always" for Calm and "never" for Full. canvas-confetti runs with `disableForReducedMotion: true` under Auto and never runs under Calm. Every animation in [05-gamification.md](05-gamification.md) has a colour or opacity fallback.
- Sound is off by default (D-33). "Sound effects" is a switch stored on the device (D-66). When on, it plays three short non-musical clips, synthesised with Web Audio: a soft click for a star, a double click for a level-up and a tick when a count-up ends ([05-gamification.md](05-gamification.md)). Sound plays only after a tap. The app never plays music or nasheed, and the class screen is always silent.

## C-01 Student shell and PWA (P0)

Purpose: sign a child in without email, and give every student screen its frame.

Screen:
- Sign in, `/student/login`: the title "Sign in", "School code" (capital letters, filled in from the last sign-in on this device), "Username", "PIN" (four boxes, number keypad, digits masked), the button "Sign in" and the link "I am staff" to `/login`.
- Shell: the top bar with the screen title and the bell, and the bottom tab bar (Home, Work, Curriculum, Boards, Me). "Sign out" is in Me.

States, with the exact messages:
- Wrong school code, username or PIN: "Check your school code, username and PIN." The message never says which one was wrong ([08](08-api-and-events.md)).
- After five wrong tries: "Too many tries. Ask your teacher to reset your PIN." (D-24).
- Expired session: "Please sign in again."

Stories:
- Given school code `DEMO`, username `aminar` and the right PIN, when Amina presses Sign in, then Home opens and the device keeps the school code for next time.
- Given five wrong PINs, when Amina tries again with the right PIN, then the lockout message shows, the API refuses the sign-in, and the class's teachers get a notification and an email (D-60).
- Given a staff member signed in, when the browser opens `/student`, then the app goes to `/teacher`.

Rules: no self sign-up and no email (D-24). The API builds the login id from the school code and username and checks the lockout counter (A-02). A session lasts 12 hours.

Logic and data: the student sign-in flow in [06-architecture.md](06-architecture.md) and [08-api-and-events.md](08-api-and-events.md).

## A-15 Install (P1)

Purpose: put Sabaq on the phone's home screen so it opens like an app.

Screen: a one-time card on Home after the second sign-in on a device, and an "Install Sabaq" row in Me.
- Android Chrome: the card says "Add Sabaq to your home screen." with "Install", which calls the saved `beforeinstallprompt` event.
- iPhone in Safari: "To install, tap Share, then Add to Home Screen."
- iPhone in another browser: "To install Sabaq, open this page in Safari."
- Installed (display mode standalone): no card and no row.

Stories:
- Given Android Chrome and the second sign-in, when Home opens, then the install card shows, and Install opens the browser's prompt.
- Given the card was dismissed, when 30 days pass, then it may show once more.
- Given an iPhone with the mkcert profile installed, when the student opens the HTTPS address in Safari, then the app loads with no certificate warning and can be added to the home screen.

Logic and data: mkcert and the local HTTPS set-up in [06-architecture.md](06-architecture.md).

## C-02 Home (P0, P1)

Priority: P0 for Next up; P1 for the level ring, streak chain and class goal.

Purpose: one screen that answers "what do I do next?" and shows the student's effort.

Screen, top to bottom at 360 px:
1. Greeting: "Assalamu alaikum, Amina" (a common greeting, "peace be upon you"), using the display name up to its first space, with a small level ring on the right (P1).
2. Next up: the first card large, then cards 2 to 5 (A-09).
3. Streak chain (P1, C-14) and the class goal mosaic in small (P1, C-12, opens Boards).

On a tablet and a laptop, Next up fills the left column and the level ring, streak chain and class goal sit in the right one.

The level ring (P1) is an SVG ring that fills with XP towards the next level. It shows the level number in the centre and "120 XP to level 5" under it, and opens Me.

States: a new student with nothing set: "Assalamu alaikum, Hana. Your teacher will set your first work soon."

Stories:
- Given homework is returned, when the student comes back to Home, then Next up is fetched again and the finished card is gone.
- Given the ring is nearly full, when a result's XP passes the level, then the ring fills and the level-up burst plays, or under Calm the new level fades in ([05-gamification.md](05-gamification.md)).
- Given a laptop at 1280 px, when Home opens, then Next up and the side column sit side by side and the rail replaces the tab bar.

Logic and data: read Home in [08-api-and-events.md](08-api-and-events.md); levels in [05-gamification.md](05-gamification.md).

## A-09 Next up cards (P0)

Purpose: turn the model into five things to do, each with a reason a 7-year-old can read, in place of a table of topics.

Screen: the first card is large (full width, 20 px title, a full-width 48 px button). Cards 2 to 5 are compact rows. Each card has:

| Part | Content |
|---|---|
| Kind label | "Due work", "Focus point", "Practise", "Review", "Build up" or "New" |
| Title | The work's title (Due work) or the subtopic's name |
| Where | Subject and topic, in small text |
| Why line | One or two short sentences, from the table below |
| Stars | The subtopic's stars, with a dim star when a review is due |
| Due chip | Due work only: "Due Thu 3 Dec" or "Late" |
| Button | Due work "Start" or "Carry on"; Focus point and Practise "Practise"; Review "Try again"; Build up "Keep going"; New "Start"; a card on a Recite subtopic "Record". A card with no practice set has no button (A-10). |

Why lines. These are the student lines of [Next up in 04](04-learning-model.md#next-up), copied here as UI copy; 04 is the source and wins if the two ever differ. They use short, everyday words that a 7-year-old can read. Slots in braces come from the API: {weekday} is a day name, {n} a number of days, {Teacher} the staff member's display name (D-84) and {note} the teacher's note.

| Card kind | When | Why line |
|---|---|---|
| Due work | Not yet due | "Due {weekday}: {title}. It practises {subtopic}." |
| Due work | Late | "{title} was due {weekday}. Late work still counts." |
| Focus point | A teacher made it | "{Teacher} picked {subtopic} for you: {note}." With no note: "Your teacher would like you to practise {subtopic}." |
| Focus point | Struggling | "{Subtopic} is tricky right now. A short practice will help." |
| Focus point | Slipped | "You knew {subtopic} well. A short practice will bring it back." |
| Focus point | Blocking | "{Subtopic} comes first. A short practice will get you ready for what is next." |
| Practise | Struggling, with no open focus point | "{Subtopic} is tricky right now. A short practice will help." |
| Review | The review is due | "You last did {subtopic} {n} days ago. A quick refresh keeps your stars shining." |
| Build up | Learning | "You have started {subtopic}. Another go will help it stick." |
| Build up | Practising | "{Subtopic} is nearly there. A good result or two will make it Got it." |
| New | Open and ready, after a prerequisite | "You are ready for {subtopic}. You have worked through {prerequisite}." |
| New | Open and ready, no prerequisite | "{Subtopic} is open for you. Have a look." |
| New | Opened for this student alone | "Your teacher opened {subtopic} for you." |

A card shows once per subtopic, at its highest tier. It may add one sentence for the next tier that also applies: "{title} is due {weekday}.", "Your teacher picked it too.", "It is tricky right now." or "It is due a refresh." In young learner mode (C-19) a card shows its first sentence only.

"Today's three" (P1): a line above the cards says "Today's three: finish three cards today for 20 XP." with "2 of 3 done". Any three hand-ins from different cards on one school day count ([05-gamification.md](05-gamification.md)).

States: nothing to do: "All done for now. Your teacher will open something new soon." Loading: one large and four small skeleton cards.

Stories:
- Given homework on Idgham due Thursday, when Amina opens Home on Monday, then the first card is Due work with "Due Thursday: Idgham homework. It practises Idgham." and "Start".
- Given Rayan turns Struggling on Madd and a rule opens a focus point, when Rayan opens Home, then a Focus point card says "Madd is tricky right now. A short practice will help." and no student screen shows the word Struggling.
- Given Ustadha Huda pinned a focus point on Idgham with the note "Listen for the nasal sound", when Amina opens Home, then the card says "Ustadha Huda picked Idgham for you: Listen for the nasal sound."
- Given a band A student in young learner mode, when Home opens, then each card shows only the first sentence of its why line.

Rules:
- Next up is computed on read: on every Home open and after every hand-in. It shows one card per subtopic and five cards, with no "See more".
- Students cannot dismiss or reorder cards; teachers pin and skip ([04-learning-model.md](04-learning-model.md)). Cards never name another student.

Logic and data: tiers, priorities and card selection in [04-learning-model.md](04-learning-model.md); read Next up in [08-api-and-events.md](08-api-and-events.md).

## A-10 Practice sets (P1)

Purpose: the work behind the Focus point, Practise, Review, Build up and New cards.

Screen: the card's button opens the player (C-03) with the header "Practice: Idgham", no due date and no timer. The result shows at once, with "4 of 5. Nice work.", the right answers, stars changed and XP.

Stories:
- Given a Practise card on Idgham, when Amina taps Practise, then the player opens with three to five approved Idgham questions, and the result shows as soon as Amina hands in.
- Given a Review card on Al-Ikhlas, a Recite subtopic, when Amina taps Record, then the recorder (C-05) opens with that portion, and the result says "Your teacher will listen and mark it." (D-58).
- Given Amina has earned this week's practice XP for Idgham, when Amina practises again, then the result says "You have earned all the practice XP for Idgham this week. Practice still helps your stars."

Rules:
- A practice set holds three to five approved, auto-marked questions on the card's subtopic, chosen by difficulty from the student's mastery. A Recite subtopic offers its approved recitation question as a recording task that a teacher marks. A card with neither has no button, and a direct link says "There is no practice for Idgham yet." (D-58, [practice sets in 04](04-learning-model.md#practice-sets)).
- A New card also links the subtopic's approved lesson. A practice set makes a practice submission, with its own weight and XP cap ([05-gamification.md](05-gamification.md)).

Logic and data: start a practice set in [08-api-and-events.md](08-api-and-events.md).

## C-03 Do work (P0)

Purpose: the player for homework and practice, for every question type, and the result screen.

Screen:
- Top bar: "Save and leave", the title and "Question 3 of 8". Below it, a row of question dots: tap one to jump; answered dots are filled.
- One question per screen, with "Back" and "Next". The last screen, "Check and hand in", lists answered and unanswered questions and has "Hand in". With gaps, a confirm says "You have answered 7 of 8. Hand in now?" with "Hand in" and "Keep going".

| Question type | Control |
|---|---|
| Multiple choice | One large button per option, at least 48 px tall, shuffled at render |
| True or false | Two large buttons, "True" and "False" |
| Matching | Tap an item on the left, then its match on the right. A matched pair shares a colour and a number; tap the pair to undo. Dragging is never needed. |
| Ordering | A list with "Move up" and "Move down" on each item and a drag handle. Arabic items run right to left. |
| Fill the gap | Tap a gap, then a word from the word bank; tap a filled gap to clear it. The student never types. A Quran gap sits inside the ayah, rendered from the Tanzil file, and the bank's words look like plain answer buttons, never game tiles. |
| Short answer | A text box of 500 characters with a counter and "Your teacher will mark this." |
| Recitation | The recorder (C-05) |
| Teacher check | "Your teacher will check this in class." with no input |

Autosave: an answer saves 1 s after it changes and on Next; "Saved" shows under the top bar. Work reopened on any device resumes from the server, and its button reads "Carry on".

Result screen, `/student/do/:submissionId/result`:
- Score: "6 of 8" with a ring. For work that waits for a teacher: "Handed in. Your teacher will mark 2 answers. Your XP and stars come when it is returned." (D-54).
- Answers: homework and practice show each auto-marked question with "Right" or "Not quite" and the right answer at hand-in. An exam shows them only after a teacher returns it (D-55).
- Feedback, once returned: "Feedback from Ustadha Huda" and the text.
- XP: "+33 XP" counts up, with lines such as "Handed in +20", "On time +5" and "Score +8" for 6 of 8 (C-09).
- Stars: each subtopic whose stars rose lights its star, for example "Idgham: Got it" with two stars.
- A level-up burst or an achievement banner when one was earned (C-13).
- Buttons: "Back to Next up" (primary) and "See my curriculum".

The score shows as soon as the API answers the hand-in. XP and stars come later from the worker. The screen listens on the live hub (A-14) and polls the result every 1 s for up to 10 s; if nothing arrives, it says "Your XP will show soon." ([08-api-and-events.md](08-api-and-events.md)).

Stories:
- Given an all-objective homework, when Amina hands it in, then the score shows at once and the XP counts up within 10 s.
- Given Amina closes the app halfway, when Amina opens the work on another device, then the saved answers are there and the button says "Carry on".
- Given a late hand-in, when the result shows, then it says "Handed in late. It still counts." and has no "On time" line.
- Given a teacher lowers a mark on re-mark, when Amina opens the result, then the new score shows and the XP already earned stays.

Rules: one submission per assignment; homework is handed in once, and a teacher who wants another go sets the work again (D-82). The result never shows another student's score. No confetti runs while Quran text is on screen.

Logic and data: save an answer, hand in and read a result in [08-api-and-events.md](08-api-and-events.md); auto-marking (A-07) and partial credit (D-80) in [02-teacher-app.md](02-teacher-app.md#b-06-question-bank-p0-p1).

## C-04 Exams (P1)

Purpose: a timed exam that a student sits once, inside the window the teacher set.

Screen:
- Start screen: title, subject, "20 minutes", "One go only. Once you start, the clock keeps running even if you leave." and "Start exam", then the confirm "Start now?".
- Player: as C-03, with the time left in the top bar ("14:32", tabular digits). At 5 minutes and at 1 minute a calm bar says "5 minutes left"; nothing flashes.
- After the due date: "This exam closed on Saturday 5 December. Talk to your teacher."

Stories:
- Given the timer reaches 0:00, when time runs out, then the saved answers are handed in and the screen says "Time is up. Your answers were handed in. Your teacher will return your result."
- Given Amina reloads the page during the exam, when the player opens, then the time left comes from the server.
- Given a handed-in exam, when Amina opens it again, then it reads "Handed in" and offers no second attempt.

Rules: the server times the exam. The deadline is the start plus the time limit; a start is allowed until the due date; at the deadline the server hands in the saved answers (D-79). After hand-in the student sees "Handed in. Your teacher will return your result." A teacher returns every exam, even a fully auto-marked one, and only then do the score, the feedback and the right answers show (D-55, [08](08-api-and-events.md)).

Logic and data: start an exam and the deadline hand-in in [08-api-and-events.md](08-api-and-events.md).

## C-05 Recitation recorder (P1)

Purpose: record up to 60 seconds of recitation for a teacher to mark (D-08).

Screen:
- The portion ("Al-Ikhlas, 112:1 to 4") with the ayat from the Tanzil file in Amiri Quran, and the teacher's instructions.
- A large round "Record" button, the time ("0:00 of 1:00") and a ring that fills over 60 s. Recording stops at 60 s.
- After recording: "Play", "Record again" and "Hand in".
- Under the button: "Only your teachers can hear this. It is deleted after 60 days."
- First use: before the browser asks, a sheet says "Sabaq needs your microphone to record your recitation. Only your teachers can hear it." with "Allow microphone".

States:
- Microphone refused: "Sabaq cannot use the microphone. Allow it in your browser settings, or ask your teacher to listen in class."
- Upload failed: "Upload did not work. Try again." The recording stays in memory until the upload works.
- Leaving before hand-in: "Leave without handing in? Your recording will be lost." with "Leave" and "Stay".

Stories:
- Given a recording reaches 60 s, when the limit hits, then recording stops and Play shows.
- Given Amina hands in, when the upload finishes, then the recording appears in the class's teachers' Recordings list ([B-12](02-teacher-app.md#b-12-recitation-marking-p1)) and the result says "Your teacher will listen and mark it."
- Given an iPhone in Safari, when Amina records and hands in, then a teacher can play the recording in the teacher app on a laptop.

Rules:
- Record with `MediaRecorder` using the first supported type of `audio/webm;codecs=opus` and `audio/mp4` (Safari), and send the type with the upload. Test an iPhone recording in the teacher's browser on day 2.
- After hand-in the student cannot play the recording back (D-08). Nothing is stored on the device.

Logic and data: upload a recording in [08-api-and-events.md](08-api-and-events.md); storage and deletion (A-18) in [07-data-model.md](07-data-model.md).

## C-06 My curriculum (P0)

Purpose: the student's own map of subjects, topics and subtopics, with stars, words, focus points and upcoming work.

Screen:
1. Subjects, `/student/curriculum`: a summary line ("24 stars. Got it: 8 subtopics."), the first Next up card in small, then a card per subject with name, Arabic name, stars (0 to 3), band word, and chips such as "1 focus point" and "2 pieces of work coming up". A Recite subject adds "Your teacher listens to move you on." (D-28).
2. Subject: "Next up in Tajweed" (the subject's top card, if any), then its topics with stars, band word and chips. A topic with nothing open shows "Not open yet" in grey.
3. Topic: its subtopics, each with stars (a sprout for Getting going), band word and chips: "Focus point", "Review" (with a dim star), "Homework due Thu" or "Not open yet". An exempt subtopic (A-16) is hidden (04).
4. Subtopic detail: name and Arabic name, stars and band word, and for bands C and D "Mastery 64 of 100" (D-59). Below: the teacher's focus point note if one is open; "Your results" (the last five: date, work title and score, or the rating word for recitation, for example "Very good"); "Coming up" (due work); "Learn" (approved lessons with this tag); and the buttons "Practise" (A-10) and "Read the lesson".

States: nothing open: "Your teacher has not opened anything yet."

Stories:
- Given Idgham is Secure, when Amina opens Noon sakinah and tanween, then Idgham shows two stars and "Got it".
- Given a Mastered subtopic gone stale, when Amina opens it, then the third star is dim with the chip "Review", and "Practise" runs the review.
- Given a band B student, when any curriculum screen opens, then no mastery number appears; given a band C student, subtopic detail shows "Mastery 64 of 100".
- Given a classmate's subtopic address, when Amina opens it, then the API returns 403 and the screen says "You can only see your own curriculum."

Rules:
- The curriculum shows what is open for the student (class scheme and exceptions, B-05) and greys the rest. A teacher-led subtopic stays hidden until work is set on it (D-68). Only approved content shows (D-35).
- Only the student, the class's teachers and the head can read it (D-34).

Logic and data: read my curriculum and read a subtopic in [08-api-and-events.md](08-api-and-events.md); progress fields in [07-data-model.md](07-data-model.md); stars in [05-gamification.md](05-gamification.md).

## C-07 My work and schedule (P0, P1, P2)

Purpose: every piece of set work in one list, and from P1 the week's classes and dates.

Screen: Work tab with "To do", "Done" and, from P1, "Agenda".
- To do (P0): groups "Late", "This week" and "Later". Each item shows title, kind ("Homework", "Exam", "Paper exam"), subject, due ("Due Thu 3 Dec, 17:00"), state ("Not started", "In progress") and "Start" or "Carry on". A paper exam shows its date and "On paper in class" with no button (B-19).
- Done (P0): items reading "Handed in" while they wait, or "Returned: 7 of 8", which opens the result.
- Agenda (P1): the current week, Monday to Sunday, scrolled to today, listing class sessions ("Class, 17:00 to 18:30"), due work, exams and the term's special dates, with "Last week" and "Next week". A break week reads "Break week. No classes."
- Plan my week (P2): "Plan it" on a To do item picks a day before the due date. The item then shows under that day in the Agenda as "Planned", and at 16:00 that day a notification says "You planned to do Idgham homework today." Plans are private: staff never see them.

States: To do empty: "All your work is done." Done empty: "Work you hand in shows here."

Stories:
- Given work that opens tomorrow, when Amina opens To do today, then it is not listed.
- Given a submission a teacher saved for later, when Amina opens Done, then it reads "Handed in" (D-54).
- Given an exam on Saturday, when Amina opens the Agenda, then it shows under Saturday.
- Given Amina plans the homework for Wednesday, when Wednesday 16:00 comes, then Amina gets the reminder and no teacher sees the plan.

Rules: student states are not started, in progress, handed in and returned; a marked submission shows as handed in (D-54).

Logic and data: read my work, read my agenda and save a plan in [08-api-and-events.md](08-api-and-events.md).

## C-08 Progress (P1)

Purpose: show the student how far they have come, by subject and topic, over time.

Screen: Me, then Progress. A summary ("Stars this term: 14. Subtopics you got this term: 5."), then subjects with stars and band word. Tapping a subject shows a Recharts line of that subject's mastery, one point per week for the last 8 weeks, then its topics with stars, then "Personal bests" ("Idgham: 90%, your best yet").

For bands A and B the y axis shows band words, with no numbers, at the cut-offs of [04-learning-model.md](04-learning-model.md). For bands C and D it shows 0 to 100 (D-59).

States: fewer than two weekly points: "Your line starts after two weeks of work."

Stories:
- Given a week with no results, when the line draws, then that week keeps the last value.
- Given a band B student, when the chart opens, then the axis shows words only.

Rules: only the student's own data. A single series, so no legend box; the subject's name is the chart title.

Logic and data: read my progress (weekly points and personal bests) in [08-api-and-events.md](08-api-and-events.md); personal bests in [05-gamification.md](05-gamification.md).

## C-09 XP, levels and stars engine (P0)

Purpose: the worker turns returned work and other effort into XP, levels and stars. The student app shows the results and computes nothing itself.

What the student sees:
- On the result screen, an XP line per award, labelled "Handed in", "On time", "Score", "Exam", "Practice", "Review passed", "Came to class", "Recitation", "Moved up", "Personal best", "Focus point done", "Today's three", "Class goal" or "Helper award".
- The level ring on Home and Me.
- Stars on cards, in the curriculum and on the result screen.
- Cap messages. Daily: "You have earned today's XP. Your work still counts for your stars." Weekly board cap: "Your board XP is full this week. Extra XP still counts for your level."

Stories:
- Given homework scored 80% and handed in on time, when it is returned, then the result shows "Handed in +20", "On time +5" and "Score +8".
- Given the daily cap is reached, when another result arrives that day, then the result shows the daily cap message and no XP line.
- Given a re-mark lowers a score, when the worker runs, then no XP is taken away.

Rules: amounts, caps, levels and stars are in [05-gamification.md](05-gamification.md). A star never goes down (D-30).

Logic and data: `xpEntries` and `studentStats` in [07-data-model.md](07-data-model.md); `XpAwarded` and `ProgressChanged` in [08-api-and-events.md](08-api-and-events.md).

## C-10 Race to Good (P0)

Purpose: the weekly class board. It ranks capped effort XP, so regular work beats a lucky score (D-07).

Screen: Boards, "This week".
- Header: "Race to Good", the week ("Mon 30 Nov to Sun 6 Dec") and the teacher's board line (default "We learn to please Allah, not to beat each other.").
- Podium: three geometric tiles (2nd, 1st, 3rd from left to right), each with the avatar tile, display name and weekly XP.
- Ranks 4 to 10: rank ("4th"), avatar tile, display name, level and weekly XP. A class with fewer than 12 students on the board shows all but its last two places, so those two never reach other students (05, GF-05). The student's own row in the top rows is marked "You".
- Outside the top rows: a gap marked "Your place", then the two rows above the student and the student's own row with "15 XP to the next place". Nothing below the student's row is ever sent to the phone (D-06).
- Equal XP shares a rank, "Joint 2nd", and tied students stand side by side on the podium.
- The student's own row is tinted.

Other modes and states:
- Tiers (B-17): "Leading" and "Rising" with names and no rank numbers. A student in Starting sees only their own "Starting" chip (05, GF-07).
- Goal only: no names or ranks; the class goal mosaic (C-12), "Your XP this week: 85" and the level.
- Hidden or tagged away by a teacher: the board without the student's row and a card "Your XP this week: 85", with no message about hiding (D-64).
- Left the boards: "You are not on the boards. You still earn XP and stars." with "Join the boards again" (C-18).
- Paused: "Boards are paused this week. Your XP still counts for your level."
- Empty: "Nobody has earned XP yet this week. Finish a Next up card to start." A student with no XP this week sees "Your first XP puts you on the board this week."

Animations: podium rise, rank glide and count-up ([05-gamification.md](05-gamification.md)). Under Calm the rows jump, and the tint and the "up 2" chip stay.

Stories:
- Given Amina is 14th, when Amina opens the board, then it shows ranks 1 to 10, the "Your place" divider, ranks 12 and 13, and Amina's own row 14 with "15 XP to the next place", and nothing after that row.
- Given two students on 120 XP in second place, when the board shows, then both read "Joint 2nd" and stand side by side on the podium.
- Given the class is in goal only mode, when Amina opens Boards, then no names or ranks show.
- Given new XP moves Amina from 6th to 4th, when the board updates, then Amina's row glides up and shows "up 2" for 3 s.

Rules: a board shows display name, avatar tile, level and weekly XP only, never mastery, stars, marks or flags (D-07). No prizes (D-32). The week runs Monday to Sunday, Europe/London (D-83).

Logic and data: read the class board in [08-api-and-events.md](08-api-and-events.md); `boardWeeks` and `boardSettings` in [07-data-model.md](07-data-model.md); ranking, ties and caps in [05-gamification.md](05-gamification.md).

## C-11 Term board, Most improved and the School race (P1)

Purpose: boards that reward a whole term, progress and the school together.

Screen: tabs at the top of Boards: "This week", "Term", "Most improved" and "School". Term and Most improved show in full mode only; School shows in full mode when the school's switch is on (D-06, D-31).
- Term: the sum of the best eight weekly totals in the term, with the same top 10 and "Your place" rules as C-10.
- Most improved: ranked by mastery points gained this week and shown as "+12 points", never as mastery or a band, with the same view rules as C-10 (05).
- School: only the student's own audience group (boys, girls or mixed). Classes are ranked by average weekly XP per active student, showing the top three classes and the student's own class with the two above it, then the group's top 10 students with their class (05, GF-08).

Stories:
- Given kind mode, when Amina opens Boards, then only "This week" shows.
- Given full mode and the school switch off, when Amina opens Boards, then "School" is not shown.
- Given a girls' class, when a student opens School, then only girls' classes are listed.

Logic and data: metrics and windows in [05-gamification.md](05-gamification.md); read a board in [08-api-and-events.md](08-api-and-events.md).

## C-12 Class goal mosaic (P1)

Purpose: a shared weekly target that the whole class fills together.

Screen: 36 geometric tiles in a 6 by 6 pattern, lit from the centre outwards, one tile per 1/36 of the target. The caption says "Class goal: 1,400 XP. 860 so far." and the student's line "You gave 85 XP." When the goal is reached, the mosaic pulses once and a banner says "Class goal reached. Everyone who gave 50 XP or more this week gets 20 XP when the week closes." Under Calm the tiles fade in and nothing pulses.

The mosaic appears small on Home, in full on Boards (goal only mode, and above the podium otherwise) and on the class screen.

Stories:
- Given the class's XP passes the next 1/36 of the target, when the board updates, then one more tile lights.
- Given a hidden student earns XP, when the mosaic updates, then that XP lights tiles too.
- Given the goal is reached, when Amina next opens Home, then the banner shows once.

Logic and data: the target (default 100 XP per student) and the reward in [05-gamification.md](05-gamification.md); `classGoals` in [07-data-model.md](07-data-model.md).

## C-13 Achievements (P1)

Purpose: badges students earn by rules, shown in a gallery.

Screen: Me, then Achievements. A grid of 14 tiles: 10 ladders and four single badges. Each tile shows a geometric badge shape, the name, and the tier earned ("Bronze", "Silver", "Gold") or an outline with progress ("4 of 6 weeks"). Tapping a tile opens a bottom sheet with what it is for, its tiers and the student's progress. A new achievement shows the banner "You earned the bronze Homework Hero badge." with the badge scaling in and sparkles; under Calm it fades in.

States: nothing earned yet: "Finish your first Next up card to earn Bismillah."

Stories:
- Given Amina hands in a fifth homework, when it is returned, then Homework Hero bronze lights in the gallery and the notification "You earned the bronze Homework Hero badge." arrives.
- Given Calm, when an achievement arrives, then the banner fades in with no sparkles.

Rules: the 34 definitions live in a config file, with names and rules in [05-gamification.md](05-gamification.md). Achievements show to the student and staff only, never on a board (D-86). Badges are geometric shapes, never people or animals (D-33).

Logic and data: `achievementAwards` in [07-data-model.md](07-data-model.md); `AchievementAwarded` in [08-api-and-events.md](08-api-and-events.md).

## C-14 Streaks (P1)

Purpose: reward coming back week after week, with no punishment for a missed week.

Screen: on Home and Me, a chain of eight tiles, one per week, lit for active weeks. A grace pass is a paused link (an outline tile with a pause mark). Beside it: "Streak: 4 weeks", "Best: 6 weeks" and "Grace passes left: 2".

Stories:
- Given a missed week with a grace pass left, when the week closes, then the chain shows a paused link and the streak goes on.
- Given a school break week, when it passes, then the chain skips it.
- Given no grace pass is left, when a week is missed, then the streak changes as [05-gamification.md](05-gamification.md) sets out, the best streak stays, and no message is sent.

Rules: the app never says a streak was lost or is about to be lost (01, nudge techniques). Active weeks and grace passes are defined in [05-gamification.md](05-gamification.md).

Logic and data: the streak fields in `studentStats` in [07-data-model.md](07-data-model.md).

## C-15 Class screen (P1)

Purpose: the class's boards on a projector, to celebrate effort together.

Screen: staff open it with "Start class screen" in Board settings ([B-17](02-teacher-app.md#b-17-board-settings-p1)), at `/teacher/classes/:classId/screen` on a laptop. It runs full screen (Fullscreen API) with text of at least 28 px and rotates every 12 s through four panels:
1. The podium of Race to Good (top three).
2. The class goal mosaic.
3. Most improved (full mode only).
4. The class goal chain: one tile per week of the term, lit when the class reached its goal (D-65).

Controls (05): the H key hides and shows names (avatar tiles stay), Space pauses the rotation, F toggles full screen and Esc leaves. A bar with "Hide names", "Pause" and "Exit class screen" appears when the mouse moves.

Stories:
- Given the screen is running, when 12 s pass, then the next panel shows.
- Given the teacher presses H, when any panel shows, then no names appear until H is pressed again.
- Given a student's homework is returned during the lesson, when 15 s pass, then the podium and the mosaic show the new totals.

Rules: the screen follows the class's board mode. Goal only shows panels 2 and 4, kind adds the podium and full adds Most improved; with tiers on it shows tiers. Hidden students never appear. It never plays sound. It updates live (C-16) and polls every 15 s.

Logic and data: read the class screen in [08-api-and-events.md](08-api-and-events.md); animations in [05-gamification.md](05-gamification.md).

## C-16 Live board updates (P1)

Purpose: boards move as classmates finish work, without a refresh.

Behaviour: the Boards screen and the class screen join the class's group on the live hub (A-14). On a board change they fetch the board again and run the rank glide. After a reconnect they fetch again. While the hub is down they poll every 30 s (the class screen every 15 s) and show no error.

Stories:
- Given Amina has Boards open, when a classmate's homework is returned, then the board updates within 2 s.
- Given the hub drops, when 30 s pass, then the board updates by polling.

Logic and data: hub groups, `BoardChanged` and the message shape in [08-api-and-events.md](08-api-and-events.md); the hub in [06-architecture.md](06-architecture.md).

## C-17 Notifications inbox (P1)

Purpose: tell a student what changed for them, in the app.

Screen: the bell shows a dot for unread notifications and opens `/student/notifications`, newest first. Each row has an icon, the text and the time ("2 hours ago" or "Thu 17:05"). Tapping a row opens the target and marks it read; "Mark all as read" sits at the top.

| Kind | Example | Opens |
|---|---|---|
| New work | "New work: Idgham homework. Due Thursday." | The work |
| Work returned | "Your Idgham homework was returned. 7 of 8." | The result |
| Recitation marked | "Ustadh Kamal listened to your recitation: Very good." | The subtopic |
| Teacher focus point | "Your teacher picked Idgham for you." | Home |
| Achievement | "You earned the bronze Homework Hero badge." | Achievements |
| Level | "You reached level 5." | Me |
| Class goal | "Your class reached this week's goal." | Boards |
| Helper award | "Your teacher gave you a Helper award. +15 XP." | Me |
| Plan reminder (P2) | "You planned to do Idgham homework today." | The work |

States: empty: "Nothing here yet."

Stories:
- Given Amina has the app open, when Amina's homework is returned, then the dot appears within 2 s (A-14).
- Given Amina taps "Your Idgham homework was returned. 7 of 8.", when the result opens, then the notification is marked read.

Rules: students never get rank changes, "someone overtook you", streak warnings or countdowns (01, nudge techniques). Web Push arrives with A-19 and stays off until a teacher turns it on.

Logic and data: `notifications` in [07-data-model.md](07-data-model.md); `NotificationRaised` in [08-api-and-events.md](08-api-and-events.md).

## C-18 Settings (P2)

Purpose: the student's own choices for motion, sound, boards and avatar tile.

Screen: Me, then Settings.
- "Motion": Auto, Calm, Full (default Auto). When the device asks for less motion, it says "Your device asks for less motion. Full overrides it." (05).
- "Sound effects": off by default, stored on this device (D-66).
- "Show me on the boards": on by default; turning it off leaves the boards (D-06).
- "Your tile": pick one of 24 geometric tiles (D-67).
- "About": version, the Tanzil credit and, when the school runs demo content, "Demo content, not yet reviewed by a scholar" (D-35).
- "Sign out".

Stories:
- Given Calm, when any board or result opens, then nothing rises, glides, bursts or pulses.
- Given sound on, when a star lights on Amina's result screen, then a soft click plays, and Amina's other devices stay silent.
- Given Amina turns off "Show me on the boards", when boards next load, then Amina is on no board, still earns XP and stars, and still counts for the class goal.

Rules: motion and "Show me on the boards" are stored per student in `studentStats` and follow the student to any device; sound is per device (D-66).

Logic and data: save my settings in [08-api-and-events.md](08-api-and-events.md).

## C-19 Young learner mode (P3)

Purpose: make the app usable by a 5 to 7-year-old.

Screen and behaviour:
- On by default for band A; a teacher can switch it per student in the student's edit dialog ([B-02](02-teacher-app.md#b-02-classes-and-students-p0)).
- 56 px targets, 18 px base text, an icon beside every label, and why lines cut to their first sentence.
- Picture password, chosen by the teacher as the student's sign-in method: the sign-in screen shows a 3 by 3 grid of nine pictures (star, crescent moon, lantern, book, pen, dome, leaf, flower and cloud) in place of the PIN boxes. The child taps three in order. The pictures are stored as digits (A-02), and the device remembers the username.

Stories:
- Given a band A student, when Home opens, then the cards are larger and each why line is one sentence.
- Given a picture password, when the child taps the three pictures in the right order, then Home opens; five wrong tries lock the account as a PIN would.
- Given a teacher turns the mode off for one band A student, when that student next opens Home, then the standard layout shows and the sign-in method stays as the teacher set it.

Rules: pictures show no people or animals (D-33). Board mode stays a class setting (B-17).

Logic and data: picture password storage and lockout in [06-architecture.md](06-architecture.md) and [08-api-and-events.md](08-api-and-events.md).
