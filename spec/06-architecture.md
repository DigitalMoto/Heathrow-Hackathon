# Architecture

This file says how Sabaq is built: the processes, the stores, the conventions every agent must follow, and how to run it. It is the source for `CLAUDE.md` and the project skill (A-20). The tables and fields are in [07-data-model.md](07-data-model.md). The routes, events and live messages are in [08-api-and-events.md](08-api-and-events.md). The model rules are in [04-learning-model.md](04-learning-model.md) and the XP and board rules in [05-gamification.md](05-gamification.md).

One Next.js app serves the UI and the API (D-11, D-20). Supabase is the database and the auth service: Postgres for the rows, Storage for recordings, and Supabase Auth for sign-in (D-21, D-23). The worker, the scheduler and the seed are Node scripts in the same repo. The Pub/Sub emulator and Mailpit stay. Nothing here deploys anywhere. It runs on one laptop.

## Overview

```mermaid
flowchart LR
  subgraph Browsers["Browsers: one Next.js app"]
    S["Student PWA on a phone<br/>/student"]
    T["Teacher app on a laptop<br/>/teacher"]
  end
  subgraph App["Next.js and the Node scripts"]
    API["Next.js<br/>pages, Route Handlers,<br/>SSE /api/v1/live"]
    W["worker<br/>one consumer loop per event"]
    SCH["scheduler<br/>nightly tick, weekly close"]
    SEED["seed<br/>demo madrasah"]
  end
  subgraph Stores["Stores and services"]
    M[("Supabase<br/>Postgres, Auth, Storage")]
    P[["Pub/Sub emulator<br/>event topics"]]
    MP["Mailpit"]
  end
  S -->|"REST, SSE"| API
  T -->|"REST, SSE"| API
  API -->|"sign in, create users, read and write"| M
  API -->|"publish after the write"| P
  P -->|"pull, ack after success"| W
  W --> M
  W -->|"publish the next event"| P
  W -->|"POST /internal/live"| API
  W -->|"SMTP"| MP
  API -->|"SMTP"| MP
  SCH --> M
  SCH -->|"publish"| P
  SEED -->|"create demo users and rows"| M
```

- The browser talks only to Next.js. It never reaches Supabase or Pub/Sub. It does not hold the publishable key or the secret key.
- The Route Handlers validate, write, auto-mark and publish. The worker turns a marked piece of work into evidence, progress, XP, achievements and board totals, one event at a time.
- The worker is a separate process, so it posts nudges to `POST /internal/live`. The Next.js process fans them out on the Server-Sent Events stream (A-14).
- The scheduler runs the nightly tick and the weekly board close. The seed fills the database for the demo.
- Staff and students use the same Next.js app and the same API. Each audience gets its own route tree and its own login (D-11).

## Docker Compose and Supabase

Host ports for Pub/Sub and Mailpit stay offset from the owner's other stack so both can run on one laptop. `compose.yml` holds those two services. Supabase runs through the CLI (`supabase start`), which starts Postgres, Auth, Storage and Studio in its own Compose project. `make up` starts both and waits until they are healthy. The Next.js container carries the profile `app` (`make demo`). The seed is `npm run seed`, not a long-running service.

| Service | Image or command | Host port | Purpose |
|---|---|---|---|
| Supabase | `supabase start` | 54321 API, 54322 Postgres, 54323 Studio | Postgres, Auth, Storage bucket `recordings`, Studio. Realtime is unused. Auth SMTP points at Mailpit. |
| `pubsub` | Google Cloud CLI emulators image, tag pinned after the first pull | 8532 | `gcloud beta emulators pubsub start --host-port=0.0.0.0:8432` with a data directory on a volume. |
| `mailpit` | `axllent/mailpit:v1.34` | 8125 (UI), 1125 (SMTP) | Catches staff invites and PIN reset notices. |
| `web` | the Next.js image, profile `app` | 3000 | `make demo` only. Serves the production build over HTTPS. |

Rules:

- The server reads `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY` and `SUPABASE_SECRET_KEY`. Compose and `supabase start` point those at the local API. Neither key appears in a `NEXT_PUBLIC_` variable. The publishable key is used for password sign-in. The secret key is used to create and update users and to read and write tables.
- The Node Pub/Sub client uses `PUBSUB_EMULATOR_HOST`.
- Every process reads its settings from `.env`. A value set in the environment wins over the file.
- No Elasticsearch, MongoDB, Redis, Novu or Seq. Search is a Postgres `tsvector` (D-21).
- `make doctor` checks Docker's memory limit. The Supabase local stack is the heavy part.

### Processes

The pages and the API are `next dev` or `next start`. The other three entry points are `tsx` scripts. They share `lib/`. A missing script fails `make check`.

