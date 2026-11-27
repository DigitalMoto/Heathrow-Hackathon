# Architecture

This file says how Sabaq is built: the processes, the stores, the conventions every agent must follow, and how to run it. It is the source for `CLAUDE.md` and the project skill (A-20). The tables and fields are in [07-data-model.md](07-data-model.md). The routes, events and hub messages are in [08-api-and-events.md](08-api-and-events.md). The model rules are in [04-learning-model.md](04-learning-model.md) and the XP and board rules in [05-gamification.md](05-gamification.md).

The stack copies the owner's BlueWave patterns without the BlueWave code (D-40): FastEndpoints, one image with run modes, Pub/Sub with a worker, FusionAuth, Docker Compose and Mailpit. MongoDB replaces Postgres JSONB, Elasticsearch and the generic CRUD handler (D-21). Nothing here deploys anywhere. It runs on one laptop (D-20).

## Overview

```mermaid
flowchart LR
  subgraph Browsers["Browsers: one Vite app"]
    S["Student PWA on a phone<br/>/student"]
    T["Teacher app on a laptop<br/>/teacher"]
  end
  subgraph Backend["Backend image: one binary, four modes"]
    API["api (webapi)<br/>REST, SignalR hub,<br/>/internal/live"]
    W["worker<br/>one consumer loop per event"]
    SCH["scheduler<br/>nightly tick, weekly close"]
    SEED["seed<br/>demo madrasah"]
  end
  subgraph Stores["Stores and services"]
    M[("MongoDB 8.0<br/>replica set rs0<br/>plus GridFS")]
    P[["Pub/Sub emulator<br/>nine event topics"]]
    FA["FusionAuth<br/>plus MySQL"]
    MP["Mailpit"]
  end
  S -->|"REST, WebSocket"| API
  T -->|"REST, WebSocket"| API
  API -->|"login, create users"| FA
  API --> M
  API -->|"publish after the write"| P
  P -->|"pull, ack after success"| W
  W --> M
  W -->|"publish the next event"| P
  W -->|"POST /internal/live"| API
  W -->|"SMTP"| MP
  API -->|"SMTP"| MP
  SCH --> M
  SCH -->|"publish"| P
  SEED --> M
  SEED --> FA
  API -.->|"SignalR push"| S
  API -.->|"SignalR push"| T
```

- The browser only ever talks to the api. It never reaches FusionAuth, MongoDB or Pub/Sub.
- The api validates, writes, auto-marks and publishes. The worker turns a marked piece of work into evidence, progress, XP, achievements and board totals, one event at a time.
- The worker is a separate process, so it cannot call the SignalR hub directly. It posts to an internal api endpoint, which forwards to the hub (A-14).
- The scheduler runs the nightly tick and the weekly board close. The seed fills the stores for the demo.
- Staff and students use the same frontend build and the same api. Each audience gets its own route tree and its own login (D-11).

## Docker Compose services

Host ports are offset from the owner's other stack so both can run on one laptop. One `compose.yml` holds everything. The five infrastructure services start with `make up`. The backend services carry the profile `app` (`make demo`), and `seed` carries the profile `tools`.

| Service | Image | Host port | Purpose |
|---|---|---|---|
| `mongo` | `mongo:8.0.38`, named volume | 27017 | Single-node replica set `rs0`, started with `--replSet rs0 --bind_ip_all`. A healthcheck runs `rs.initiate` once with the member host `mongo:27017`. |
| `pubsub` | Google Cloud CLI emulators image, tag pinned after the first pull | 8532 | Runs `gcloud beta emulators pubsub start --host-port=0.0.0.0:8432` with a data directory on a volume. |
| `authdb` | `mysql:8.0` | none | FusionAuth's database. |
| `fusionauth` | build of `auth/` on `fusionauth-app:1.61.1` | 9111 | Tenant, application, roles and the JWT lambda come from `auth/kickstart.json`. Search type is `database`, so no Elasticsearch. |
| `mailpit` | `axllent/mailpit:v1.34` | 8125 (UI), 1125 (SMTP) | Catches staff invites and PIN reset notices. |
| `api` | `backend/Dockerfile`, mode `webapi` | 8101 | REST, hub, internal endpoint. In `make demo` it also serves the built frontend. |
| `worker` | same image, mode `worker` | none | Event consumers. |
| `scheduler` | same image, mode `scheduler` | none | Nightly tick and weekly close. |
| `seed` | same image, mode `seed` | none | One-shot, run with `docker compose run --rm seed`. |

Rules for the Compose file:

- Containers reach MongoDB at `mongodb://mongo:27017/?replicaSet=rs0`. Host processes use `mongodb://localhost:27017/?replicaSet=rs0&directConnection=true`, because the replica set advertises `mongo:27017`, which the host cannot resolve.
- The .NET Pub/Sub client ignores `PUBSUB_EMULATOR_HOST` unless it is told to use it. `MessageSender` and `MessageReceiver` build their clients with the explicit endpoint and insecure credentials when `PUBSUB_ENDPOINT` is set.
- Every service reads its settings from `.env` through Compose. A value set in the environment wins over the file.
- No Elasticsearch, Postgres, Redis, Novu, Kibana or Seq. Search is a MongoDB text index (D-21).
- Expect 3 to 4 GB of memory for the stack (estimate). `make doctor` checks Docker's memory limit.

### Backend image and modes

One image, one `App.dll`, the mode is the first argument. The mode is parsed into an enum and switched without a discard arm, so a new mode breaks the build until it is handled. All modes share one set of registrations in `DiHelper.cs`. They differ only in what they start.

