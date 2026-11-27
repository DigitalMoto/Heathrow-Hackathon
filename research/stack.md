# Stack and repository shape: research report

Researched 27 November 2026 for a local-only, three-day, three-developer build. `[S#]` points to the sources at the end. `O:` marks a file in the owner's checkout that I read. `D:` and `L:` mark requirements from the sibling domain and learning-design reports that touch the stack. Versions come from the npm, NuGet, Docker Hub and MCR registries on that date [S4 to S6].

## 1. Recommendation in short

- **.NET 10 LTS**, FastEndpoints 9.0.0 (fallback 8.3.0). One binary, modes `webapi`, `worker`, `scheduler`, `seed`, `simulate`.
- **MongoDB 8.0** single-node replica set, driver 3.14.1, tenant-first repository, string ids, GridFS for recitation audio.
- **Pub/Sub emulator and worker stay**, with one `AddEvent` call per event.
- **FusionAuth 1.61.1** from the owner's `auth/`. Students sign in with school code, username and a teacher-set 4-digit PIN. No email.
- **Notifications**: keep the event pattern, drop Novu. In-app through MongoDB and SignalR, Mailpit for email, Web Push last.
- **One Vite 8 + React 19 app** with `/student` and `/teacher` route trees. TypeScript client generated from OpenAPI.
- **Infra in Docker, apps on the host** for hot reload. Everything runs in containers for the demo.

## 2. Keep, change, drop

| Keep | Change | Drop |
|---|---|---|
| `ConfigProvider` (`.env`, environment wins) | Postgres, Elasticsearch, `CrudHandler` become Mongo repositories | Elasticsearch, Kibana, Postgres, Redis |
| `MessageSender` and `MessageReceiver` (`O: backend/Infrastructure/MessageHandlers.cs`) | Newtonsoft becomes System.Text.Json only; OpenAPI reads it, and two serialisers make the contract lie | Novu (five containers, Redis) |
| One `App.dll`, mode by argument (`O: backend/App/Program.cs`) | Status constants become enums stored as strings: TypeScript unions, and a new member breaks every `switch` at build | fake-gcs, Gotenberg, Factur-X, Stripe mock |
| FusionAuth folder and JWT check (`O: auth/`, `O: backend/App/APIStartup.cs`) | Entity-as-request becomes DTOs, else the generated types demand `id` and `schoolId` | Admin API, AI assistant, Next.js gateway |
| Strong ids, `[Group<>]`, attribute-only endpoints | `void Handle` becomes `Task HandleAsync`; Swashbuckle becomes FastEndpoints.OpenApi; one DI chain becomes scanning plus `AddEvent` | Seq (optional) |

## 3. Versions to pin (27 November 2026)

| Item | Pick | Note |
|---|---|---|
| .NET | SDK `10.0.404`, `aspnet:10.0.15`, JwtBearer 10.0.15 | LTS to 14 Nov 2028; JwtBearer 11.0.0 is net11 only [S1, S4, S6] |
| FastEndpoints, `.OpenApi` | 9.0.0 (11 Nov 2026) | net10.0 and net11.0 only. 8.3.0 (20 Aug 2026) covers net8 to net10. Owner has 6.2.0 [S2, S4] |
| MongoDB, driver | `mongo:8.0.38`, 3.14.1 | 8.3.17 and 9.0.8 exist, too new [S4, S6] |
| Pub/Sub client | 3.40.0 | Owner has 3.2.0 [S4] |
| FusionAuth, client | 1.61.1, 1.61.0 | Owner's tested pair. Latest 1.71.1 and 1.71.0 [S4, S6] |
| Node | 22.22 or later | react-router 8.5.3 needs it; owner's compose has `node:20-slim` [S5] |
| Frontend | React 19.3.1, Vite 8.4.0, plugin-react 6.3.0, vite-plugin-pwa 2.0.0 (peer allows Vite 8), Tailwind CSS 4.3.5, TanStack Query 5.108.4, react-router 8.5.3 | Next.js 16.4.6 for comparison only [S5] |
| Motion, canvas-confetti, Recharts | 14.14.0, 1.9.4, 3.11.2 | `import from "motion/react"` |
| Live and contract | `@microsoft/signalr` 10.0.11 (match the server; 11.0.0 exists), openapi-typescript 7.13.0, openapi-fetch 0.17.0, openapi-react-query 0.5.4 | [S5] |
| TypeScript | pin `~5.9.3` | `latest` is 7.0.2, but openapi-typescript declares `^5.x` [S5] |

