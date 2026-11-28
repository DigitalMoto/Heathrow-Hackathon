# Stack and repository shape

Updated 28 November 2026. The build uses **Next.js for the UI and the API**, and **Supabase for Postgres, Storage and Auth**. The 27 November research recommended .NET 10, FastEndpoints, MongoDB, Vite and FusionAuth. That recommendation is replaced. The Pub/Sub emulator, Mailpit and the event-and-worker pattern stay.

Local only, for a three-day, three-developer build. Nothing here deploys to a cloud project.

## 1. Recommendation in short

- **One Next.js app** (App Router). Route Handlers under `app/api/v1` are the API. The `/student` and `/teacher` areas are the UI. Shared TypeScript types, no generated client.
- **Supabase local** for Postgres, Auth, Storage and Studio. The server uses the publishable key for password sign-in and the secret key for admin and table access. The browser never talks to Supabase and never holds either key.
- **Recordings** go to a Storage bucket named `recordings`. A `recordings` table holds the metadata the app queries.
- **Search** is Postgres full text (`tsvector` plus a GIN index), always filtered by `school_id`.
- **Pub/Sub emulator and a Node worker stay.** `scripts/worker.ts`, `scripts/scheduler.ts` and `scripts/seed.ts` share `lib/` with the app.
- **Live updates** are Server-Sent Events from the Next.js process (`GET /api/v1/live`). The worker posts to `POST /internal/live`. SignalR goes, because there is no .NET host.
- **Supabase Auth** issues every session. Staff sign in with email and password. Students sign in with school code, username and a teacher-set 4-digit PIN. There is no second issuer.
- **Notifications:** keep the event, drop Novu. In-app rows in Supabase, pushed over the live stream. Mailpit for staff email. Web Push last.
- **Infra in Docker, the Next.js app on the host** for hot reload. `make demo` runs the production build in a container.

## 2. What changed, what stayed

| Stays | Changes |
|---|---|
| Tenancy: every query filters by school first | MongoDB collections become Postgres tables. Embedded children that never live alone are `jsonb` |
| PIN login, lockout on the student row, one role per user | GridFS becomes Supabase Storage. FusionAuth becomes Supabase Auth |
| Pub/Sub, idempotent consumers, publish after the write | The .NET binary and its four modes become Next.js plus three Node scripts |
| Mailpit for staff email | Vite, react-router and the OpenAPI client become the App Router and shared types |
| One student area and one teacher area, one PWA manifest | SignalR becomes Server-Sent Events on the API |
| Docker Compose for Pub/Sub and Mailpit | Postgres, Auth and Storage come from `supabase start` |

## 3. Versions to pin

Pins already checked on 27 November 2026 stay where the package is still in the build. Supabase is pinned by the lockfile on day 0. Do not float `latest`.

| Item | Pick | Note |
|---|---|---|
| Node | 22.22 or later | `.nvmrc` |
| Next.js | 16.4.6 | App Router. UI and Route Handlers |
| React | 19.3.1 | |
| Tailwind CSS | 4.3.5 | |
| TanStack Query | 5.108.4 | |
| TypeScript | `~5.9.3` | |
| Motion, canvas-confetti, Recharts | 14.14.0, 1.9.4, 3.11.2 | `import from "motion/react"` |
| PWA | `@serwist/next` 9.6.0 | Production build only. If Turbopack cannot emit the worker, that build uses webpack |
| Supabase | CLI local stack, `@supabase/supabase-js` | Server only. Publishable key for sign-in, secret key for admin and tables. Pin both in the lockfile |
| Validation | Zod | One schema per request type |
| Pub/Sub | `@google-cloud/pubsub`, emulator | The Node client honours `PUBSUB_EMULATOR_HOST` |
| Mailpit | `axllent/mailpit:v1.34` | Auth SMTP points here |

## 4. Decisions by area

### 4.1 Next.js

One process serves the pages and `/api/v1`. There is no second API origin in development, so there is no proxy and no CORS setup. Route files are `app/api/v1/{area}/{action}/route.ts`. Each file exports a unique `name` (`CreateAssignment`, `HandInSubmission`) and the roles that may call it. Request and response types live in `lib/api/types.ts` and are imported by the route and by the UI. A request type has no `schoolId`.

`worker`, `scheduler` and `seed` are Node scripts (`tsx`) so a long loop does not live inside a Route Handler. They import the same repositories and rule modules.

### 4.2 Supabase

- **Local:** `supabase start` (Postgres, Auth, Storage, Studio, Realtime). The app does not use Realtime. Live nudges are Server-Sent Events, so a seed write cannot move a board by itself.
- **Access:** Route Handlers, the worker, the scheduler and the seed use `SUPABASE_URL` and `SUPABASE_SECRET_KEY` for tables. Sign-in uses `SUPABASE_PUBLISHABLE_KEY` on the server. The secret key bypasses row security, so the repository is the guard: every method takes `schoolId` first and adds it to the filter. Neither key is shipped to the browser. Row security is still enabled, with no policies for `anon` or `authenticated`, so a leaked key cannot read rows.
- **Names:** Postgres columns are snake_case (`school_id`). The TypeScript types keep the camelCase names in the data-model spec. The repository maps between them.
- **Ids:** `id` is a `uuid` primary key, sent as a lowercase hyphenated string. Staff and student ids are the Supabase Auth user id. `quran_ayahs.id` is the text `"{surah}:{ayah}"`.
- **Embedded children** (class sessions, submission items, and the other objects the data model embeds) are `jsonb`. Everything else is its own table.
- **Writes:** `change` updates `where id = $1 and school_id = $2 and version = $3` and retries when no row matches. Unique constraints give the idempotent writes (evidence, notifications, scheduler locks).
- **Search:** a generated `tsvector` on the question title and body, GIN index, query always includes `school_id`. No separate search container.
- **Audio:** the file goes to Storage bucket `recordings`. The `recordings` row holds `school_id`, `class_id`, `student_id` and `expires_at`. Playback is still an authenticated Next.js route that streams the object with range requests. The nightly tick deletes objects past `expires_at`.