| Process | Starts | Notes |
|---|---|---|
| `next dev` / `next start` | App Router pages, Route Handlers, `GET /api/v1/live`, `POST /internal/live` | With `TRANSPORT=memory` it also runs the consumers in process. |
| `worker` | One pull loop for every `registerEvent` call | A throw means redelivery after 60 seconds. After five failed attempts the receiver logs the message and acknowledges it. |
| `scheduler` | A loop that wakes every minute and runs due jobs per school time zone | `--once` runs one pass. `--now <ISO time>` replaces the clock for a rehearsal. |
| `seed` | Loads the Quran text if `quran_ayahs` is empty, then the chosen profile, then exits | `--profile minimal` or `demo`. `--reset` truncates the app tables and deletes the demo users first. |

The demo image is a Node 22 image. It listens on 3000.

## Repository layout

The team folder becomes the repository. The existing folders stay where they are.

```
sabaq/
  CLAUDE.md  README.md  Makefile  compose.yml  .env.example  .nvmrc
  .claude/settings.json
  .claude/skills/sabaq-skill/SKILL.md  references/
  spec/  tickets/  research/  product-overview/
  certs/                mkcert output, gitignored
  scripts/              worker.ts, scheduler.ts, seed.ts, doctor.sh, prefetch.sh, lan-https.sh, fetch-quran.sh
  seed/
    content/            questions, lessons, assessments as JSON
    quran/              Tanzil files, downloaded by make fetch-quran, gitignored
  supabase/migrations/
  app/
    api/v1/{area}/{action}/route.ts
    login/  accept-invite/
    student/            the /student area
    teacher/            the /teacher area
  components/shared/    ui, auth, live, motion, arabic
  lib/
    api/types.ts        request and response types, shared with the UI
    db/                 client, repos, snake_case mapping
    events/             {EventName}.ts: the event and its consumers
    learning/           LearningEngine, NextUp, FocusRules (pure), ProgressRebuild, EvidenceBuilder
    gamification/       XpRules, Levels, Streaks, BoardView, XpLedger
    auth/               AuthProvider, PinPasswords, Caller, ClassScope
    notifications/      NotificationComposer
    config/             model.config.json, gamification.config.json, achievements.json
  tests/                learningEngine.test.ts, architecture.test.ts
```

Each lane owns its folders. Lane A owns `lib/`, `scripts/`, `supabase/` and `compose.yml`. Lane B owns `app/teacher` and the teacher route handlers. Lane C owns `app/student` and the student route handlers. A shared file changes through lane A or after a message to the team.

## Backend conventions

The tenancy, event and DTO rules carry over. The code examples are the shape to copy. They carry no comments: when a block needs explaining, extract a function whose name is the explanation.

### Rows and the repository

Every tenant row has `id`, `schoolId`, `createdAt`, `updatedAt` and `version`. Every repository method takes `SchoolId` first. A repository never returns the Supabase client, and nothing outside `lib/db` imports it. Postgres columns are snake_case. The repository maps them to the camelCase names in [07-data-model.md](07-data-model.md).

```ts
export type SchoolEntity = {
  id: string;
  schoolId: string;
  createdAt: string;
  updatedAt: string;
  version: number;
};

export type SchoolRepo<T extends SchoolEntity> = {
  tryGet(schoolId: SchoolId, id: string): Promise<T | null>;
  list(schoolId: SchoolId, where: Partial<T>, limit: number): Promise<T[]>;
  insert(entity: T): Promise<void>;
  change(schoolId: SchoolId, id: string, modifier: (entity: T) => void): Promise<T | null>;
};
```

- `SchoolId` is a branded string. A swapped `tryGet(classId, schoolId)` fails to compile. A request cannot smuggle a tenant in as a plain string.
- `change` reads the row, applies the modifier, then updates `where id and school_id and version` match, and retries on a clash. The modifier is the write allowlist.
- A query that is not a simple filter lives in that entity's repository and starts with `school_id`.
- Global reference data (the Quran text) sits behind `ReferenceRepo<T>`, which has no `SchoolId` and no write methods except the seed.
- Time comes from `Clock`. Nothing calls `Date.now` except `Clock`, so the seed and the tests can set the date.
- One function builds each value. Dependencies are arguments.

### Route Handlers and DTOs

One file per route: `app/api/v1/{area}/{action}/route.ts`. The file exports `name`, a unique `VerbNoun` (`CreateAssignment`, `ReturnSubmission`), and `roles`. The UI and the handler import the same types from `lib/api/types.ts`. A request or response is a DTO, never a table row, so a create body has no `id` and no `schoolId`.

```ts
export const name = "CreateAssignment";
export const roles = ["Teacher", "SchoolAdmin"] as const;

export async function POST(request: Request) {
  const caller = await requireCaller(request, roles);
  if (caller instanceof Response) return caller;
  const parsed = createAssignmentRequest.safeParse(await request.json());
  if (!parsed.success) return fieldErrors(parsed.error);
  const schoolClass = await classScope.tryGetTaughtClass(caller, parsed.data.classId);
  if (schoolClass == null) return notFound();
  const assessment = await assessments.tryGet(caller.schoolId, parsed.data.assessmentId);
  if (assessment == null) return fieldErrors({ assessmentId: ["Choose an assessment from your school."] });
  const assignment = assignmentFrom(parsed.data, caller, schoolClass, assessment);
  await assignments.insert(assignment);
  await tellTheClassWorkWasSet(assignment, schoolClass);
  return json(assignmentView(assignment), 201);
}
```