## 4. Decisions by area

### 4.1 .NET and FastEndpoints
.NET 8 and .NET 9 left support on 10 November 2026. .NET 11 (STS) shipped the same day; it and .NET 10 LTS both end on 14 November 2028 [S1]. Pick .NET 10: every package ships a net10 build, and FastEndpoints 9 dropped net8 and net9 [S2]. Its one breaking change that touches us, `Group.Configure()` called from the constructor, is what the owner's `AppApi` already does. NSwag-based `FastEndpoints.Swagger` is being discontinued for `FastEndpoints.OpenApi` [S2]. Pin versions with `global.json` and `Directory.Packages.props`.

### 4.2 MongoDB
- **Replica set**: `--replSet rs0 --bind_ip_all` plus a healthcheck that runs `rs.initiate` once [S10]. Transactions and change streams need it. Plan for one transaction at most and no change streams.
- **Connection strings**: containers `mongodb://mongo:27017/?replicaSet=rs0`. Host processes `mongodb://localhost:27017/?replicaSet=rs0&directConnection=true`, because the member advertises `mongo:27017`, which the host cannot resolve [S10]. Transactions over `directConnection` are not confirmed; test on day 0.
- **Ids**: strings through one serialiser. Driver 3 reportedly defaults the Guid representation to Unspecified [S9]; strings avoid it and read cleanly in Compass.
- **Search**: compound text index `{schoolId, title: "text", body: "text"}` with `default_language: "none"` (no stemming or stop words). One text index per collection [S8]. Search for Community Edition went GA on 30 June 2026 as a separate `mongot` process [S7], so "Atlas Search is not local" is out of date, but a few hundred items do not justify the container.
- **Audio**: recitation clips (up to 60 s) go to GridFS, metadata `schoolId`, `classId`, `studentId` (`D: section 4`), played back through an authenticated, range-enabled endpoint for the class's teachers. GridFS has no expiry, so a worker sweep deletes clips after 60 days (`D: section 7`).

Names follow the domain report. Every index starts with `schoolId`.

| Collection | Holds | Indexes |
|---|---|---|
| `schools`, `people` | tenant with IANA time zone; profile per FusionAuth user, `_id` = userId | unique `{schoolId, username}` |
| `classes`, `boardSettings` | `teacherIds[]`, `studentIds[]`, schedule; board mode, hidden ids | multikey on the id arrays |
| `tags` | subject, topic, subtopic with `path[]` | `{schoolId, path}` rolls up any level |
| `content`, `assessments` | lessons; homework and exams with embedded questions and review status | `{schoolId, tagIds}`; text index |
| `submissions` | one attempt: answers, marks, `markVersion`, GridFS id | `{schoolId, studentId, assessmentId}` |
| `evidence`, `progress`, `focusPoints` | append-only events (`L: 1.7`); read model per student and node; focus cards | unique `{submissionId, subtopicId, markVersion}`; `{schoolId, studentId, nodeId}` |
| `ledger` | XP and stars | unique `{schoolId, studentId, sourceType, sourceId}`; `{schoolId, classId, createdAt}` |
| `notifications`, `audit` | inbox rows; staff views and overrides | `{schoolId, userId, createdAt}` |
| `quran` | global, read-only, by surah and ayah; no `schoolId` | `{surah, ayah}` |

