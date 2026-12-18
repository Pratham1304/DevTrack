# DevTrack

A multi-workspace project and issue tracker built with the MERN stack (MongoDB, Express, React, Node.js). Teams create workspaces, invite registered users with role-based access, organise work into projects, and track issues on a Kanban board with comments, activity history and in-app notifications.

> Built as a Software Developer Intern practical assessment. Everything in this document was checked against the source code; the [Testing and Verification](#13-testing-and-verification) section states exactly what was and was not verified.

## Table of Contents

1. [Project Title and Overview](#1-project-title-and-overview)
2. [Screenshots](#2-screenshots)
3. [Key Features](#3-key-features)
4. [Technology Stack](#4-technology-stack)
5. [Application Architecture](#5-application-architecture)
6. [Database Design](#6-database-design)
7. [Prerequisites](#7-prerequisites)
8. [Installation and Setup](#8-installation-and-setup)
9. [Environment Variables](#9-environment-variables)
10. [Running the Application](#10-running-the-application)
11. [Demo Data and Demo Credentials](#11-demo-data-and-demo-credentials)
12. [API Documentation](#12-api-documentation)
13. [Testing and Verification](#13-testing-and-verification)
14. [Security Considerations](#14-security-considerations)
15. [Known Limitations](#15-known-limitations)
16. [AI-Assisted Development Experience](#16-ai-assisted-development-experience)
17. [AI-Assisted Development & CodeZero Activities](#17-ai-assisted-development--codezero-activities)
18. [Future Improvements](#18-future-improvements)

---

## 1. Project Title and Overview

**DevTrack** lets a team manage software work in one place:

- A user registers, signs in and creates one or more **workspaces** (the owner role is assigned to the creator).
- Owners and admins add other *already registered* users to the workspace and manage roles.
- Work is organised into **projects** (each with a 2–6 letter key such as `ECOM`) containing **issues** with generated codes like `ECOM-12`.
- Issues move across a Kanban **board**, can be assigned, commented on, searched and filtered, and every change feeds an **activity** log and **notifications** for the people involved.

The repository has two independent packages: `client/` (React single-page app) and `server/` (REST API). Neither is deployed anywhere; this README does not link to a live deployment.

## 2. Screenshots

The screenshots were captured in headless Chromium running the real client code against an in-memory stand-in for the API with sample data (the stand-in is not part of the repository). They show the UI, not output from a live database.

| | |
|---|---|
| **Login**<br>![Login](docs/screenshots/auth-login-desktop.png) | **Registration (duplicate email error)**<br>![Register](docs/screenshots/auth-register-duplicate.png) |
| **Dashboard**<br>![Dashboard](docs/screenshots/desktop-dashboard.png) | **Projects**<br>![Projects](docs/screenshots/desktop-projects.png) |
| **Project detail**<br>![Project detail](docs/screenshots/desktop-project-p1.png) | **Kanban board (after drag)**<br>![Board](docs/screenshots/desktop-board-after-drag.png) |
| **Issue modal**<br>![Issue](docs/screenshots/desktop-issue-modal.png) | **Team**<br>![Team](docs/screenshots/desktop-team.png) |
| **Notifications**<br>![Notifications](docs/screenshots/desktop-notifications.png) | **Settings**<br>![Settings](docs/screenshots/desktop-settings.png) |

## 3. Key Features

**Authentication and sessions**
- Register, sign in, sign out, change password.
- Short-lived access token (15 min) held in memory only; refresh token in an HttpOnly cookie, rotated on every refresh, with reuse detection that revokes the whole token family.
- Logout and password change invalidate sessions immediately on the server.

**Workspaces and roles**
- Multiple workspaces per user; roles `owner`, `admin`, `member`.
- Owners/admins can rename the workspace, add members by email, change roles and remove members. The owner can be neither demoted nor removed.

**Projects**
- Create, edit, archive/unarchive and delete (owner/admin). Fields: name, unique-per-workspace key, description, status, priority, start and due dates.
- Archived projects cannot receive new issues and are excluded from issue search.

**Issues**
- Any member can create and edit issues: title, description, type, status, priority, assignee, due date.
- Server-side search by title or code, filters (status, priority, type, assignee, project), sort (created, due date, priority) and pagination.
- Delete is owner/admin only.

**Board, collaboration, dashboard**
- Kanban board with drag-and-drop between the five statuses.
- Comments on issues (only the author can edit or delete their own).
- Activity history and in-app notifications (the client polls every 30 seconds; no WebSockets).
- Dashboard with counts, "My issues" view, team page, settings page.

**Interface**
- Responsive layout (desktop, tablet, mobile drawer), inline form validation, toasts, confirmation dialogs, and a sign-in prompt when a session expires. Hash-based navigation (`#dashboard`, `#projects`, `#board`, ...), no router library.

## 4. Technology Stack

| Layer | Technology |
|---|---|
| Client | React 19, Vite 8, `lucide-react` icons, plain CSS (design tokens in `client/src/index.css`), oxlint |
| Server | Node.js ≥ 20, Express 5, Mongoose 9 |
| Database | MongoDB (MongoDB Atlas or a local instance) |
| Validation | zod 4 |
| Auth / security | jsonwebtoken (HS256), bcryptjs, helmet, cors, express-rate-limit, custom input sanitiser |
| Logging | pino, pino-http (pino-pretty in development) |
| Testing | vitest 5, supertest, mongodb-memory-server |

## 5. Application Architecture

```
DevTrack/
├── client/                 React SPA (Vite)
│   └── src/
│       ├── App.jsx         API client, auth/session handling, routing, state
│       ├── Shell.jsx       Sidebar, topbar, mobile drawer
│       ├── Views.jsx, Panels.jsx, Collab.jsx, IssueList.jsx, Board.jsx
│       ├── ui.jsx          Shared components (fields, modals, toasts)
│       └── index.css       Design system
├── server/
│   ├── app.js / server.js  Express app / process entry point
│   ├── routes/             auth, core (workspaces, members, projects, issues), search, collab (comments, activity, notifications)
│   ├── models/             Mongoose schemas
│   ├── middleware/         requireAuth, member(roles), validate, sanitize, rate limiter, error handler
│   ├── services/log.js     Writes activity entries and creates notifications
│   ├── scripts/            Demo-data seed (seed-demo.js, demo-data.js)
│   └── tests/              unit/ and integration/
└── docs/screenshots/
```

**Request flow.** The client calls the REST API at `VITE_API_URL` (default `http://localhost:5000/api`). Every workspace route passes through `requireAuth` (verifies the JWT and that its session family is still active) and `member(...roles)` (loads the workspace only if the caller belongs to it, otherwise responds 404, then checks the role). Request bodies and queries are validated with zod before reaching the handlers.

**Response envelope.**
```json
{ "success": true, "message": "optional", "data": {}, "meta": {} }
{ "success": false, "error": { "code": "VALIDATION_ERROR", "message": "…", "details": [] } }
```

**Client session handling.** The access token lives in memory. On a 401 the client refreshes through the cookie (single-flight, guarded with `navigator.locks`) and retries once; identical in-flight write requests are de-duplicated.

## 6. Database Design

Collections (Mongoose models in `server/models/`):

| Collection | Key fields | Notes |
|---|---|---|
| `users` | `name`, `email` (unique), `password` (bcrypt hash, `select: false`) | Password never serialised |
| `refreshtokens` | `user`, `hash` (unique, SHA-256 of token), `family`, `expiresAt`, `revokedAt` | TTL index on `expiresAt` |
| `workspaces` | `name`, `members: [{ user, role }]` | Roles: `owner`, `admin`, `member` |
| `projects` | `workspace`, `name`, `key`, `description`, `status`, `priority`, `startDate`, `dueDate`, `archivedAt`, `seq` | Unique `{workspace, key}`; `seq` generates issue numbers |
| `issues` | `workspace`, `project`, `code` (`KEY-n`), `title`, `description`, `type`, `status`, `priority`, `dueDate`, `reporter`, `assignee` | Indexes on workspace + createdAt / status / assignee / dueDate |
| `comments` | `workspace`, `issue`, `author`, `text` | |
| `activities` | `workspace`, `issue?`, `actor`, `message` | Index workspace + createdAt desc |
| `notifications` | `user`, `workspace`, `issue?`, `message`, `readAt` | Index user + createdAt desc |

Enumerations:

- Issue status: `Backlog`, `Todo`, `In Progress`, `In Review`, `Done`
- Issue type: `Task`, `Bug`, `Feature`, `Improvement`
- Priority: `Low`, `Medium`, `High`, `Critical`
- Project status: `Planned`, `Active`, `On Hold`, `Completed`
- Project key: 2–6 uppercase letters

Relationships: a workspace has many projects and members; a project has many issues; an issue has many comments; activities and notifications reference the workspace and (optionally) an issue.

## 7. Prerequisites

- **Node.js 20 or newer** and npm (`node -v`)
- **A MongoDB database**: a MongoDB Atlas cluster (free tier is fine) or a local MongoDB server
- **Windows PowerShell** (commands below). Git is optional.

## 8. Installation and Setup

Windows PowerShell, starting from the repository root. Run the commands one at a time if your PowerShell version does not accept `;` chaining.

```powershell
# Server (run from the repository root)
cd server
npm install
Copy-Item .env.example .env
# Now edit server\.env (see section 9)

# Client (open a second terminal at the repository root)
cd client
npm install
```

`.env` files are git-ignored. Never commit them.

## 9. Environment Variables

### `server/.env`

| Variable | Required | Default | Description |
|---|---|---|---|
| `MONGO_URI` | Yes (except tests) | – | MongoDB connection string |
| `JWT_ACCESS_SECRET` | Yes | – | Secret for signing access tokens, **at least 32 characters** |
| `CLIENT_URL` | No | `http://localhost:5173` | Allowed browser origin(s) for CORS; comma-separated, no trailing slash |
| `PORT` | No | `5000` | API port |
| `NODE_ENV` | No | `development` | `production` makes the refresh cookie `Secure` |
| `TRUST_PROXY` | No | `0` | Set to `1` behind a single reverse proxy |
| `RATE_LIMIT_MAX` | No | `300` | Max requests per IP per 15 minutes |
| `BCRYPT_ROUNDS` | No | `12` | bcrypt cost, 4–15 |
| `LOG_LEVEL` | No | – | `fatal` … `silent` |

Generate a secret:

```powershell
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

Use your own Atlas connection string with your own credentials; the placeholder in `.env.example` is not usable. If you use Atlas, allow your IP address in the cluster's network access list.

### `client` (optional)

| Variable | Default | Description |
|---|---|---|
| `VITE_API_URL` | `http://localhost:5000/api` | Base URL of the API. Set in `client/.env` if the API runs elsewhere. |

## 10. Running the Application

Use two terminals.

```powershell
# Terminal 1 – API (from server/)
cd server
npm run dev          # nodemon + pino-pretty;  or: npm start
```

```powershell
# Terminal 2 – client (from client/)
cd client
npm run dev
```

- Client: http://localhost:5173
- API: http://localhost:5000/api (health check: http://localhost:5000/api/health, reports `database: "connected"` or `"disconnected"`)

Production build of the client: `cd client; npm run build` (output in `client/dist`, git-ignored).

**Cookie note.** The refresh cookie is `SameSite=Strict` and scoped to `/api/auth`. The client and API must therefore be served from the same *site* (for example `localhost` for both, as in development).

## 11. Demo Data and Demo Credentials

An optional seed script loads a fictional company, **TechNova Solutions**: 1 workspace, 5 members, 4 projects (E-commerce Platform, CRM Dashboard, Mobile Banking App, Internal HR Portal), 38 issues, 44 comments, 135 activity entries and 127 notifications. The data lives only in `server/scripts/`, never in the frontend.

> **Demo credentials – for development and demonstration only.** Never create these accounts on a public or production system.

| Name | Email | Role |
|---|---|---|
| Amara Okafor | `amara.okafor@technova.example` | owner |
| Liam Carter | `liam.carter@technova.example` | admin |
| Priya Raman | `priya.raman@technova.example` | admin |
| Kenji Watanabe | `kenji.watanabe@technova.example` | member |
| Nadia Hussain | `nadia.hussain@technova.example` | member |

Default password for all five: `TechNova-Demo#2026` (override with the `DEMO_PASSWORD` environment variable, 8–72 characters, before seeding). The `.example` domain is reserved, so these addresses cannot belong to real people. Passwords are hashed with bcrypt by the normal `User` model hook.

**Commands** (run from `server/`):

```powershell
cd server
npm run seed:demo -- --debug-args    # shows how flags arrive; contacts no database
npm run seed:demo -- --dry-run       # preview only, writes nothing
npm run seed:demo                    # seed a local database
npm run seed:demo -- --yes           # seed a remote database such as Atlas
npm run seed:demo:remove -- --dry-run   # preview removal
npm run seed:demo:remove                # remove demo data (add -- --yes for a remote database)
```

Behaviour:

- **Additive and idempotent.** Each record is looked up first and created only if missing; existing records are never updated or deleted by seeding. Dates are relative to the first seeding and stay stable on re-runs.
- **Your data is not touched.** Demo records are recognised by the `@technova.example` domain and a workspace named "TechNova Solutions" owned by a demo user. Removal deletes only that workspace (and its projects, issues, comments, activity, notifications), then the demo users and their sessions. A same-named workspace that includes a non-demo member is skipped and reported.
- **Not public by default.** The script refuses `NODE_ENV=production` unless `--allow-production` is passed, and refuses any non-local database host unless `--yes` is passed. It prints only the database name and host, never credentials.
- **Argument pitfall.** If a flag such as `--yes` or `--dry-run` is swallowed by npm (this can happen when the bare `--` separator is lost, for example in some Windows PowerShell setups), the script detects it and aborts instead of running with the wrong options. Workarounds: `npm.cmd run seed:demo -- --yes` or `node scripts/seed-demo.js --yes`. Check with `--debug-args`.

**Verification status.** The dataset is checked by unit tests against the Mongoose schemas, and the seed logic was exercised against an offline simulation. **The seed has not been verified against a real MongoDB/Atlas database in the environment where this README was produced**, so run `--dry-run` first and confirm results yourself.

## 12. API Documentation

Base URL: `http://localhost:5000/api`. Unless noted, routes require `Authorization: Bearer <access token>`. `:ws` is a workspace id. Non-members of a workspace receive 404. Dates are ISO strings (`YYYY-MM-DD` or `null`).

### Authentication (`/auth`)

| Method | Path | Body | Result |
|---|---|---|---|
| POST | `/auth/register` | `name` (2–80), `email`, `password` (8–72) | 201 `{ user, token }` + refresh cookie |
| POST | `/auth/login` | `email`, `password` | `{ user, token }` + cookie; 401 on bad credentials |
| POST | `/auth/refresh` | – (cookie) | Rotates the token; `{ user, token }` |
| POST | `/auth/logout` | – | Revokes the session family, clears the cookie |
| POST | `/auth/password` | `current`, `password` | Revokes all sessions, returns a new session (auth required) |

### Workspaces and members

| Method | Path | Body / notes | Roles |
|---|---|---|---|
| GET | `/workspaces` | Workspaces of the caller | any user |
| POST | `/workspaces` | `name` (2–120); caller becomes owner; 201 | any user |
| PATCH | `/workspaces/:ws` | `name` | owner, admin |
| GET | `/workspaces/:ws/members` | Members with name and email | member |
| POST | `/workspaces/:ws/members` | `email`, `role` (`admin`\|`member`); 404 if the user is not registered, 409 if already a member | owner, admin |
| PATCH | `/workspaces/:ws/members/:id` | `role`; owner cannot be changed | owner, admin |
| DELETE | `/workspaces/:ws/members/:id` | Unassigns their issues; owner cannot be removed | owner, admin |

### Projects

| Method | Path | Body / notes | Roles |
|---|---|---|---|
| GET | `/workspaces/:ws/projects` | | member |
| POST | `/workspaces/:ws/projects` | `name`, `key` (`^[A-Z]{2,6}$`), `description` (≤2000), `status`, `priority`, `startDate`, `dueDate` (due ≥ start); 409 on duplicate key | owner, admin |
| PATCH | `/workspaces/:ws/projects/:id` | Any of the above plus `archived` (boolean) | owner, admin |
| DELETE | `/workspaces/:ws/projects/:id` | Also deletes its issues and their comments | owner, admin |

### Issues

| Method | Path | Body / notes | Roles |
|---|---|---|---|
| GET | `/workspaces/:ws/issues` | All issues, newest first | member |
| POST | `/workspaces/:ws/issues` | `title` (2–120), `project` (id, must be unarchived), `description` (≤5000), `type`, `status`, `priority`, `assignee` (member id or `null`), `dueDate`; code generated as `KEY-n`; 201 | member |
| PATCH | `/workspaces/:ws/issues/:id` | Any editable field; logs the change and notifies the assignee (and the reporter on status change) | member |
| DELETE | `/workspaces/:ws/issues/:id` | Also deletes comments | owner, admin |
| GET | `/workspaces/:ws/issues/search` | Query: `q`, `status`, `priority`, `type`, `assignee` (id or `none`), `project`, `sort` (`createdAt`\|`dueDate`\|`priority`), `order` (`asc`\|`desc`), `page`, `limit` (1–100, default 10). Unknown query keys are rejected. Response `data` is the item list and `meta` is `{ total, page, limit, totalPages }` | member |

### Comments

| Method | Path | Body | Notes |
|---|---|---|---|
| GET | `/workspaces/:ws/issues/:id/comments` | – | Oldest first, author name populated |
| POST | `/workspaces/:ws/issues/:id/comments` | `text` (1–2000) | 201; notifies assignee and reporter |
| PATCH | `/workspaces/:ws/issues/:id/comments/:cid` | `text` | Author only, otherwise 403 |
| DELETE | `/workspaces/:ws/issues/:id/comments/:cid` | – | Author only, otherwise 403 |

### Activity

| Method | Path | Notes |
|---|---|---|
| GET | `/workspaces/:ws/activity?issue=<id>` | Latest 50 entries, optionally for one issue |

### Notifications

| Method | Path | Notes |
|---|---|---|
| GET | `/notifications` | `{ items (latest 30), unread }`, only for workspaces the user still belongs to |
| PATCH | `/notifications/read-all` | Marks all as read |
| PATCH | `/notifications/:id/read` | Marks one as read |

### Health

`GET /health` (no auth) → `{ status: "ok", database: "connected" | "disconnected" }`.

## 13. Testing and Verification

Commands:

```powershell
cd server
npm test                 # vitest: unit + integration (integration uses mongodb-memory-server)
cd ..\client
npm run build            # production build
```

Verified results (honest status):

| Check | Result |
|---|---|
| Backend **unit** tests (6 files: demo data, env, error handler, rate limiter, sanitiser, validation) | **33 / 33 passed** |
| Client production build (`vite build`) | **Passed** |
| Browser checks in headless Chromium with an in-memory simulated API (61 checks: form validation, routes at 1440/820/390 px, modals, issue creation, comments, search, drag-and-drop, notifications, settings, logout, mobile drawer, password change after token expiry) | **61 / 61 passed** |
| Static audit of every client API call against the server routes, and review of authorization/workspace isolation | Done by reading the code |
| MongoDB Atlas connectivity | Confirmed independently by the developer |

Not verified or incomplete:

- **Backend integration tests** (`tests/integration/`: app, core, user model) were written but **could not be run** in the automated environment because `mongodb-memory-server` could not download a MongoDB binary. They have not been reported as passing. Running `npm test` on a machine with internet access should download the binary on first use.
- The browser checks used a **simulated API, not the real backend**; the full browser → real API → real MongoDB path has not been tested automatically.
- The demo seed has **not** been run against a real database (see section 11).
- Real-device mobile testing was not performed (mobile layouts were checked in an emulated viewport only).

During the audit, three client bugs were found and fixed: password-change requests did not trigger a token refresh after expiry, a duplicate project key showed a generic error, and switching workspace on a project page left a stale project view.

**Suggested manual check:** register two users, create a workspace, add the second user, create a project and issues, drag cards on the board, comment, and confirm the notification appears for the other user.

## 14. Security Considerations

Implemented (verified in source):

- Passwords hashed with bcrypt (cost 12 by default), 8–72 characters; hash excluded from queries and JSON output by default.
- Access JWT (HS256, 15 min, secret ≥ 32 chars) kept in memory, not in `localStorage`.
- Refresh token: random 32 bytes, stored only as a SHA-256 hash; HttpOnly, `SameSite=Strict`, path `/api/auth`, `Secure` in production; rotated on use; reuse of a revoked token deletes the entire family.
- Server-side session check on every request, so logout and password change take effect immediately.
- Authorization by workspace membership and role on every workspace route; non-members get 404 so workspace existence is not revealed. Comment edits/deletes are limited to the author.
- Input validation with zod on bodies and queries; a sanitiser strips `$`-prefixed, dotted and prototype-polluting keys (NoSQL operator injection); search input is regex-escaped; JSON body limit 1 MB.
- `helmet` headers, CORS restricted to `CLIENT_URL` with credentials, global rate limit (default 300 requests / 15 min / IP).
- Uniform error envelope without stack traces; login returns the same message for unknown email and wrong password.
- Secrets live in git-ignored `.env` files; demo accounts use the reserved `.example` domain.

## 15. Known Limitations

- No password reset or email verification; no @mentions or deadline reminders; no charts.
- Rate limiting is a single global limiter; there is no stricter limit on login/registration.
- Adding a member reveals to owners/admins whether an email is registered (404 "must register first"); there are no email invitations.
- The `SameSite=Strict` cookie requires the client and API to share a site.
- The board loads all workspace issues without pagination; search is a case-insensitive scan with a computed priority sort, suited to small workspaces.
- Activity shows the latest 50 events and notifications the latest 30; notifications are polled every 30 s rather than pushed.
- Access control is per workspace, not per project.
- There is no endpoint to delete a workspace.
- Backend integration tests and the seed script are not verified against a real database in the build environment (see section 13).
- Not deployed; no CI configuration.

## 16. AI-Assisted Development Experience

Claude (Anthropic) was used as a development assistant for implementation, debugging, code review, test and verification guidance, the UI polish pass, the demo-data seed script and this documentation. AI-generated code was not treated as automatically correct: the developer is responsible for reviewing it, running it and confirming behaviour on their own machine. Parts that the AI-assisted process could not verify (real-database integration tests, seed run, real-backend browser flow) are listed explicitly in section 13 rather than claimed as done.

## 17. AI-Assisted Development & CodeZero Activities

CodeZero was used through its VS Code extension to carry out four real review activities on this codebase for the Frigga Cloud Labs Software Developer Intern assessment. Its output was treated as a lead, not a verdict: each finding was checked against the actual source, and important security and correctness claims were re-verified with follow-up prompts. **These were audit activities only. No application source files were modified during them, and none of the findings below has been fixed.**

| # | Activity | Purpose | Outcome |
|---|---|---|---|
| 1 | Backend code quality review | Architecture, validation, error handling, queries, performance | One suspected defect rejected after verification; several hardening suggestions |
| 2 | Authentication and security audit | Sessions, JWT, passwords, cookies, CORS, rate limiting | 4 verified findings (2 Medium, 2 Low); not fixed |
| 3 | Workspace authorization and RBAC audit | Workspace isolation, roles, collaboration records, search | No confirmed bypass; defense-in-depth and test suggestions |
| 4 | Testing and edge-case coverage review | Gaps in backend tests | Test run recorded; coverage gaps listed |

### Activity 1: Backend Code Quality Review

**Purpose:** review backend code quality, architecture, validation, error handling, database operations, query patterns and potential performance issues.

- The review flagged a potential problem with project issue-sequence generation. **Independent source-level verification rejected it as a defect:** the counter is incremented with MongoDB's atomic `$inc` inside `findOneAndUpdate`, which prevents duplicate sequence numbers under concurrent requests.
- If issue creation fails *after* the counter has been incremented, a **gap** in numbering can occur. A gap is different from a duplicate issue code and is not a correctness bug.
- Other observations, all **optimization or hardening suggestions, not confirmed defects:** refresh-token TTL indexing, potentially useful additional query indexes, ObjectId validation, regex search performance, and error stack traces in development mode.

### Activity 2: Authentication and Security Audit

**Purpose:** review registration, login, password handling, JWT access tokens, the refresh-token lifecycle, logout, password changes, middleware, cookies, CORS, secrets and brute-force protection.

Verified findings (identified and verified, **not fixed**):

| Severity | Finding |
|---|---|
| **Medium** | **Authentication rate limiting.** The general API limiter allows 300 requests per IP per 15 minutes by default. No stricter limiter exists for registration, login or refresh. |
| **Medium** | **JWT secret validation.** The access secret is checked only for presence and a minimum length of 32 characters, so a predictable secret would pass, and the check is not performed at application startup. The real production secret was not inspected, and nothing is claimed about its strength. |
| **Low** | **Email enumeration.** Duplicate registration returns HTTP 409 while success returns 201, letting unauthenticated users tell which emails are registered. |
| **Low** | **Bcrypt 72-byte limit.** Password validation counts JavaScript string length, not UTF-8 bytes, so accepted multibyte passwords can exceed bcrypt's 72-byte input limit. |

Independent verification found **no issue** in the reviewed refresh-token rotation and reuse handling, logout and password-change revocation, access-token expiration, protection of the password hash from serialization, cookie configuration, CORS allowlisting or input sanitization.

### Activity 3: Workspace Authorization and RBAC Audit

**Purpose:** review multi-workspace isolation, owner/admin/member permissions, project and issue authorization, comments, activity history, notifications and search.

- **No confirmed cross-workspace authorization bypass, IDOR or privilege-escalation vulnerability** was identified in the reviewed source.
- Comment edit/delete handlers first scope the issue to the active workspace, then scope the comment to that issue. Project deletion first scopes the project to the active workspace.
- Removed members lose access through the workspace membership check in the reviewed request paths.
- **Defense-in-depth suggestion (not a vulnerability):** add explicit workspace predicates to some related-record cleanup queries.
- **Test gap:** existing tests did not directly cover cross-workspace comment edit/delete or cross-workspace project deletion with cascade cleanup.

### Activity 4: Testing and Edge-Case Coverage Review

**Purpose:** inspect the backend unit and integration tests and identify missing scenarios across authentication, authorization, projects, issues, collaboration, search, concurrency, validation and error handling.

- Command executed: `npm --prefix server test`
- Result: **9 test files passed, 55 tests passed.** The run used `mongodb-memory-server`, which downloaded MongoDB 8.3.16 during setup. This is an in-memory test database; it is **not** an end-to-end test against the production Atlas database.
- No frontend test files or frontend test script were found, so no frontend automated test result is claimed.
- **Coverage gaps (not implementation defects):** authentication edge cases, role transitions, stale member sessions, project archive/delete cascades, concurrent issue creation, cross-workspace collaboration operations, pagination boundaries and database outage handling.

### AI usage and independent verification

1. CodeZero was used to inspect the existing source and identify potential issues.
2. Findings were reviewed against the actual implementation.
3. Follow-up prompts were used to independently verify the important security and correctness findings.
4. Results were sorted into confirmed issues, rejected findings, potential concerns and defense-in-depth improvements.
5. The backend test suite was run and its actual result recorded above.
6. No application source files were modified during these four activities.

AI served as an analysis and review assistant. Conclusions rest on source-code evidence, and the remaining open items above are still open: this section does not claim that all security concerns have been resolved.

## 18. Future Improvements

- Run and publish the integration test suite in CI; add end-to-end tests (e.g. Playwright) against a real backend.
- Password reset and email verification; email invitations for unregistered users.
- Per-route rate limits for login and registration.
- Pagination or virtualisation for the board; text indexes for search.
- @mentions, deadline reminders and real-time updates (WebSockets or SSE).
- Workspace deletion and per-project permissions.
- Dashboard charts and activity filtering.
- Deployment guide (same-site hosting or an adjusted cookie policy).