| Mode | Starts | Notes |
|---|---|---|
| `webapi` | Kestrel, FastEndpoints, OpenAPI at `/openapi/v1.json`, the hub at `/hubs/live`, `/internal/live` | With `TRANSPORT=memory` (plan B for messaging) it also hosts the consumers. |
| `worker` | One pull loop for every `AddEvent` registration | A throw means redelivery after 60 seconds. After five failed attempts the receiver logs the message and acknowledges it. |
| `scheduler` | A loop that wakes every minute and runs due jobs per school time zone | `--once` runs one pass. `--now <ISO time>` replaces the clock for a rehearsal. |
| `seed` | Loads the Quran text if the collection is empty, then the chosen profile, then exits | `--profile minimal` or `demo`. `--reset` drops the database and the demo users first. |

The image builds from `mcr.microsoft.com/dotnet/sdk:10.0.404` and runs on `aspnet:10.0.15`. It listens on 8080 inside the container, mapped to 8101.

## Repository layout

The team folder becomes the repository. The existing folders stay where they are.

```
sabaq/
  CLAUDE.md  README.md  Makefile  compose.yml  .env.example
  global.json  Directory.Packages.props  .nvmrc
  .claude/settings.json
  .claude/skills/sabaq-skill/SKILL.md  references/
  spec/  tickets/  research/  product-overview/
  auth/                 Dockerfile, kickstart.json
  certs/                mkcert output, gitignored
  scripts/              doctor.sh, prefetch.sh, lan-https.sh, fetch-quran.sh
  seed/
    content/            questions, lessons, assessments as JSON, written in tickets
    quran/              Tanzil files, downloaded by make fetch-quran, gitignored
  backend/
    Sabaq.sln  Dockerfile
    App/
      Program.cs  DiHelper.cs
      Features/v1/{Area}/{VerbNoun}.cs
      Live/  LiveHub.cs  InternalLive.cs
    Services/
      Data/Models/      entities
      Data/Dtos/        request and response types
      Data/Repos.cs     repository interfaces
      Events/           {EventName}.cs: event record and its consumers
      Learning/         LearningEngine, NextUp, FocusRules (pure), ProgressRebuild, EvidenceBuilder
      Gamification/     XpRules, Levels, Streaks, BoardView, XpLedger
      Auth/             IAuthProvider, PinPasswords, Caller, ClassScope
      Notifications/    NotificationComposer
      Config/           model.config.json, achievements.json
    Infrastructure/
      Mongo/            {Entity}Repo, Setup, Indexes
      Messaging/        MessageSender, MessageReceiver, InMemoryTransport
      Auth/             FusionAuthProvider, LocalAuthProvider
      Mail/  Quran/
    Seed/               SeedRunner, Curriculum, DemoStory
    Tests/              LearningEngineTests, ArchitectureTests, SmokeTests
  frontend/
    package.json  vite.config.ts  index.html  public/
    src/
      main.tsx  router.tsx
      api/              openapi.json, schema.d.ts, client.ts
      shared/           ui, auth, live, motion, arabic, styles
      student/          the /student area
      teacher/          the /teacher area
```

Each lane owns its folders: lane A owns `backend/Services`, `backend/Infrastructure`, `auth/` and `compose.yml`. Lane B owns `backend/App/Features/v1` teacher areas and `frontend/src/teacher`. Lane C owns the student areas and `frontend/src/student`. A shared file changes through lane A or after a message to the team.

## Backend conventions

These are BlueWave's patterns, simplified (D-40). The code examples are the shape to copy. They carry no comments, because the code says what it does: when a block needs explaining, extract a private method whose name is the explanation.

### Entities and the repository pattern

Every tenant document derives from `SchoolEntity` and every repository method takes `SchoolId` as its first parameter. A repository never returns the raw collection, and nothing outside `Infrastructure/Mongo` touches `IMongoCollection`.

```csharp
public abstract class SchoolEntity
{
    public EntityId Id { get; set; } = EntityId.New();
    public SchoolId SchoolId { get; set; }
    public DateTime CreatedAt { get; set; }
    public DateTime UpdatedAt { get; set; }
    public int Version { get; set; }
}

public interface ISchoolRepo<T> where T : SchoolEntity
{
    Task<T?> TryGet(SchoolId schoolId, EntityId id);
    Task<List<T>> List(SchoolId schoolId, FilterDefinition<T> where, int limit);
    Task Insert(T entity);
    Task<T?> Change(SchoolId schoolId, EntityId id, Action<T> modifier);
}
```

- `EntityId` converts implicitly from a string. `SchoolId` does not. A swapped `TryGet(classId, schoolId)` fails to compile, and a request cannot smuggle a tenant in as a plain string.
- `Change` reads the document, applies the modifier, then replaces it on `{_id, schoolId, version}` and retries on a clash. The modifier is the write allowlist: anything it does not touch is kept.
- Aggregations live in the entity's own repository and start with `$match` on `schoolId`.
- Global reference data (the Quran text) sits behind `IReferenceRepo<T>`, which has no `SchoolId` and no write methods.
- Time comes from `IClock`. Nothing calls `DateTime.UtcNow`, so the seed and the tests can set the date.
- One constructor per class, and it takes every dependency. C# primary constructors do this.

### Endpoints and DTOs

One class per route. The class name is a unique `VerbNoun` (`CreateAssignment`, `ReturnSubmission`), because the OpenAPI operation id is the class name (`Endpoints.ShortNames = true`) and the generated client is named from it. Configuration is by attribute, not by a `Configure()` override. A request or response is a DTO, never an entity, so the generated TypeScript never demands `id` or `schoolId` on a create.