### 4.3 Pub/Sub emulator and worker
- **Start**: keep the owner's `cloud-sdk` image: `gcloud beta emulators pubsub start --host-port=0.0.0.0:8432 --data-dir=/opt/data` (`O: compose-infrastructure.yml`, [S11]).
- **Topics and subscriptions** are created by the sender and receiver constructors, tolerating `AlreadyExists` (`O: MessageHandlers.cs`), so no init container. The API's sender creates the subscription too, so nothing is lost if the worker starts late.
- **.NET client**: it ignores `PUBSUB_EMULATOR_HOST` unless told. Use `EmulatorDetection` or the explicit endpoint with insecure credentials, as the owner does [S12].
- **Worker**: one background task per event, unary `Pull` of one message, acknowledge after success. A throw means redelivery after 60 s; with no dead-letter policy a poison message loops forever (`O: references/patterns/events-workers.md`). The emulator has no IAM or `UpdateTopic` and never expires messages [S11]. Delivery is at least once, so consumers are idempotent: evidence is keyed `submissionId:subtopicId:markVersion` and progress is replayed from it (`L: 1.7`).
- **Scheduler**: the nightly tick, weekly board reset and recording sweep run in `scheduler` mode, a loop like the owner's (`O: Program.cs`). `make tick` runs one pass.
- **Alternatives**: an in-process `Channel<T>` has no durability or separate worker; a Mongo outbox or change stream is durable but new. **Keep Pub/Sub.** Add `AddEvent<TEvent, TConsumer>()` (registers sender, receiver and handler) and have the worker start every registered consumer. That removes two silent failures in the owner's setup: a missing DI line and a missing `Program.cs` line.

### 4.4 Auth
**Recommend FusionAuth.** The kickstart and JWT check already work, so this is a copy: one tenant, one application, roles `SchoolAdmin`, `Teacher`, `Student`, and the JWT-populate lambda emitting `schoolId` and `fullName`.
- FusionAuth needs one of email, username or phone [S13], so students have a username only. Usernames are unique per tenant, so the API builds `loginId = {schoolCode}.{username}` and calls FusionAuth itself, as the owner's `/auth/login` does (`O: App/Features/v1/Auth/Login.cs`; its validator demands an email address and needs swapping). The browser never talks to FusionAuth.
- **PIN sign-in** (`D: section 7`): a 4-digit PIN, or three pictures stored as digits for ages 5 to 7. The API derives a long password, `HMAC-SHA256(serverSecret, userId + pin)`, before calling FusionAuth, so its length rules never see the PIN and a database leak alone reveals nothing. Lockout after five wrong tries lives in the API (a Mongo counter with expiry). The teacher resets with a new PIN, shown once.
- Kickstart creates one demo school with admin, teacher and student. `seed` adds the cohort through the import API [S13] with the same derivation. Access-token lifetime: 12 hours for the demo.

**ASP.NET Core Identity plus JWT** drops two containers (about 1.5 GB RAM, estimate) but needs a Mongo user store (community package, .NET 10 support not confirmed) or a hand-rolled hasher, user collection and issuer (about 150 lines). **Checkpoint:** if username-and-PIN login does not return a JWT with `schoolId` and a role by midday on day 1, switch to the hand-rolled issuer behind the same `IAuthProvider`.

### 4.5 Notifications
The owner's pipeline: a `NotificationComposer` builds the notice; the caller's private `Tell…` method publishes `NotificationRaised`; the worker resolves recipients, drops the actor and opt-outs, then sends in-app and SMS through Novu and Web Push through its own VAPID sender. Email goes separately through `IMailer` to Mailpit locally (`O: references/patterns/notifications.md`). Self-hosted Novu adds api, worker, ws, dashboard and bootstrap containers, its own MongoDB and Redis, with `@novu/react`'s `<Inbox/>` in the browser (`O: compose-notifications.yml`).

**Recommend:** keep the composer and the event, skip Novu. Insert a `notifications` document and push it over SignalR to the `user:{id}` group, with unread-count and mark-read endpoints. Mailpit covers teacher invites. The domain report keeps the student app silent by default, with push off under 13 unless the teacher enables it (`D: section 7`), so Web Push is the last ticket, if any. This saves five containers, Redis and a bootstrap script that rewrites `.env`.

### 4.6 Live leaderboard
SignalR hub in the API at `/hubs/live`; the JWT travels as `access_token` because browsers cannot set WebSocket headers. On connect the server joins the connection to `school:{id}:class:{id}` and `user:{id}` groups from the claims and the roster, never from client input. The worker is another process, so it calls `POST /internal/live` on the API with a shared key, and the API forwards to `IHubContext`. A failed call is logged and ignored; clients refetch on reconnect. Alternatives: a Redis backplane (adds Redis), a second Pub/Sub subscription read by the API, or a Mongo change stream (any writer, even `seed`, would animate the board; needs resume handling). SSE loses groups and cannot send an Authorization header. The class screen polls every 15 s (`L: 2.8`).