- `Caller` is built once from the claims: user id, `SchoolId`, the single role and the display name. Nothing else reads claims.
- Publishing is a `tell...` function with try and catch, after the write. A Pub/Sub outage never fails a saved write.
- Every route file exports `roles`, or `roles = "anonymous"` for the short list in the architecture test. A role decides whether a caller may act. The one place that reads the role to narrow data is the scope step.

### JSON, enums and ids

- DTOs are TypeScript types. JSON is `JSON.parse` and `JSON.stringify`. Enums are string unions on the wire and `text` columns in Postgres.
- A `switch` on a domain union has no arm that swallows an unknown member. The default assigns the value to `never`, so a new member breaks the build.
- Ids are lowercase hyphenated UUID strings. `id` is that string in Postgres and in DTOs. A staff or student `id` is that person's Supabase Auth user id.
- Instants are UTC ISO strings. A calendar date with no time (a term start, a week start, an attendance date) is a `YYYY-MM-DD` string in the school's time zone.

### Events and idempotent consumers

An event and its consumers live in one file under `lib/events/`. One `registerEvent` call registers the sender, the receiver and the handler, and the worker starts a loop for it.

```ts
export type SubmissionMarked = {
  schoolId: string;
  submissionId: string;
  markVersion: number;
  studentId: string;
  classId: string;
  kind: AssessmentKind;
  wasAutoReturned: boolean;
  at: string;
};

export async function updateProgress(event: SubmissionMarked) {
  const schoolId = SchoolId.from(event.schoolId);
  const submission = await submissions.tryGet(schoolId, event.submissionId);
  if (submission == null || submission.markVersion > event.markVersion) return;
  await evidence.voidOlderVersions(schoolId, submission.id, event.markVersion);
  await evidence.appendIfAbsent(evidenceFrom(submission));
  const changes = await rebuild.replayAffected(schoolId, submission.studentId, submission.subtopicIds);
  await tellProgressChanged(event, changes);
}

registerEvent("SubmissionMarked", "ProgressUpdater", updateProgress);
```

- A second consumer of the same event is a second `registerEvent` call. Its subscription is named `{Event}.{Consumer}-{env}`, so each consumer gets every message and fails on its own.
- Topics are `{EventName}-{env}`, for example `SubmissionMarked-local`. The constructors create the topic and the subscription and tolerate `AlreadyExists`.
- Delivery is at least once. A consumer is idempotent when its write has a unique constraint (`appendIfAbsent` catches the unique violation), or when it recomputes derived state from source rows instead of incrementing it. Progress is a replay of all evidence, so a redelivery changes nothing.
- A consumer skips a message whose row is gone or whose version is older than the stored one. It logs and returns. It never throws for missing data.
- `TRANSPORT=memory` swaps Pub/Sub for an in-process queue behind the same sender.

### Validation errors