### 4.3 Pub/Sub and the worker

Topics and subscriptions are created by the sender and receiver, tolerating `AlreadyExists`. The Node client uses `PUBSUB_EMULATOR_HOST`. One `registerEvent` call per consumer registers the sender, the receiver and the handler, and the worker starts a loop for each. Delivery is at least once. Consumers are idempotent. `TRANSPORT=memory` swaps Pub/Sub for an in-process queue behind the same sender interface.

The scheduler loop wakes every minute. `make tick` and `make close-week` run one pass.

### 4.4 Auth

Supabase Auth, started by `supabase start`. Role, `schoolId` and `fullName` are `app_metadata`. The browser never talks to Auth. The Route Handler calls it.

Staff use `signInWithPassword`. Invites use `auth.admin.inviteUserByEmail`, and Auth SMTP points at Mailpit. Students have no email, so the API stores `{schoolCode}.{username}@students.sabaq.local` and signs in with `Base64Url(HMAC-SHA256(PIN_SECRET, userId + ":" + pin))` as the password. Lockout after five wrong tries lives on the `students` row. `jwt_expiry` is 12 hours. There is no second issuer.

### 4.5 Notifications and live updates

Keep the composer and `NotificationRaised`. The consumer inserts one `notifications` row per user, unique on `{school_id, user_id, dedupe_key}`, then posts the nudge. Mailpit sends staff invites and PIN reset notices. Students get no email.

Live updates: `GET /api/v1/live` holds a Server-Sent Events stream. The server joins the connection to `user:{userId}`, `school:{schoolId}` and `school:{schoolId}:class:{classId}` from the claims and the roster. The client cannot pick a group. A message is a nudge (`NotificationPushed` or `BoardChanged`) and carries ids, not other students' rows. The client refetches through the API. The worker calls `POST /internal/live` with `INTERNAL_API_KEY`. A failed call is logged. Clients refetch on reconnect. The class screen also polls every 15 seconds.

### 4.6 Frontend

Routes `/`, `/login`, `/accept-invite`, `/student/login`, `/student/*`, `/teacher/*`. Student and teacher pages are loaded as separate route groups. An ESLint rule forbids importing across `app/student` and `app/teacher`. Both may import `lib/` and `components/shared`.

The UI calls a small typed `api` helper (Bearer token from `localStorage`, clear it on 401) through TanStack Query. It imports the same request and response types the Route Handlers use.

PWA: `@serwist/next` in the production build, `start_url: /student`, scope `/student/`. The worker precaches the shell only. `/api` and `/internal` are never cached. The worker is off in `next dev`. Phone tests use `make preview` or `make demo`.

Arabic, motion, the heatmap and the 44 px targets are unchanged from the product spec. Fonts stay self-hosted.

### 4.7 Local tooling

| Service | How it runs | Host port |
|---|---|---|
| Supabase | `supabase start` | API 54321, Postgres 54322, Studio 54323 (CLI defaults) |
| `pubsub` | Cloud SDK emulator image | 8532 |
| `mailpit` | `axllent/mailpit:v1.34` | 8125 UI, 1125 SMTP |
| web | `next dev` on the host, or the app image for `make demo` | 3000 |

`make dev` starts Compose and Supabase, then `next dev`, the worker and the scheduler. `make demo` builds the app and serves it over HTTPS. `make psql` opens the local database. `make seed` runs the seed script.

## 5. Repository layout

```
sabaq/
  CLAUDE.md  README.md  Makefile  compose.yml  .env.example  .nvmrc
  app/
    api/v1/{area}/{action}/route.ts
    login/  accept-invite/  student/  teacher/
  components/shared/
  lib/
    api/types.ts
    db/                 supabase client, repos, mapping
    events/
    learning/           pure engine
    gamification/
    auth/
    notifications/
    config/             model.config.json, gamification.config.json, achievements.json
  scripts/              worker.ts, scheduler.ts, seed.ts
  supabase/migrations/   supabase/config.toml
  seed/content/  seed/quran/
  spec/  tickets/  research/  product-overview/
```

Lane A owns `lib/`, `scripts/`, `supabase/` and `compose.yml`. Lane B owns `app/teacher` and the teacher route handlers. Lane C owns `app/student` and the student route handlers.

## 6. Risks

| Risk | Mitigation |
|---|---|
| Student sign-in needs an email Auth will accept | Synthetic `@students.sabaq.local` address. The derived password is what Auth stores |
| Supabase local is heavy, or the CLI is missing | `make doctor` checks the CLI and Docker memory. `make prefetch` the night before |
| `@serwist/next` and Turbopack disagree | Production PWA build uses webpack if it must. Dev leaves the worker off |
| Phone demo needs HTTPS | mkcert, `next dev` on 3000 with the LAN certificate. `adb reverse` as fallback. Keep a recorded video |
| A publish fails after a saved write | The nightly tick republishes a returned submission whose evidence version is behind its mark version |
| Service role bypasses row security | Repositories take `schoolId` first. Architecture tests fail the build on a leak. Anon has no policies |

## 7. Not in this stack

.NET, FastEndpoints, Vite, react-router, MongoDB, GridFS, SignalR, a generated OpenAPI client, Elasticsearch, Redis, Novu, FusionAuth. Supabase Auth issues the login token.