### 4.7 Frontend

| Option | For | Against |
|---|---|---|
| **(a) One Vite app, two route trees** | One dev server, build, proxy and manifest. No gateway whitelist. No SSR needed behind a login | Teacher and student code share a bundle (lazy routes fix it) |
| (b) Next.js teachers plus Vite student PWA, shared lib | The owner's known pattern | Two servers; synced `_lib` copy, since workspaces failed in the owner's tests (`O: frontend/CLAUDE.md`); whitelist chore; about half a day more |
| (c) One Next.js app plus PWA plugin | One framework | `@serwist/next` 9.6.0 is maintained, but Turbopack support is not confirmed; every page is `"use client"` anyway |

**Pick (a).** Routes `/login`, `/student/*`, `/teacher/*`, each lazy with its own shell; a lint rule forbids importing across `student/` and `teacher/`, and both may import `shared/`. Student shell: `viewport-fit=cover`, `dvh` units, 44 px targets, `apple-touch-icon`, manifest `start_url: /student`. Use `injectManifest` only if Web Push is built (the owner found `generateSW` cannot emit push handlers, `O: frontend/pwa/vite.config.ts`). Recitation uses `MediaRecorder`. Animation: Motion `layout` for rank glide, canvas-confetti for bursts, `reducedMotion="user"` (`L: 2.8`), never over Quran text (`D: section 5`). Heatmap: a hand-built CSS grid whose cells are buttons showing the number, not colour alone; Recharts for line and radar; `@nivo/heatmap` 0.99.0 and ECharts 6.1.0 as fallbacks. Arabic (`D: section 6`): self-hosted Amiri and Noto Naskh Arabic from `@fontsource` (5.3.0), `lang="ar" dir="rtl"` per Arabic span, logical utilities (`ms-`, `me-`, `text-start`).

### 4.8 Contracts
`FastEndpoints.OpenApi` serves `/openapi/v1.json` after `.OpenApiDocument()` and `MapOpenApi()`; `dotnet run --export-openapi-docs true` writes it to disk [S3]. Operation ids default to the class's full name, so set `Endpoints.ShortNames = true` and give every endpoint class a unique verb-plus-noun name (`CreateHomework`), or use `WithName` [S3]. The owner's `Create`, `List`, `Get` would collide.

Routes live under `/api/v1` in every mode: the Vite proxy needs no rewrite, and the demo build serves the SPA from the API container on one origin. `make client` fetches the spec from the running API and runs `openapi-typescript` into `src/api/schema.d.ts`; the app calls it through `openapi-fetch` and `openapi-react-query`. Commit both files; on a conflict, regenerate. Orval (8.49.0, Node 22.18 or later) and Kiota (`FastEndpoints.OpenApi.Kiota`) generate more code than agents should review. **Day-1 rule:** the backend developer lands DTOs and stub endpoints returning fixtures in the first half-day, so both frontends build on real types.

### 4.9 Local tooling
Host ports are offset from the owner's other stack so both can run on one laptop.

| Service | Image | Host port |
|---|---|---|
| `mongo` | `mongo:8.0.38`, named volume | 27017 |
| `pubsub` | owner's `cloud-sdk` image | 8532 |
| `authdb`, `fusionauth` | `mysql:8.0`; build of `auth/` on `fusionauth-app:1.61.1` | none; 9111 |
| `mailpit` | `axllent/mailpit:v1.34` | 8125 UI, 1125 SMTP |
| `api`, `worker`, `scheduler`, `seed` (profile `app`) | `backend/Dockerfile` on `aspnet:10.0.15` | api 8101 |
| web | Vite on the host | 5173 |