```csharp
[HttpPost("/assignments/create")]
[Authorize(Roles = Roles.Staff)]
[Group<Api>]
public class CreateAssignment(IClassScope classScope, ISchoolRepo<Assessment> assessments, ISchoolRepo<Assignment> assignments, IMessageSender<NotificationRaised.Event> notices) : Endpoint<CreateAssignmentRequest, AssignmentView>
{
    public override async Task HandleAsync(CreateAssignmentRequest req, CancellationToken ct)
    {
        var caller = Caller.From(User);
        var schoolClass = await classScope.TryGetTaughtClass(caller, req.ClassId);
        if (schoolClass == null) { await Send.NotFoundAsync(ct); return; }
        var assessment = await assessments.TryGet(caller.SchoolId, req.AssessmentId);
        if (assessment == null) { AddError(r => r.AssessmentId, "Choose an assessment from your school."); await Send.ErrorsAsync(StatusCodes.Status400BadRequest, ct); return; }
        var assignment = AssignmentFactory.From(req, caller, schoolClass, assessment);
        await assignments.Insert(assignment);
        await TellTheClassWorkWasSet(assignment, schoolClass);
        await Send.ResponseAsync(AssignmentView.From(assignment), StatusCodes.Status201Created, ct);
    }

    private async Task TellTheClassWorkWasSet(Assignment assignment, SchoolClass schoolClass)
    {
        try { await notices.Publish(NotificationComposer.WorkSet(assignment, schoolClass)); }
        catch (Exception ex) { Log.Warning("NotificationPublishFailed {Event} {Message}", nameof(NotificationRaised), ex.Message); }
    }
}
```

- `Caller` is a record built once from the claims: user id, `SchoolId`, the single role and the display name. Nothing else reads claims.
- The handler reads as a table of contents of named steps. A long handler splits its steps into private methods or into a static class in `Services/` named for the operation.
- Publishing is a private `Tell...` method with try and catch, after the write. A Pub/Sub outage never fails a saved write.
- Every endpoint states its roles on `[Authorize]`, or `[AllowAnonymous]` for the short list in the architecture test. A role decides whether a caller may act. The one place that reads the role to narrow data is the scope step (see below).
- The response helpers differ by FastEndpoints version. The examples use the `Send` property of 8.x and later. Smoke test 9 compiles one stub on the pinned version, and the team copies that stub's style into `CLAUDE.md`.

### JSON, enums and ids

- System.Text.Json only in our code, because OpenAPI reads System.Text.Json and two serialisers make the contract lie. A client library may bring Newtonsoft along, but no DTO, event or document of ours passes through it. One options object: camelCase, `JsonStringEnumConverter`, set in `UseFastEndpoints`.
- Enums are strings on the wire and in MongoDB (a convention pack registers `BsonType.String`). A new member breaks every `switch` at build, because CS8509 is an error in every project. Switch expressions over domain enums carry no `_ =>` arm.
- Ids are lowercase hyphenated GUID strings. `Id` is a `string` in Mongo and in DTOs. FusionAuth user ids are the same format and become the `_id` of the staff or student document.
- Instants are UTC `DateTime`. A calendar date with no time (a term start, a week start, an attendance date) is a `YYYY-MM-DD` string in the school's time zone.

### Events and idempotent consumers

An event and its consumers live in one file under `Services/Events/`. One `AddEvent` line registers the sender, the receiver and the handler, and records the pair so the worker starts a loop for it.

```csharp
public static class SubmissionMarked
{
    public record Event(string SchoolId, string SubmissionId, int MarkVersion, string StudentId, string ClassId, AssessmentKind Kind, bool WasAutoReturned, DateTime At);

    public class ProgressUpdater(ISchoolRepo<Submission> submissions, IEvidenceRepo evidence, ProgressRebuild rebuild, IMessageSender<ProgressChanged.Event> progressChanged) : IMessageHandler<Event>
    {
        public async Task Handle(Event e)
        {
            var schoolId = SchoolId.From(e.SchoolId);
            var submission = await submissions.TryGet(schoolId, e.SubmissionId);
            if (submission == null || submission.MarkVersion > e.MarkVersion) return;
            await evidence.VoidOlderVersions(schoolId, submission.Id, e.MarkVersion);
            await evidence.AppendIfAbsent(EvidenceBuilder.From(submission));
            var changes = await rebuild.ReplayAffected(schoolId, submission.StudentId, submission.SubtopicIds());
            await TellProgressChanged(e, changes);
        }
    }
}
```

```csharp
services.AddEvent<SubmissionMarked.Event, SubmissionMarked.ProgressUpdater>();
services.AddEvent<SubmissionMarked.Event, SubmissionMarked.ReturnedNotifier>();
```

- A second consumer of the same event is a second `AddEvent` line with another consumer class. Its subscription is named `{Event}.{Consumer}-{env}`, so each consumer gets every message and fails on its own.
- Topics are `{EventName}-{env}`, for example `SubmissionMarked-local`. The sender and receiver constructors create the topic and the subscription and tolerate `AlreadyExists`, so there is no init container and nothing is lost if the worker starts late.
- Delivery is at least once. A consumer is idempotent when its write has a unique key (`AppendIfAbsent` catches the duplicate-key error), or when it recomputes derived state from source records instead of incrementing it. Progress is a replay of all evidence, so a redelivery changes nothing.
- A consumer skips a message whose record is gone or whose version is older than the stored one. It logs and returns. It never throws for missing data.
- `TRANSPORT=memory` swaps Pub/Sub for an in-process `Channel<T>` behind the same `IMessageSender<T>` (the messaging fallback).

### Validation errors