- One Zod schema per request type, in the route file. The schema omits server-controlled fields. The handler ignores `schoolId`, `createdAt` and the like even if a client sends them, and no request type has a `schoolId` field (an architecture test checks).
- A failed validation or a refused rule is a 400 with `statusCode`, `message` and `errors`. The message is written for the user, in UK English, and says what to do next. Status codes are listed in [08-api-and-events.md](08-api-and-events.md#validation-errors-and-status-codes).

### Style rules the build enforces

The architecture tests fail the build on a tenant leak. `CLAUDE.md` holds the rest: no comments, plain loops, names that read as English, a function's signature on one line, no forwarding wrappers, and no second way to build the same value.

## Auth

Supabase Auth issues every session (D-23, A-02). It starts with `supabase start`. There is no second identity server. The seed creates every demo person through the same `AuthProvider` the API uses. The browser never talks to Supabase. The Route Handler calls it.

A user holds exactly one role (AD-02). The roles are not additive, so a role can never change how an action behaves. The role, `schoolId` and `fullName` live in `app_metadata`, which the user cannot edit. `user_metadata` is not used for either.

`supabase/config.toml` sets `jwt_expiry` to 43200 (12 hours) and points Auth SMTP at Mailpit.

### Staff login

`POST /api/v1/auth/staff-login` takes an email and a password and calls `signInWithPassword` with the publishable key. The head invites staff (B-03). The API calls `auth.admin.inviteUserByEmail` with `app_metadata` `{role, schoolId, fullName}` and stores a `staff` row with status `invited` and the same `id` as the Auth user. Mailpit catches the invite. `POST /api/v1/auth/accept-invite` takes `{inviteToken, password}`, verifies the Supabase invite and sets the password. Staff lockout is Supabase's own rate limit. The hackathon builds none of its own.

### Student login with a PIN

A student has no email (D-24). Supabase Auth still needs one, so the API uses a synthetic address that is never sent: `{schoolCode}.{username}@students.sabaq.local`. The flow in `POST /api/v1/auth/student-login`:

1. Find the school by `schoolCode`, then the student by `{schoolId, username}`. An unknown school or username returns the same 401 as a wrong PIN, after the same amount of work.
2. If `pinLock.isLocked` is true, return 423 with "Too many tries. Ask your teacher to reset your PIN."
3. Derive the Auth password: `Base64Url(HMAC-SHA256(PIN_SECRET, userId + ":" + pin))`. Supabase's password rules never see a 4-digit PIN, and a leaked `auth.users` row alone reveals no PIN.
4. Call `signInWithPassword` with the synthetic email and the derived password.
5. On failure, increment `pinLock.failedTries` with one update. The fifth failure sets `isLocked` and returns 423. Other failures return 401 with "Check your school code, username and PIN." On success, reset `failedTries` to 0.
6. Return `{token, expiresAt, user}`. The token is the Supabase access token.

Creating a student: the API creates the Auth user with the synthetic email, `email_confirm: true`, and `app_metadata` `{role: Student, schoolId, fullName}`, then sets the derived password and inserts the `students` row with the same `id`. A PIN reset derives a new password, updates the Auth user, clears the lock and writes an audit entry. The new PIN is shown once on the teacher's screen and is never stored. The lockout lives on the `students` row and has no timer: only a teacher or the head resets it (D-24).

A picture password for ages 5 to 7 (C-19) is four pictures from a fixed set of ten, each standing for a digit. The browser sends the digits as the PIN, so the server needs no change.

### JWT claims

The Route Handler checks the access token with `auth.getUser`. It reads claims only from there.

| Claim | Source | Use |
|---|---|---|
| `sub` | Supabase Auth user id | The `id` of the staff or student row. |
| `exp` | `jwt_expiry` of 12 hours | No refresh flow in the hackathon. The client stores the access token only. |
| `app_metadata.role` | Set by the API when the user is created | One of `SchoolAdmin`, `Teacher`, `Student`. |
| `app_metadata.schoolId` | Set by the API | The tenant. The only source of `SchoolId` anywhere in the API. |
| `app_metadata.fullName` | Set by the API | Display only. |

The live stream is a normal Route Handler, so the access token travels in the `Authorization` header. Query-string tokens are not accepted on `/api/v1/live`.

```ts
export type AuthProvider = {
  loginStaff(email: string, password: string): Promise<AuthResult>;
  loginStudent(schoolId: SchoolId, username: string, pin: string): Promise<AuthResult>;
  createStaffLogin(schoolId: SchoolId, email: string, displayName: string, role: Role): Promise<string>;
  createStudentLogin(schoolId: SchoolId, username: string, pin: string): Promise<string>;
  setStaffPassword(staffId: string, password: string): Promise<void>;
  setStudentPin(studentId: string, username: string, pin: string): Promise<void>;
};
```

The midday checkpoint on day 1 passes when three things hold. A student can log in with school code, username and PIN and receive a token whose `app_metadata` has `schoolId` and `Student`. A staff login works. Five wrong PINs lock the account. There is no second issuer.

## Tenant and class scope

Tenancy is `schoolId` and nothing else (D-22). A user id never filters tenant data. Three layers hold it.

1. Every repository method takes `SchoolId` first, and the route takes that value from the token through `Caller`. A request DTO has no `schoolId`.
2. One scope step narrows what a caller can reach inside the school. It is the only code that reads the role to narrow data.
3. Architecture tests fail the build when either rule is broken.

| Caller | Classes reached | Students reached |
|---|---|---|
| Head | Every class in the school | Every student in the school |
| Teacher | Classes whose `teacherIds` contains the caller | Students on those classes |
| Student | Classes whose `studentIds` contains the caller | Self only. A student route's request has no `studentId`, so a client cannot ask for another child. |

```ts
export type ClassScope = {
  classIdsOf(caller: Caller): Promise<readonly string[]>;
  tryGetVisibleClass(caller: Caller, classId: string): Promise<SchoolClass | null>;
  tryGetTaughtClass(caller: Caller, classId: string): Promise<SchoolClass | null>;
  canSeeStudent(caller: Caller, studentId: string): Promise<boolean>;
};
```

- An id outside the caller's scope returns 404, never 403, so a response does not confirm that a row exists.
- `tryGetTaughtClass` checks `teacherIds` even for the head. Recording playback and marking a recording use it, because recordings are visible only to the class's teachers (D-08). A head who also teaches a class is on that class's `teacherIds`.
- A staff view of one child's curriculum, trace or recording writes an `auditLog` row (D-34).
- The head sees every class (D-34). The teacher's classes heatmap (B-14) and class picker (B-01) use `classIdsOf`.

### Architecture tests

`tests/architecture.test.ts` (A-03). Each test reads the route files and `lib/db` and lists the offenders in its failure message.

1. Every exported function in a `*Repo.ts` file takes `schoolId` as its first parameter. `ReferenceRepo` is exempt.
2. Every route file exports `roles`. `roles = "anonymous"` is allowed only on `StaffLogin`, `StudentLogin`, `AcceptInvite`, `CreateSchool`, `GetHealth`, `StreamRecordingAudio` (token) and `PostInternalLive` (key).
3. Exported `name` values are unique, and no request or response type is a row type from `lib/db`.
4. No request type has a field named `schoolId`, and no request of a Student-only route has `studentId`.
5. Every event type in `lib/events` appears in a `registerEvent` call, and every consumer does too.
6. Nothing outside `lib/db` imports the Supabase client.

The seed also builds a second fictional school with one class. An integration test logs in as the first school's head and asks for the second school's class, student and recording ids. Every answer must be 404.

## Notifications, live updates and recordings

### Notifications

The event pattern without Novu (D-12, A-13). A `tell...` function in the caller builds the notice with `NotificationComposer`, which turns a kind and its facts into a title, a body in UK English and a link, and publishes `NotificationRaised`. The `NotificationDelivery` consumer then:

1. Resolves the audience (user ids, or a class's teachers or students) and drops the actor.
2. Inserts one `notifications` row per user, unique on `{schoolId, userId, dedupeKey}`. A redelivery inserts nothing.
3. For each new row, calls the internal live endpoint so the `user:{id}` group receives `NotificationPushed`.
4. Sends an email through the mailer to Mailpit only when the notice carries an email template and the row was new. Email is for staff invites and PIN reset notices. Students never get email.

Student notices are in-app only and quiet by default. Web Push (A-19) is the last ticket. It stays off for a student unless a teacher sets `isPushAllowed`.

### Live updates

`GET /api/v1/live` is a Server-Sent Events stream (A-14, C-16). The access token is the `Authorization` header. On connect the server reads the claims and the class rosters and joins the connection to `user:{userId}`, `school:{schoolId}` and `school:{schoolId}:class:{classId}` for each of the caller's classes. The client cannot name a group. A message is a nudge: it carries ids, not other students' rows. The client refetches through the API, so the board visibility rules (D-06) live in one place. The notification message is the exception, because its group has one member.

The worker is another process, so it posts `{group, method, payload}` to `POST /internal/live` with the shared key `INTERNAL_API_KEY`. The Next.js process writes the event to the matching connections. A failed call is logged and ignored. The client refetches every active query on reconnect, so a missed nudge costs one refresh. The class screen also polls every 15 seconds. The demo runs one Next.js process, which is enough for the in-process fan-out. Supabase Realtime is left unused: a subscription on the tables would move the boards when the seed writes, and it would let the browser talk to the database.

### Recordings

Recitation audio (A-18, C-05, B-12, D-08) is a file in the Storage bucket `recordings`, plus a `recordings` row with `schoolId`, `classId`, `studentId`, `submissionId`, `questionId`, `mimeType`, `durationSeconds` and `expiresAt` (upload date plus 60 days).

- Upload: the student's browser records with `MediaRecorder` for up to 60 seconds and plays the clip back from the local blob. Only "Use this recording" uploads it (multipart, 3 MB limit, audio MIME allowlist). After that the student cannot hear it again.
- Playback: an `<audio>` element cannot send an `Authorization` header. A teacher of the class calls `POST /api/v1/recordings/get-play-link`, which checks `tryGetTaughtClass`, writes an audit entry and returns a URL with a 5-minute token (HMAC of recording id, school id, user id and expiry, secret `PLAYBACK_SECRET`). `GET /api/v1/recordings/audio?token=` streams the object from Storage with range processing, `Accept-Ranges: bytes` and `Cache-Control: private, no-store`.
- Deletion: the nightly tick deletes every object whose `expiresAt` has passed, clears the recording id on the answer ("Recording deleted") and writes an audit entry.
- Formats differ by browser (Chrome webm, Safari mp4). The recorder asks `MediaRecorder.isTypeSupported` and the API stores the MIME type it was given.

## Frontend

One Next.js app (D-11, D-39). Screens and tabs are in [02-teacher-app.md](02-teacher-app.md) and [03-student-app.md](03-student-app.md). This section is the set-up.

### Routes and guards

The App Router. Student and teacher pages sit in separate trees so a phone does not download the teacher screens as part of the student shell.

| Path | Who | Notes |
|---|---|---|
| `/` | Anyone | Redirects a signed-in user to their area. Otherwise shows "I'm a student" and "I'm staff". |
| `/login`, `/accept-invite` | Staff | Email and password. |
| `/student/login` | Students | School code, username, PIN. |
| `/student/*` | `Student` | Student shell with a bottom tab bar. |
| `/teacher/*` | `Teacher`, `SchoolAdmin` | Teacher shell. School set-up, staff and audit are `SchoolAdmin` only. |
| `/teacher/classes/:classId/screen` | Staff | Full-screen class screen (C-15). |

A wrong role is redirected to its own area. It is a convenience: the API enforces every role and scope. An ESLint `no-restricted-imports` rule forbids `app/student` importing `app/teacher` and the reverse. Both may import `components/shared` and `lib`.

### Data layer

One helper adds `Authorization: Bearer` from `localStorage` (`sabaq.token`) and clears it on a 401. TanStack Query calls it. The query and the mutation use the shared types:

```ts
const { data } = useQuery({
  queryKey: ["next-up", "mine"],
  queryFn: () => api.get("/api/v1/next-up/mine", nextUpMineResponse),
});
const handIn = useMutation({
  mutationFn: (body: HandInSubmissionRequest) => api.post("/api/v1/submissions/hand-in", body),
});
```

TanStack Query defaults: `staleTime` 30 seconds, one retry. A `LiveProvider` in `components/shared/live/` owns the Server-Sent Events connection. It invalidates the matching query key on `BoardChanged` and `NotificationPushed`, and every active query on reconnect. There is no generated client to edit.

### Styling

Tailwind CSS 4 with tokens in `app/theme.css` under `@theme`: colours, radii, `--size-tap: 2.75rem` (44 px targets), the five band colours (`--color-band-not-started` to `--color-band-mastered`) and `--color-struggling`, used in staff screens only. A band is never shown by colour alone: the heatmap cell carries the number, and the band chip carries its word. The UI font is the system stack. Icons come from `lucide-react`. Layout uses logical utilities (`ms-`, `me-`, `text-start`).

### Arabic text (D-36)

Fonts are self-hosted from `@fontsource` packages: Amiri Quran for ayat and Noto Naskh Arabic for other Arabic. No request leaves for a font CDN, so a child's IP address is not exposed. One `<ArabicText variant="ayah" | "term">` component renders `<span lang="ar" dir="rtl">` with the right font, a line height of about 2 for ayat, and no `letter-spacing` or `text-transform`. User-entered or mixed text goes in `<bdi>`. An ayah is never truncated, never sits on a tappable tile and never sits under confetti. Gaps and shuffles are built at render time from the stored text.

### PWA (C-01, A-15)

`@serwist/next` for the production build. The manifest has `name` and `short_name` "Sabaq", `start_url: "/student"`, `scope: "/student/"`, `display: "standalone"`, 192 and 512 icons plus a maskable one, and an `apple-touch-icon` link for iOS. The service worker precaches the shell only. `/api` and `/internal` are never cached, so a shared device never shows the last child's data. The worker is off in `next dev`. The phone demo uses a production build (`make preview` or `make demo`), where install can be tested. If Turbopack cannot emit the worker, that production build uses webpack. Student pages use `viewport-fit=cover` and `dvh` units.

### Motion (D-33, C-18)

Import motion from `motion/react`. One `<MotionConfig reducedMotion>` wraps the app. The setting Auto maps to `"user"`, Calm to `"always"` and Full to `"never"`. A `fireConfetti` helper wraps `canvas-confetti` with `disableForReducedMotion: true` and does nothing under Calm. Sound is off unless the student turns it on.

## Local development

During the build, Pub/Sub, Mailpit and Supabase run in Docker, and Next.js runs on the host with hot reload. For the demo, the app runs in a container as well (D-38). The Makefile is the only entry point the team and the agents need.

| Target | Does |
|---|---|
| `doctor` | Checks Node, Docker, the Supabase CLI, mkcert, free ports and Docker's memory limit. |
| `prefetch` | Pulls images, warms the npm cache, and pulls the Supabase containers. Run it the night before, on good Wi-Fi. |
| `up`, `down` | Start or stop Compose and `supabase start` / `supabase stop`, and wait until they are healthy. |
| `nuke` | `down` plus removing volumes. Also resets the Supabase database, including Auth users. |
| `fetch-quran` | Downloads the Tanzil Uthmani text and metadata into `seed/quran/`. |
| `seed`, `seed-min` | Run the seed with profile `demo` or `minimal`. |
| `reset-demo` | `seed --profile demo --reset`. Recreates the demo users and data. |
| `worker`, `scheduler` | `tsx watch` for that script. |
| `tick`, `close-week` | Run one nightly tick or one weekly close now (`scheduler --once`). |
| `web` | `next dev` on 3000. The API is the same process. |
| `dev` | `up`, then web, worker and scheduler together. |
| `check` | `tsc`, Vitest, lint. Run before every commit. |
| `https` | Creates `certs/` with mkcert for `localhost`, `127.0.0.1` and the laptop's LAN address. |
| `preview` | Production build, served with `next start` over HTTPS for phone tests. |
| `demo` | Production build in the `app` profile container, over HTTPS. |
| `psql` | Opens `psql` against the local Supabase database. |

`.env.example` lists these keys, with no values committed. `make doctor` copies it to `.env` on first run.

```
ENVIRONMENT  TRANSPORT
SUPABASE_URL  SUPABASE_PUBLISHABLE_KEY  SUPABASE_SECRET_KEY
PUBSUB_EMULATOR_HOST  PUBSUB_PROJECT_ID
PIN_SECRET  PLAYBACK_SECRET  INTERNAL_API_KEY  INTERNAL_API_URL
SMTP_HOST  SMTP_PORT  MAIL_FROM  WEB_BASE_URL
ACCESS_TOKEN_HOURS  QURAN_FILE  QURAN_METADATA_FILE
```

- Host processes and containers read the same keys. Compose overrides the URLs that differ inside the containers.
- Only `lib/config/env.ts` reads the environment and `.env`. Nothing else reads `process.env` directly. Environment wins over the file.
- Run on the host while coding, because hot reload is faster. Run `make demo` before a rehearsal, to catch container-only faults such as time zones and URLs.

### HTTPS on the local network (D-38, A-15)

Service workers and the microphone need a secure context, and only `localhost` is exempt. A phone on the laptop's address is not.

1. `make https` runs `mkcert -install`, then `mkcert` for the laptop's LAN address into `certs/lan.pem` and `certs/lan-key.pem`.
2. `next dev` and `next start` read those files when they exist and serve HTTPS on 3000 with the host set to the LAN address.
3. The phone must trust mkcert's root CA (`mkcert -CAROOT`). On Android, install it as a CA certificate in Settings. On iOS, send `rootCA.pem` to the phone, install the profile, then switch it on under Settings, General, About, Certificate Trust Settings. iOS installs a PWA only from Safari (OQ-2).
4. Open `https://<laptop-address>:3000/student/login` and add it to the home screen.
5. Fallbacks: Android over USB with `adb reverse tcp:3000 tcp:3000` (the page is then on `localhost`), or a public tunnel. Keep a recorded video of the demo either way.

## Testing

### Calculator unit tests (A-08)

`LearningEngine.replay` is a pure function of events, a config and a date, with no I/O. The worked example in [04-learning-model.md](04-learning-model.md) is its test: a theory with one row per step, tolerance 0.05.

```ts
it.each([
  ["S1", 1, 51.0, 0.7],
  ["S1", 3, 56.8, 1.1],
  ["S1", 6, 76.3, 2.1],
  ["S2", 8, 25.8, 0.7],
  ["S2", 10, 26.6, 1.1],
  ["S2", 13, 43.5, 1.8],
])("replay matches the worked example for %s on day %s", (subtopic, day, mastery, evidenceMass) => {
  const events = workedExample.eventsFor(subtopic).filter((event) => event.day <= day);
  const progress = LearningEngine.replay(events, ModelConfig.default, workedExample.date(day));
  expect(progress.mastery).toBeCloseTo(mastery, 1);
  expect(progress.evidenceMass).toBeCloseTo(evidenceMass, 1);
});
```

Add tests for the bands (S1 on day 6 is Secure, S2 on day 13 is Practising), the Struggling flag (S2 on day 10) and the review box (S1 box 1, due day 9). Add one for a re-mark: the voided event no longer counts. The Next up priorities in the worked example (198, 193, 199, 223, 526) are the test for `NextUp`.

### Where the architecture tests run

They are listed under [tenant and class scope](#architecture-tests). `make check` runs them.

### Day-1 smoke tests

Each is a first ticket in lane A and passes before the team builds on the thing it tests.

1. A Postgres transaction from the host through Supabase, and the same from a container. An update with the wrong `version` changes nothing.
2. An id and an enum round trip: a row written with a uuid string and a string enum reads back equal.
3. Publish and receive one message through the emulator from the host and from a container.
4. Student login with school code, username and PIN returns a Supabase access token whose `app_metadata` has `schoolId` and `Student`. Five wrong PINs lock it.
5. `Europe/London` resolves inside the app container. If not, add `tzdata` to the image.
6. One Route Handler and one UI call share a type from `lib/api/types.ts`. An enum is a string union.
7. The Server-Sent Events stream connects with the `Authorization` header, and a message sent through `/internal/live` arrives.
8. PWA install and a 10-second recording on one Android phone and one iPhone over HTTPS (OQ-2). Play the clip back on the teacher's laptop browser.
9. One route file exports `name`, `roles` and `POST`, and the architecture test accepts it.
10. A full-text query on a question, filtered by `school_id`, returns a match. A range request to the audio route returns 206.
11. The Tanzil loader reads 6,236 ayahs in 114 surahs. If the downloaded file has another count, the team checks the Tanzil download page before changing the expected number.

## Versions to pin

Checked where they were already pinned on 27 November 2026, and kept only for packages still in the build. Supabase is pinned in the lockfile on day 0. Details are in [research/stack.md](../research/stack.md).

| Item | Pin | Note |
|---|---|---|
| Node | 22.22 or later | `.nvmrc` |
| Next.js, React | 16.4.6, 19.3.1 | UI and Route Handlers |
| Tailwind CSS, TanStack Query | 4.3.5, 5.108.4 | |
| Motion, canvas-confetti, Recharts | 14.14.0, 1.9.4, 3.11.2 | |
| `@serwist/next` | 9.6.0 | Production PWA build |
| TypeScript | `~5.9.3` | |
| Mailpit | `v1.34` | |

Tests run on Vitest.

## What CLAUDE.md and the project skill must say

Lane A writes both in the first hour (A-20) so every agent writes code in one style. Copy this checklist into the first ticket.

`CLAUDE.md`, under 100 lines:

- [ ] What Sabaq is, the stack (Next.js and Supabase), "local only, no AI features", and the read-first list: `spec/`, `tickets/`, the project skill.
- [ ] Tenancy: `SchoolId` is the first argument of every repository call. A user id never filters tenant data. No request has a `schoolId`. The server sets `id`, `schoolId` and the timestamps. The publishable key and the secret key stay on the server.
- [ ] Style: no code comments, plain loops, names that read as English, a signature on one line, no forwarding wrappers, no default arm that swallows a new enum member.
- [ ] Routes: one file per action, a unique `VerbNoun` `name`, DTOs instead of rows, `roles` on every route, one Zod schema per request, errors as 400 with a message.
- [ ] Events: one `registerEvent` call per consumer, idempotent consumers, publish after the write in a `tell...` function.
- [ ] Types: the UI and the Route Handlers import `lib/api/types.ts`. There is no generated client.
- [ ] Frontend: no imports between `app/student` and `app/teacher`, Tailwind tokens, `lucide-react`, 44 px targets, UK English, no CDN assets, logical CSS.
- [ ] Content safety: never write a Quran verse, hadith, Arabic dua, translation or ruling from memory. Quran text comes from the Tanzil file by surah and ayah. People in demo data are fictional, with no photos or faces. Demo content carries "Demo content, not yet reviewed by a scholar".
- [ ] Safeguarding: no messages between students, no private chat with a teacher, no email, photo or date of birth for a student, and every staff view of a child is audited.
- [ ] Vocabulary: the words in the brief's section 4. "Sabaq" is the product. In hifz records write "new lesson (sabaq)".
- [ ] Before a commit: `make check`, and stay inside the ticket's file list. Commit a `.claude/settings.json` allowlist for `npm`, `npx`, `make`, `docker compose` and `supabase`.

Project skill (`.claude/skills/sabaq-skill/`): a `SKILL.md` that works as a router and says "load at most two references". It sits beside eight files in `references/`. Each is under about 150 lines and copies the matching section here, code examples included: `architecture.md`, `entity-supabase.md`, `routes.md`, `events-workers.md`, `auth-tenancy.md`, `frontend.md`, `local-dev.md`, `traps.md`.

## Technical risks and fallbacks

| Risk | Fallback |
|---|---|
| Student PIN sign-in is awkward because Auth requires an email. | The synthetic `@students.sabaq.local` address and the derived password are the implementation. `make nuke` resets Auth with the database. |
| Pub/Sub emulator quirks, or a poison message that loops. | The receiver drops a message after five attempts. `TRANSPORT=memory` removes Pub/Sub. |
| The phone needs HTTPS for the service worker and the microphone. iOS needs a trusted CA and Safari. | mkcert, then `adb reverse` on Android, then a tunnel. Keep a recorded video. |
| `MediaRecorder` formats differ by browser and the teacher's browser may not play the phone's format. | Store the MIME type, test it in smoke test 8, and demo the teacher side in Chrome. |
| `@serwist/next` fails under Turbopack. | Build the production PWA with webpack. Dev leaves the worker off. |
| The secret key bypasses row security. | Repositories take `schoolId` first. The publishable key is not in the client bundle. |
| A publish fails after a saved write, so the event is lost. | The nightly tick republishes any returned submission whose `evidenceVersion` is behind its `markVersion`. `make tick` runs it. |
| Merge conflicts between agents. | Feature folders by lane, shared types in one file, small branches, rebase twice a day. |
| Wrong toolchain on a laptop, or venue Wi-Fi. | `make doctor`, `.nvmrc`, and `make prefetch` the night before. |
| No time zone data in the container. | Add `tzdata` to the image (smoke test 5). |
| The Tanzil file does not match the expected count. | The loader refuses to start the seed and says which count it found. |

## Decisions this file adds

- AD-01 Compose runs Pub/Sub and Mailpit. Supabase, including Auth, runs through the CLI. `make demo` adds the Next.js container.
- AD-02 A user holds exactly one role, so a role never changes behaviour.
- AD-03 Ids are lowercase hyphenated UUID strings. `SchoolId` is a branded string. `id` is not.
- AD-04 Instants are UTC ISO strings. A date with no time is a `YYYY-MM-DD` string in the school's time zone, and a week starts on Monday.
- AD-05 Each consumer of an event has its own subscription. The receiver drops a message after five failed attempts.
- AD-06 The student lockout lives on the `students` row, has no timer, and only a teacher or the head clears it.
- AD-07 Recording playback uses a 5-minute signed link, because `<audio>` cannot send headers. The bytes come from Supabase Storage.
- AD-08 Supabase Auth starts with no users. The seed has profiles `minimal` (day 1) and `demo`, and the demo adds a second fictional school for the isolation test.
- AD-09 A picture password is four pictures sent as four digits. The server is unchanged.
- AD-10 `make preview` serves the production build with `next start` for PWA tests. `make demo` serves it from the app container.
- AD-11 A mark that was saved but whose event was lost is repaired by the nightly tick through `evidenceVersion`.
- AD-12 The browser never holds the Supabase publishable key or the secret key, and it never queries Postgres. Live nudges are Server-Sent Events from Next.js.