- **Makefile**: `doctor` (versions, free ports, Docker memory), `prefetch`, `up`, `down`, `reset`, `dev`, `seed`, `tick`, `client`, `check`, `demo`, `mongosh`.
- **Run mode**: `make dev` starts infra, then `dotnet watch` for api, worker and scheduler plus Vite, through `concurrently`. `make demo` builds the web app and serves it from the API container.
- **Seed** is a mode of the backend image: idempotent, deterministic ids, eight weeks of fictional history so heatmap and boards are not empty, two schools to prove isolation, Quran text from the verified file only (`D: section 5`). `simulate` posts submissions every few seconds so the board moves during the demo.
- **Mongo GUI**: Compass; the mongo-express image was last published on 21 November 2024 [S6]. **PDFs**: not in the base stack; add the owner's Gotenberg if reports are in scope. **Memory**: about 3 to 4 GB (estimate). Seq is off unless asked for.

## 5. Repository layout

```
<repo>/
  CLAUDE.md  README.md  Makefile  compose.yml  compose-infrastructure.yml
  .env.template  global.json  Directory.Packages.props  .nvmrc
  .claude/settings.json  .claude/skills/<repo>-skill/{SKILL.md, references/}
  auth/        Dockerfile, kickstart.json
  backend/     Backend.sln  Dockerfile
    App/            Program.cs (modes), Features/v1/{Area}/{VerbNoun}.cs, Live/
    Services/       Data/Models, Events/{EventName}.cs, Learning/ (pure engine), Auth/
    Infrastructure/ Mongo/, Messaging/, Auth/, Mailer
    Tests/          LearningEngineTests, ArchitectureTests
  frontend/    package.json  vite.config.ts
    src/  shared/  student/  teacher/  api/{openapi.json, schema.d.ts}
  seed/  docs/  scripts/ (doctor, prefetch, lan-https)
```

## 6. Backend patterns for MongoDB

**Tenant rule.** Every repository method takes `SchoolId` first and composes `{ schoolId, ...filter }`; none returns the raw collection. Aggregations live in per-entity repositories whose pipelines start with `$match` on `schoolId`. One role-aware step, `Scope`, narrows visibility: a student reaches own records (a client-sent `studentId` is ignored), a teacher the classes they teach, the head the school; staff views of a child append an `audit` document (`D: section 7`). Tenancy never uses `UserId`. Global data such as `quran` has no `schoolId` and sits behind a read-only `IReferenceRepo<T>`, the owner's admin-entity idea.

```csharp
public interface ISchoolRepo<T> where T : ISchoolEntity
{
    Task<T?> TryGet(SchoolId schoolId, EntityId id);
    Task<List<T>> List(SchoolId schoolId, FilterDefinition<T> where, int limit);
    Task Insert(T entity);
    Task<T?> Change(SchoolId schoolId, EntityId id, Action<T> modifier);
}
```