- One validator per request type (`CreateAssignmentValidator : Validator<CreateAssignmentRequest>`), in the endpoint's file. FastEndpoints binds a validator by request type, so two validators on one type bind neither.
- The validator skips server-controlled fields. The handler ignores `SchoolId`, `CreatedAt` and the like even if a client sends them, and no request DTO has a `SchoolId` property (an architecture test checks).
- A failed validation or a refused rule is a 400 with `statusCode`, `message` and `errors` (the FastEndpoints error body). The message is written for the user, in UK English, and says what to do next. Status codes are listed in [08-api-and-events.md](08-api-and-events.md#validation-errors-and-status-codes).

### Style rules the build enforces

CS8509 is an error in every project. The architecture tests fail the build on a tenant leak. Everything else is in `CLAUDE.md`: no comments, plain loops over clever LINQ, names that read as English (`uniqueSubtopicIds` not `ids2`), a method signature on one line, no forwarding wrappers, and no second constructor.

## Auth

FusionAuth runs in Docker from a kickstart file (D-23, A-02). The kickstart creates one tenant, one application named Sabaq, the roles `SchoolAdmin`, `Teacher` and `Student`, an API key taken from `.env`, and a JWT populate lambda that adds `schoolId` and `fullName`. It creates no users. The seed creates every demo person through the same code that the api uses, so there is one way to make a login. The browser never talks to FusionAuth. The api calls it.

A user holds exactly one role (AD-02). The roles are not additive, so a role can never change how an action behaves.

### Staff login

`POST /api/v1/auth/staff-login` takes an email and a password and calls the FusionAuth login API with the application id. The head invites staff (B-03). The api creates the FusionAuth user with a random password and stores a `staff` document with status `invited`. It then emails Mailpit a link with a signed invite token: an HMAC of staff id, school id and expiry, valid for 7 days, keyed by `INVITE_SECRET`. `POST /api/v1/auth/accept-invite` checks the token and sets the password. Staff lockout is whatever FusionAuth does by default; the hackathon builds none of its own.

### Student login with a PIN

A student has no email, so FusionAuth knows them by a username only. Usernames are unique per school, so the api builds `loginId = {schoolCode}.{username}` (lowercase). The flow in `POST /api/v1/auth/student-login`:

1. Find the school by `schoolCode`, then the student by `{schoolId, username}`. An unknown school or username returns the same 401 as a wrong PIN, after the same amount of work.
2. If `pinLock.isLocked` is true, return 423 with "Too many tries. Ask your teacher to reset your PIN."
3. Derive the FusionAuth password: `Base64Url(HMACSHA256(PIN_SECRET, userId + ":" + pin))`. FusionAuth's password rules never see a 4-digit PIN, and a leaked database alone reveals no PIN.
4. Call the FusionAuth login API with `loginId` and the derived password.
5. On failure, increment `pinLock.failedTries` with one atomic update. The fifth failure sets `isLocked` and returns 423. Other failures return 401 with "Check your school code, username and PIN." On success, reset `failedTries` to 0.
6. Return `{token, expiresAt, user}`.

Creating a student: the api generates the user id, creates the FusionAuth user with that id, the `loginId` as username, the derived password, role `Student` and `data.schoolId`, then inserts the `students` document with the same `_id`. A PIN reset derives a new password, patches the FusionAuth user, clears the lock and writes an audit entry. The new PIN is shown once in the teacher's screen and is never stored. The lockout lives in the api and has no timer: only a teacher or the head resets it (D-24).

A picture password for ages 5 to 7 (C-19) is four pictures from a fixed set of ten, each standing for a digit. The browser sends the digits as the PIN, so the server needs no change.

### JWT claims

| Claim | Source | Use |
|---|---|---|
| `iss`, `aud` | FusionAuth tenant issuer and application id | Validated by `AddJwtBearer`. |
| `sub` | FusionAuth user id | The `_id` of the staff or student document. |
| `exp` | Token lifetime of 12 hours (43,200 seconds) | No refresh token in the hackathon. |
| `roles` | FusionAuth application role | One of `SchoolAdmin`, `Teacher`, `Student`. Mapped as the role claim. |
| `schoolId` | `user.data.schoolId` through the lambda | The tenant. The only source of `SchoolId` anywhere in the api. |
| `fullName` | The lambda | Display only. |

Signing keys come from FusionAuth's JWKS endpoint. WebSocket clients cannot set headers, so `/hubs/*` also accepts the token as `access_token` in the query string. Other paths ignore it.

### Plan B

The midday checkpoint on day 1 passes when three things hold. A student can log in with school code, username and PIN and receive a JWT with `schoolId` and `Student`. A staff login works. Five wrong PINs lock the account. If any fails at midday, lane A switches to its own issuer (about 150 lines, estimated). Everything outside `Infrastructure/Auth` stays the same, because both providers sit behind one interface and emit the same claims.

```csharp
public interface IAuthProvider
{
    Task<AuthResult> LoginStaff(string email, string password);
    Task<AuthResult> LoginStudent(string loginId, EntityId studentId, string pin);
    Task<EntityId> CreateStaffLogin(SchoolId schoolId, string email, string displayName, Role role);
    Task<EntityId> CreateStudentLogin(SchoolId schoolId, string loginId, string pin);
    Task SetStaffPassword(EntityId staffId, string password);
    Task SetStudentPin(EntityId studentId, string loginId, string pin);
}
```

`AUTH_MODE=local` selects `LocalAuthProvider`: password and PIN hashes in `staff.passwordHash` and `students.pinHash` (ASP.NET's `PasswordHasher` on its own, with no identity store), and an HS256 token signed with `JWT_SIGNING_KEY`. The bearer check then uses the symmetric key instead of the JWKS. The `authdb` and `fusionauth` containers are dropped from Compose, which saves about 1.5 GB of memory (estimate).

## Tenant and class scope

Tenancy is `schoolId` and nothing else (D-22). A user id never filters tenant data. Three layers hold it.

1. Every repository method takes `SchoolId` first, and the endpoint takes that value from the token through `Caller`. A request DTO has no `SchoolId`.
2. One scope step narrows what a caller can reach inside the school. It is the only code that reads the role to narrow data.
3. Architecture tests fail the build when either rule is broken.

| Caller | Classes reached | Students reached |
|---|---|---|
| Head | Every class in the school | Every student in the school |
| Teacher | Classes whose `teacherIds` contains the caller | Students on those classes |
| Student | Classes whose `studentIds` contains the caller | Self only. A student endpoint's request has no `studentId`, so a client cannot ask for another child. |

```csharp
public interface IClassScope
{
    Task<IReadOnlyList<string>> ClassIdsOf(Caller caller);
    Task<SchoolClass?> TryGetVisibleClass(Caller caller, EntityId classId);
    Task<SchoolClass?> TryGetTaughtClass(Caller caller, EntityId classId);
    Task<bool> CanSeeStudent(Caller caller, EntityId studentId);
}
```

- An id outside the caller's scope returns 404, never 403, so a response does not confirm that a record exists.
- `TryGetTaughtClass` checks `teacherIds` even for the head. Recording playback and marking a recording use it, because recordings are visible only to the class's teachers (D-08). A head who also teaches a class is on that class's `teacherIds`.
- A staff view of one child's curriculum, trace or recording writes an `auditLog` entry (D-34).
- The head sees every class (D-34). The teacher's classes heatmap (B-14) and class picker (B-01) use `ClassIdsOf`.

### Architecture tests

About 40 lines in `Tests/ArchitectureTests.cs` (A-03). Each test reads the assembly by reflection and lists the offenders in its failure message.

1. Every public method on a `*Repo` class takes `SchoolId` as its first parameter. `IReferenceRepo<T>` is exempt.
2. Every endpoint class has `[Authorize]` or `[AllowAnonymous]`. `[AllowAnonymous]` is allowed only on `StaffLogin`, `StudentLogin`, `AcceptInvite`, `CreateSchool`, `GetHealth`, `StreamRecordingAudio` (token) and `PostInternalLive` (key).
3. Endpoint class names are unique, and no endpoint's request or response type is a type from `Services.Data.Models`.
4. No request DTO has a property named `SchoolId`, and no request of a Student-only endpoint has `StudentId`.
5. Every event record in `Services.Events` appears in an `AddEvent` call, and every consumer class does too.
6. No endpoint, consumer or service constructor takes `IMongoDatabase` or `IMongoCollection<>`.

```csharp
[Fact]
public void EveryRepoMethodTakesSchoolIdFirst()
{
    var offenders = new List<string>();
    foreach (var repoType in TypesNamedRepo())
        foreach (var method in PublicMethodsDeclaredOn(repoType))
            if (!TakesSchoolIdFirst(method)) offenders.Add($"{repoType.Name}.{method.Name}");
    Assert.Empty(offenders);
}
```

The seed also builds a second fictional school with one class. An integration test logs in as the first school's head and asks for the second school's class, student and recording ids. Every answer must be 404.

## Notifications, live updates and recordings

### Notifications

The BlueWave pattern without Novu (D-12, A-13). A private `Tell...` method in the caller builds the notice with `NotificationComposer`, which turns a kind and its facts into a title, a body in UK English and a link, and publishes `NotificationRaised`. The `NotificationDelivery` consumer then:

1. Resolves the audience (user ids, or a class's teachers or students) and drops the actor.
2. Inserts one `notifications` row per user, unique on `{schoolId, userId, dedupeKey}`. A redelivery inserts nothing.
3. For each new row, calls the internal live endpoint so the `user:{id}` group receives `NotificationPushed`.
4. Sends an email through `IMailer` to Mailpit only when the notice carries an email template and the row was new. Email is for staff invites and PIN reset notices. Students never get email.

Student notices are in-app only and quiet by default (domain research, section 7). Web Push (A-19) is the last ticket. It needs `injectManifest`, because `generateSW` cannot emit push handlers, and it stays off for a student unless a teacher sets `isPushAllowed`.

### Live updates

A SignalR hub at `/hubs/live` (A-14, C-16). On connect the server reads the claims and the class rosters and joins the connection to `user:{userId}`, `school:{schoolId}` and `school:{schoolId}:class:{classId}` for each of the caller's classes. Groups never come from client input, and the hub has no client-callable methods. A hub message is a nudge: it carries ids, not other students' rows. The client refetches through REST, so the board visibility rules (D-06) live in one place. The notification message is the exception, because its group has one member.

The worker is another process, so it posts `{group, method, payload}` to `POST /internal/live` on the api with the shared key `INTERNAL_API_KEY`. The api forwards to `IHubContext`. A failed call is logged and ignored. The client refetches every active query on reconnect, so a missed nudge costs one refresh. The class screen also polls every 15 seconds. Redis, a second subscription read by the api, and Mongo change streams were rejected: each adds a moving part, and a change stream would animate boards for seed writes.

### Recordings

Recitation audio (A-18, C-05, B-12, D-08) is stored in a GridFS bucket named `recordings`, with the metadata `schoolId`, `classId`, `studentId`, `submissionId`, `questionId`, `mimeType`, `durationSeconds` and `expiresAt` (upload date plus 60 days).

- Upload: the student's browser records with `MediaRecorder` for up to 60 seconds and plays the clip back from the local blob. Only "Use this recording" uploads it (multipart, 3 MB limit, audio MIME allowlist). After that the student cannot hear it again.
- Playback: an `<audio>` element cannot send an `Authorization` header. A teacher of the class calls `POST /api/v1/recordings/get-play-link`, which checks `TryGetTaughtClass`, writes an audit entry and returns a URL with a 5-minute token (HMAC of recording id, school id, user id and expiry, secret `PLAYBACK_SECRET`). `GET /api/v1/recordings/audio?token=` streams from GridFS with range processing, `Accept-Ranges: bytes` and `Cache-Control: private, no-store`.
- Deletion: the nightly tick deletes every file whose `expiresAt` has passed, clears the recording id on the answer ("Recording deleted") and writes an audit entry.
- Formats differ by browser (Chrome webm, Safari mp4). The recorder asks `MediaRecorder.isTypeSupported` and the api stores the MIME type it was given.

## Frontend

One Vite app in `frontend/` (D-11, D-39). Screens and tabs are in [02-teacher-app.md](02-teacher-app.md) and [03-student-app.md](03-student-app.md). This section is the set-up.

### Routes and guards

`react-router` with lazy route modules, so a phone never downloads teacher code.

| Path | Who | Notes |
|---|---|---|
| `/` | Anyone | Redirects a signed-in user to their area. Otherwise shows "I'm a student" and "I'm staff". |
| `/login`, `/accept-invite` | Staff | Email and password. |
| `/student/login` | Students | School code, username, PIN. |
| `/student/*` | `Student` | Student shell with a bottom tab bar. |
| `/teacher/*` | `Teacher`, `SchoolAdmin` | Teacher shell. School set-up, staff and audit are `SchoolAdmin` only. |
| `/teacher/classes/:classId/screen` | Staff | Full-screen class screen (C-15). |

`RequireRole` redirects a wrong role to its own area. It is a convenience: the api enforces every role and scope. An ESLint `no-restricted-imports` rule forbids `student/` importing `teacher/` and the reverse. Both may import `shared/`.

### Data layer

`openapi-fetch` with one middleware that adds `Authorization: Bearer` from `localStorage` (`sabaq.token`) and clears it on a 401. `openapi-react-query` wraps it:

```ts
const { data } = $api.useQuery("get", "/api/v1/next-up/mine");
const handIn = $api.useMutation("post", "/api/v1/submissions/hand-in");
```

TanStack Query defaults: `staleTime` 30 seconds, one retry. A `LiveProvider` in `shared/live/` owns the SignalR connection. It invalidates the matching query key on `BoardChanged` and `NotificationPushed`, and every active query on reconnect. `make gen-client` rewrites `src/api/schema.d.ts` from the running api. Never edit it by hand.

### Styling

Tailwind CSS 4 with tokens in `shared/styles/theme.css` under `@theme`: colours, radii, `--size-tap: 2.75rem` (44 px targets), the five band colours (`--color-band-not-started` to `--color-band-mastered`) and `--color-struggling`, used in staff screens only. A band is never shown by colour alone: the heatmap cell carries the number, and the band chip carries its word. The UI font is the system stack. Icons come from `lucide-react`. Layout uses logical utilities (`ms-`, `me-`, `text-start`).

### Arabic text (D-36)

Fonts are self-hosted from `@fontsource` packages: Amiri Quran for ayat and Noto Naskh Arabic for other Arabic. No request leaves for a font CDN, so a child's IP address is not exposed. One `<ArabicText variant="ayah" | "term">` component renders `<span lang="ar" dir="rtl">` with the right font, a line height of about 2 for ayat, and no `letter-spacing` or `text-transform`. User-entered or mixed text goes in `<bdi>`. An ayah is never truncated, never sits on a tappable tile and never sits under confetti. Gaps and shuffles are built at render time from the stored text.

### PWA (C-01, A-15)

`vite-plugin-pwa` with `generateSW` and `registerType: "autoUpdate"`. The manifest has `name` and `short_name` "Sabaq", `start_url: "/student"`, `scope: "/student/"`, `display: "standalone"`, 192 and 512 icons plus a maskable one, and an `apple-touch-icon` link for iOS. The service worker precaches the shell only. `/api`, `/hubs` and `/internal` are on the navigation deny list and are never cached, so a shared device never shows the last child's data. The worker is off in `vite dev`. The phone demo uses a production build (`make preview` or `make demo`), where install can be tested. Student pages use `viewport-fit=cover` and `dvh` units.

### Motion (D-33, C-18)

`framer-motion` was renamed `motion`: import from `motion/react`. One `<MotionConfig reducedMotion>` wraps the app. The setting Auto maps to `"user"`, Calm to `"always"` and Full to `"never"`. A `fireConfetti` helper wraps `canvas-confetti` with `disableForReducedMotion: true` and does nothing under Calm. Sound is off unless the student turns it on.

## Local development

During the build, infrastructure runs in Docker and the apps run on the host with hot reload. For the demo, everything runs in containers (D-38). The Makefile is the only entry point the team and the agents need.

| Target | Does |
|---|---|
| `doctor` | Checks .NET, Node, Docker, mkcert, free ports and Docker's memory limit. |
| `prefetch` | Pulls images and warms the NuGet and npm caches. Run it the night before, on good Wi-Fi. |
| `up`, `down` | Start or stop the five infrastructure services and wait until they are healthy. |
| `nuke` | `down` plus removing volumes. Also drops the FusionAuth database. |
| `fetch-quran` | Downloads the Tanzil Uthmani text and metadata into `seed/quran/`. |
| `seed`, `seed-min` | Run the seed with profile `demo` or `minimal`. |
| `reset-demo` | `seed --profile demo --reset`: drops the database, recreates the demo users and data in under 30 seconds (estimate). |
| `api`, `worker`, `scheduler` | `dotnet watch` for that mode on the host. |
| `tick`, `close-week` | Run one nightly tick or one weekly close now (`scheduler --once`). |
| `web` | Vite dev server on 5173 with the proxy to the api. |
| `dev` | `up`, then api, worker and web together through `concurrently`. |
| `gen-client` | Fetches `/openapi/v1.json` from the running api and rewrites `frontend/src/api/`. |
| `check` | Backend build and tests, `tsc`, lint. Run before every commit. |
| `https` | Creates `certs/` with mkcert for `localhost`, `127.0.0.1` and the laptop's LAN address. |
| `preview` | Builds the frontend and serves it with `vite preview` over HTTPS for phone tests. |
| `demo` | Builds the frontend and runs the `app` profile: the api container serves the build over HTTPS. |
| `mongosh` | Opens a shell in the `mongo` container. |

`.env.example` lists these keys, with no values committed. `make doctor` copies it to `.env` on first run.

```
ENVIRONMENT  TRANSPORT  AUTH_MODE  MONGO_CONNECTION  MONGO_DATABASE
PUBSUB_ENDPOINT  PUBSUB_PROJECT_ID
FUSIONAUTH_URL  FUSIONAUTH_API_KEY  FUSIONAUTH_APPLICATION_ID  FUSIONAUTH_TENANT_ID  FUSIONAUTH_ISSUER  FUSIONAUTH_DB_PASSWORD
PIN_SECRET  INVITE_SECRET  PLAYBACK_SECRET  INTERNAL_API_KEY  INTERNAL_API_URL  JWT_SIGNING_KEY
SMTP_HOST  SMTP_PORT  MAIL_FROM  WEB_BASE_URL
ACCESS_TOKEN_HOURS  QURAN_FILE  QURAN_METADATA_FILE
```

- Host processes and containers read the same keys. Compose overrides the URLs that differ (`mongo` and `fusionauth` instead of `localhost`).
- Only `ConfigProvider` reads the environment and `.env`. Nothing else calls `Environment.GetEnvironmentVariable`. Environment wins over the file.
- Run on the host while coding, because hot reload and debugging are faster. Run the `app` profile before a demo rehearsal, to catch container-only faults such as time zones and URLs.

### HTTPS on the local network (D-38, A-15)

Service workers and the microphone need a secure context, and only `localhost` is exempt. A phone on the laptop's address is not.

1. `make https` runs `mkcert -install`, then `mkcert` for the laptop's LAN address into `certs/lan.pem` and `certs/lan-key.pem`.
2. Vite reads those files when they exist and serves HTTPS on 5173 with `host: true` and `strictPort: true`. Kestrel reads them in `make demo`.
3. The phone must trust mkcert's root CA (`mkcert -CAROOT`). On Android, install it as a CA certificate in Settings. On iOS, send `rootCA.pem` to the phone, install the profile, then switch it on under Settings, General, About, Certificate Trust Settings. iOS installs a PWA only from Safari (OQ-2).
4. Open `https://<laptop-address>:5173/student/login` and add it to the home screen.
5. Fallbacks: Android over USB with `adb reverse tcp:8101 tcp:8101` (the page is then on `localhost`), or a public tunnel. Keep a recorded video of the demo either way.

## Testing

### Calculator unit tests (A-08)

`LearningEngine.Replay` is a static function of events, a config and a date, with no I/O. The worked example in [04-learning-model.md](04-learning-model.md) is its test: a theory with one row per step, tolerance 0.05.

```csharp
[Theory]
[InlineData("S1", 1, 51.0, 0.7)]
[InlineData("S1", 3, 56.8, 1.1)]
[InlineData("S1", 6, 76.3, 2.1)]
[InlineData("S2", 8, 25.8, 0.7)]
[InlineData("S2", 10, 26.6, 1.1)]
[InlineData("S2", 13, 43.5, 1.8)]
public void ReplayMatchesTheWorkedExample(string subtopic, int day, double mastery, double evidenceMass)
{
    var events = WorkedExample.EventsFor(subtopic).Where(e => e.Day <= day).ToList();
    var progress = LearningEngine.Replay(events, ModelConfig.Default, WorkedExample.Date(day));
    Assert.Equal(mastery, progress.Mastery, 1);
    Assert.Equal(evidenceMass, progress.EvidenceMass, 1);
}
```

Add tests for the bands (S1 on day 6 is Secure, S2 on day 13 is Practising), the Struggling flag (S2 on day 10) and the review box (S1 box 1, due day 9). Add one for a re-mark: the voided event no longer counts. The Next up priorities in the worked example (198, 193, 199, 223, 526) are the test for `NextUp`.

### Where the architecture tests run

They are listed under [tenant and class scope](#architecture-tests). `make check` runs them.

### Day-1 smoke tests

Each is a first ticket in lane A and passes before the team builds on the thing it tests.

1. A MongoDB transaction through `directConnection=true` from the host, and the same from a container.
2. An id and an enum round trip: a document written with string ids and a string enum reads back equal, and shows as a string in Compass.
3. Publish and receive one message through the emulator from the host and from a container.
4. Student login with school code, username and PIN returns a JWT with `schoolId` and `Student`. Five wrong PINs lock it.
5. `TimeZoneInfo.FindSystemTimeZoneById("Europe/London")` works inside the container. If not, add `tzdata` to the image.
6. OpenAPI export, TypeScript generation and one typed call. Check the operation ids and that an enum is a string union.
7. SignalR connects through the Vite proxy with the token in the query string, and a message sent through `/internal/live` arrives.
8. PWA install and a 10-second recording on one Android phone and one iPhone over HTTPS (OQ-2). Play the clip back on the teacher's laptop browser.
9. One FastEndpoints stub compiles on the pinned version with constructor injection and the `Send` helpers.
10. A text-index query on `{schoolId, title, body}` returns a match. A range request to the audio endpoint returns 206.
11. The Tanzil loader reads 6,236 ayahs in 114 surahs. If the downloaded file has another count, the team checks the Tanzil download page before changing the expected number.

## Versions to pin

Checked on 27 November 2026 against the NuGet, npm, Docker Hub and MCR registries. Pin them with `global.json`, `Directory.Packages.props`, lockfiles and `.nvmrc`.

| Item | Pin | Note |
|---|---|---|
| .NET | SDK 10.0.404, `aspnet:10.0.15`, JwtBearer 10.0.15 | LTS to 14 November 2028. .NET 8 and 9 left support on 10 November 2026. |
| FastEndpoints and `.OpenApi` | 9.0.0 | Fallback 8.3.0 (net8 to net10). |
| MongoDB and driver | `mongo:8.0.38`, 3.14.1 | 8.3 and 9.0 exist and are too new. |
| Pub/Sub client | 3.40.0 | |
| FusionAuth and client | 1.61.1, 1.61.0 | The owner's tested pair. |
| Node | 22.22 or later | react-router 8.5.3 needs it. |
| React, Vite, plugin-react, vite-plugin-pwa | 19.3.1, 8.4.0, 6.3.0, 2.0.0 | |
| Tailwind CSS, TanStack Query, react-router | 4.3.5, 5.108.4, 8.5.3 | |
| Motion, canvas-confetti, Recharts | 14.14.0, 1.9.4, 3.11.2 | |
| `@microsoft/signalr` | 10.0.11 | Match the server. |
| openapi-typescript, openapi-fetch, openapi-react-query | 7.13.0, 0.17.0, 0.5.4 | |
| TypeScript | `~5.9.3` | openapi-typescript declares `^5.x`. |
| Mailpit | `v1.34` | |

Use xunit 2.x. xUnit v3 on the .NET 10 SDK may need a `global.json` runner setting.

## What CLAUDE.md and the project skill must say

Lane A writes both in the first hour (A-20) so every agent writes code in one style. Copy this checklist into the first ticket.

`CLAUDE.md`, under 100 lines:

- [ ] What Sabaq is, the stack, "local only, no AI features", and the read-first list: `spec/`, `tickets/`, the project skill.
- [ ] Tenancy: `SchoolId` is the first argument of every repository call. A user id never filters tenant data. No request has a `SchoolId`. The server sets `Id`, `SchoolId` and the timestamps.
- [ ] Style: no code comments, plain loops over chained LINQ, names that read as English, one constructor per class, no `_ =>` arm on an enum switch, a method signature on one line, no forwarding wrappers.
- [ ] Endpoints: attributes only, a unique `VerbNoun` class name, DTOs instead of entities, `[Authorize]` on every endpoint, one validator per request type, errors as 400 with a message.
- [ ] Events: one `AddEvent` line per consumer, idempotent consumers, publish after the write in a private `Tell...` method.
- [ ] Contract: after an endpoint change run `make gen-client` and commit the generated files. Never edit them.
- [ ] Frontend: no imports between `student/` and `teacher/`, the generated client only, Tailwind tokens, `lucide-react`, 44 px targets, UK English, no CDN assets, logical CSS.
- [ ] Content safety: never write a Quran verse, hadith, Arabic dua, translation or ruling from memory. Quran text comes from the Tanzil file by surah and ayah. People in demo data are fictional, with no photos or faces. Demo content carries "Demo content, not yet reviewed by a scholar".
- [ ] Safeguarding: no messages between students, no private chat with a teacher, no email, photo or date of birth for a student, and every staff view of a child is audited.
- [ ] Vocabulary: the words in the brief's section 4. "Sabaq" is the product. In hifz records write "new lesson (sabaq)".
- [ ] Before a commit: `make check`, and stay inside the ticket's file list. Commit a `.claude/settings.json` allowlist for `dotnet`, `npm`, `make` and `docker compose`.

Project skill (`.claude/skills/sabaq-skill/`): a `SKILL.md` that works as a router and says "load at most two references". It sits beside eight files in `references/`. Each is under about 150 lines and copies the matching section here, code examples included: `architecture.md`, `entity-mongo.md`, `endpoints.md`, `events-workers.md`, `auth-tenancy.md`, `frontend.md`, `local-dev.md`, `traps.md`.

## Technical risks and fallbacks

| Risk | Fallback |
|---|---|
| FusionAuth set-up eats day 1. | Midday checkpoint, then plan B (`AUTH_MODE=local`). `make nuke` resets it. |
| Pub/Sub emulator quirks, or a poison message that loops. | The receiver drops a message after five attempts. `TRANSPORT=memory` removes Pub/Sub. |
| The phone needs HTTPS for the service worker and the microphone. iOS needs a trusted CA and Safari. | mkcert, then `adb reverse` on Android, then a tunnel. Keep a recorded video. |
| `MediaRecorder` formats differ by browser and the teacher's browser may not play the phone's format. | Store the MIME type, test it in smoke test 8, and demo the teacher side in Chrome. |
| Packages a few weeks old: FastEndpoints 9, Vite 8, react-router 8, TypeScript 7. | Lockfiles, TypeScript pinned to 5.9, FastEndpoints 8.3.0 on the same .NET. |
| Transactions through `directConnection` are unconfirmed. | The design needs none: single-document writes with unique keys. |
| A publish fails after a saved write, so the event is lost. | The nightly tick republishes any returned submission whose `evidenceVersion` is behind its `markVersion`. `make tick` runs it. |
| Merge conflicts between agents. | Feature folders by lane, regenerate generated files, small branches, rebase twice a day. |
| Wrong toolchain on a laptop, or venue Wi-Fi. | `make doctor`, `.nvmrc`, and `make prefetch` the night before. |
| No time zone data in the container. | Add `tzdata` to the image (smoke test 5). |
| The Tanzil file does not match the expected count. | The loader refuses to start the seed and says which count it found. |

## Decisions this file adds

- AD-01 One `compose.yml`. The infrastructure services have no profile, `api`, `worker` and `scheduler` use `app`, and `seed` uses `tools`.
- AD-02 A user holds exactly one role, so a role never changes behaviour.
- AD-03 Ids are lowercase hyphenated GUID strings. `SchoolId` has no implicit conversion from a string. `EntityId` has one.
- AD-04 Instants are UTC. A date with no time is a `YYYY-MM-DD` string in the school's time zone, and a week starts on Monday.
- AD-05 Each consumer of an event has its own subscription. The receiver drops a message after five failed attempts.
- AD-06 The student lockout lives on the `students` document, has no timer, and only a teacher or the head clears it.
- AD-07 Recording playback uses a 5-minute signed link, because `<audio>` cannot send headers.
- AD-08 The kickstart creates no users. The seed has profiles `minimal` (day 1) and `demo`, and the demo adds a second fictional school for the isolation test.
- AD-09 A picture password is four pictures sent as four digits. The server is unchanged.
- AD-10 `make preview` serves the production build with Vite for PWA tests. `make demo` serves it from the api container.
- AD-11 A mark that was saved but whose event was lost is repaired by the nightly tick through `evidenceVersion`.