`Change` reads, applies the modifier (the write allowlist, as in the owner's `GetForUpdate`), then replaces on `{_id, schoolId, version}`, retrying on a clash. Entities are plain classes with `Id`, `SchoolId`, `CreatedAt`, `LastUpdated`, `Version`; enums store as strings.

```csharp
[HttpPost("/homework/create")]
[Authorize(Roles = Roles.Teacher)]
[Group<Api>]
public class CreateHomework : Endpoint<CreateHomeworkRequest, HomeworkView>
{
    public override async Task HandleAsync(CreateHomeworkRequest req, CancellationToken ct)
    {
        var user = AuthHelper.GetContextUser(ContextAccessor);
        var schoolClass = await ClassRepo.TryGet(user.SchoolId, req.ClassId);
        if (schoolClass == null) { await SendNotFoundAsync(ct); return; }
        var homework = HomeworkFactory.From(req, user, schoolClass);
        await HomeworkRepo.Insert(homework);
        await TellTheClassHomeworkWasAssigned(homework);
        await SendAsync(HomeworkView.From(homework), StatusCodes.Status201Created, ct);
    }
}
```

The event and its consumer share one file under `Services/Events/`, registered with `services.AddEvent<SubmissionMarked.Event, SubmissionMarked.Consumer>()`.

```csharp
public override async Task HandleAsync(Event e)
{
    var submission = await Submissions.TryGet(e.SchoolId, e.SubmissionId);
    if (submission == null) { Log.Information("SubmissionMarkedWithoutSubmission", new { e.SchoolId, e.SubmissionId }); return; }
    await Evidence.AppendIfAbsent(EvidenceEvents.From(submission));
    var events = await Evidence.ListForStudent(e.SchoolId, submission.StudentId);
    await Progress.Save(LearningEngine.Replay(events));
    await TellTheClassTheBoardMoved(submission);
}
```

The append is idempotent on its unique key and progress is a replay of all evidence, so a redelivery changes nothing. Publishing stays in a private `Tell…` method with try and catch, so a Pub/Sub outage never fails a saved write. `LearningEngine` is a static class with no I/O.

## 7. What CLAUDE.md and the project skill must say

**CLAUDE.md** (short; the owner's style carries over):
1. The product, the stack, "local only, no AI features". Read first: spec, tickets, the skill.
2. The tenancy rule above; override server-controlled fields on create.
3. Style: no comments, plain loops over clever LINQ, names read as English, one constructor per class, no `_ =>` arm on enum switches (CS8509 is an error), signature on one line.
4. Endpoints: attributes only, unique `VerbNoun` names, DTOs not entities, `[Authorize]` on every endpoint, one validator per request type.
5. Events: `AddEvent`, idempotent consumers, publish after the write.
6. Contract: after an endpoint change run `make client` and commit the generated files; never edit them.
7. Frontend: import rules, generated client only, Tailwind tokens, `lucide-react`, 44 px targets, UK English, no CDN assets, logical CSS.
8. **Content safety**: agents never write Qur'an verses, hadith, rulings or translations from memory. Quran text loads from the verified file by surah and ayah (`D: sections 5 and 6`). Other religious text comes only from files the owner supplies in `seed/content/`, otherwise marked placeholders. Fictional pupils only, no photos or faces.
9. Before commit: `make check` (build, tests, `tsc`, lint). Stay inside the ticket's file list. Commit a `.claude/settings.json` allowlist (`dotnet`, `npm`, `make`, `docker compose`) so agents do not stall on prompts.

**Skill** (`SKILL.md` as a router, "load at most two references"): `architecture.md`, `entity-mongo.md`, `endpoints.md`, `events-workers.md`, `auth-tenancy.md`, `frontend.md`, `local-dev.md`, `traps.md`, each under about 150 lines. **Architecture tests** (about 40 lines) fail the build when a public repository method lacks `SchoolId` first, a handler is not registered, or an endpoint has no authorisation attribute.

## 8. Risks for three developers in three days

| Risk | Mitigation |
|---|---|
| FusionAuth set-up eats day 1 | Copy the owner's `auth/`, pin 1.61.1; midday checkpoint with the hand-rolled issuer as Plan B; `make auth-reset` |
| Emulator quirks, poison messages | Owner's proven constructor code; idempotent consumers; Plan B is an in-memory transport behind `IMessageSender<T>`, chosen by one env var |
| **Phone demo needs HTTPS.** Service workers need a secure context, `localhost` exempt [S15]; the microphone does too (my knowledge of MDN, not re-read); iOS Web Push needs an installed Home Screen app, 16.4 or later, after a user tap [S14] | Decide in question 2. LAN: mkcert certificate trusted on the phone, served by Vite. Android over USB: `adb reverse`. Last resort: a tunnel. Keep a recorded video. Store each recording's MIME type and test playback on the teacher's browser (formats differ by browser, not confirmed) |
| Merge conflicts between agents | Feature folders per developer; regenerate generated files; scanning instead of one DI chain; small pull requests; rebase twice a day |
| New majors a few weeks old (FastEndpoints 9, Vite 8, react-router 8, TypeScript 7) | Lockfiles; pin TypeScript; fall back to FastEndpoints 8.3.0 on the same .NET |
| Wrong toolchain on laptops | `make doctor` and `.nvmrc` on day 0. Use xunit 2.x: xUnit v3 on the .NET 10 SDK may need a `global.json` runner setting [S2] |
| Venue Wi-Fi | `make prefetch` the night before: images, the FusionAuth build (it downloads a MySQL driver from Maven), NuGet and npm caches |

Day-0 smoke tests double as the first tickets: Mongo transaction via `directConnection` from the host; id round trip; Pub/Sub publish and receive; username-and-PIN login with a `schoolId` claim; `Europe/London` lookup inside the container (weekly boards run in school time, `L: 2.6`); spec export, TypeScript generation and one typed call (operation ids and enum shapes are the usual breakage); SignalR through the Vite proxy; PWA install and a recording on Android and iOS over HTTPS.

## 9. Questions for the owner

1. **Novu or the pattern only?** I recommend the pattern only. Novu as in the owner's stack adds five containers and Redis.
2. **Demo device.** Laptop browser only, a real phone on the LAN with a trusted local certificate (recommended), or a phone through a public tunnel. This decides the HTTPS ticket, whether recitation recording is demoed on a phone, and the iOS install hint.
3. **Frontend shape.** One Vite app with two route trees (recommended), the owner's two-app pattern, or one Next.js app.
4. **Auth.** FusionAuth with the day-1 checkpoint (recommended) or a hand-rolled JWT from the start.

## 10. Not confirmed

- Transactions through `directConnection=true` on a single-node replica set.
- The driver 3 Guid default: an article and a ticket say "Unspecified" [S9]; strings avoid it.
- FusionAuth per-tenant username uniqueness and its own failed-login lockout (my understanding; the pages I could read are silent). The plan builds the lockout in the API.
- A maintained ASP.NET Identity store for MongoDB on .NET 10; `@serwist/next` under Next 16 with Turbopack.
- FastEndpoints 9 and scoped services in endpoints: its notes mention scope validation without naming endpoints [S2].
- Time-zone data inside the `aspnet` image; `MediaRecorder` formats per browser; RAM figures (estimates).

## 11. Sources

- [S1] .NET support policy: https://dotnet.microsoft.com/en-us/platform/support/policy/dotnet-core
- [S2] FastEndpoints releases, read through https://api.github.com/repos/FastEndpoints/FastEndpoints/releases (also https://github.com/FastEndpoints/FastEndpoints/releases)
- [S3] FastEndpoints OpenAPI documents: https://fast-endpoints.com/docs/openapi-documents
- [S4] NuGet registry, `https://api.nuget.org/v3-flatcontainer/{id}/index.json` (package pages: https://www.nuget.org/packages/FastEndpoints, https://www.nuget.org/packages/MongoDB.Driver, https://www.nuget.org/packages/Google.Cloud.PubSub.V1)
- [S5] npm registry, `https://registry.npmjs.org/{package}`
- [S6] Docker Hub tags `https://hub.docker.com/v2/repositories/{repo}/tags`; MCR tags https://mcr.microsoft.com/v2/dotnet/aspnet/tags/list
- [S7] MongoDB Search for Community Edition GA: https://www.mongodb.com/products/updates/now-ga-mongodb-search-and-vector-search-for-community-edition/
- [S8] Text index restrictions: https://www.mongodb.com/docs/manual/core/indexes/index-types/index-text/text-index-restrictions/
- [S9] C# driver v3 upgrade: https://www.mongodb.com/docs/drivers/csharp/current/reference/upgrade/v3/ and https://mongodb.com/developer/languages/csharp/new-version-3-driver-whats-new
- [S10] Local replica set guides: https://dev.to/asimmon/the-only-local-mongodb-replica-set-with-docker-compose-guide-youll-ever-need-dao and https://mongodb.com/community/forums/t/local-replica-set-on-docker-compose/135106
- [S11] Pub/Sub emulator: https://docs.cloud.google.com/pubsub/docs/emulator
- [S12] .NET emulator support: https://docs.cloud.google.com/dotnet/docs/reference/help/emulators
- [S13] FusionAuth: https://fusionauth.io/docs/v1/tech/apis/users, https://fusionauth.io/docs/get-started/download-and-install/development/kickstart, https://fusionauth.io/docs/apis/users/import
- [S14] WebKit, Web Push on iOS: https://webkit.org/blog/13878/web-push-for-web-apps-on-ios-and-ipados/
- [S15] MDN, service workers: https://developer.mozilla.org/en-US/docs/Web/API/Service_Worker_API/Using_Service_Workers
