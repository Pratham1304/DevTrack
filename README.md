# DevTrack
Project and issue tracker (MERN).

## Screenshots

Captured in headless Chromium against the production UI code with an in-memory stand-in for the API (sample data only, not shipped).

| | |
|---|---|
| ![Login](docs/screenshots/auth-login-desktop.png) | ![Register](docs/screenshots/auth-register-duplicate.png) |
| ![Dashboard](docs/screenshots/desktop-dashboard.png) | ![Projects](docs/screenshots/desktop-projects.png) |
| ![Project detail](docs/screenshots/desktop-project-p1.png) | ![Board](docs/screenshots/desktop-board-after-drag.png) |
| ![Issue](docs/screenshots/desktop-issue-modal.png) | ![Team](docs/screenshots/desktop-team.png) |
| ![Notifications](docs/screenshots/desktop-notifications.png) | ![Settings](docs/screenshots/desktop-settings.png) |

## Features
Sessions with refresh-token rotation and reuse detection, password change, workspaces with owner/admin/member roles, projects (edit, archive, delete), issues with assignee and due date, Kanban board, search, dashboard counts.
Issue comments (edit and delete your own), activity history and in-app notifications (polled every 30 seconds).
Issue list with search by title or ID, filters, sorting and server-side pagination.

## Architecture
`client/` is React + Vite. `server/` is Express 5 + Mongoose (`routes/`, `models/`, `middleware/`, `config/`).
Collections: users, refreshtokens (hashed), workspaces (with members), projects, issues, comments, activities, notifications.

## Setup on Windows
Needs Node 20+ and MongoDB (Atlas works). Copy `server\.env.example` to `server\.env`; set `MONGO_URI`, `CLIENT_URL=http://localhost:5173`, `JWT_ACCESS_SECRET` (32+ random characters) and `PORT=5000`.

    cd server && npm install && npm run dev
    cd client && npm install && npm run dev

Run each in its own terminal (in Windows PowerShell 5, run the commands one by one). Set `VITE_API_URL` if the API is not at http://localhost:5000/api.

## API (under /api)
- `GET /health`
- `POST /auth/register|login|refresh|logout|password`
- `GET, POST /workspaces`; `PATCH /workspaces/:ws`
- `GET, POST /workspaces/:ws/members`; `PATCH, DELETE .../:id`
- `GET, POST /workspaces/:ws/projects`; `PATCH, DELETE .../:id`
- `GET, POST /workspaces/:ws/issues`; `PATCH, DELETE .../:id`
- `GET, POST /workspaces/:ws/issues/:id/comments`; `PATCH, DELETE .../:cid`
- `GET /workspaces/:ws/issues/search?q&status&priority&type&assignee&project&sort&order&page&limit` (limit 1-100, default 10; sort createdAt, dueDate or priority; returns `meta` with total, page, limit, totalPages)
- `GET /workspaces/:ws/activity?issue=`
- `GET /notifications`; `PATCH /notifications/:id/read`, `/notifications/read-all`

## Demo data (development / demo only)

`server/scripts/seed-demo.js` loads a fictional company, **TechNova Solutions**, so the app looks like a real project-management tool: 1 workspace, 5 members, 4 projects, 38 issues, 44 comments, 135 activity entries and 127 notifications (354 records). The data lives only in the seed script, never in the frontend.

**Demo credentials. For development/demo use only. Never create these accounts on a public or production system.**

| Name | Email | Workspace role | Job title (flavour only) |
|---|---|---|---|
| Amara Okafor | `amara.okafor@technova.example` | owner | Chief Technology Officer |
| Liam Carter | `liam.carter@technova.example` | admin | Product Manager |
| Priya Raman | `priya.raman@technova.example` | admin | Engineering Manager |
| Kenji Watanabe | `kenji.watanabe@technova.example` | member | Senior Software Engineer |
| Nadia Hussain | `nadia.hussain@technova.example` | member | QA Engineer |

Default demo password for all five: `TechNova-Demo#2026`. To use a different one, set `DEMO_PASSWORD` (8-72 characters) before seeding. Passwords are hashed with bcrypt like any other account. The `.example` domain is reserved, so these addresses can never belong to a real person.

```
cd server
npm run seed:demo -- --dry-run     # preview, writes nothing
npm run seed:demo                  # local database
npm run seed:demo -- --yes         # remote database such as Atlas (explicit confirmation)
npm run seed:demo:remove           # remove only the demo data (add --dry-run to preview, --yes for a remote database)
```

- **Safe to repeat.** Every record is looked up first and created only if missing; running it twice adds nothing. Existing records are never updated or deleted by seeding.
- **Your data is untouched.** Demo records are recognised by the `@technova.example` email domain and a workspace named "TechNova Solutions" that a demo user owns. A real workspace with the same name is ignored.
- **Not public by default.** The script refuses to run when `NODE_ENV=production` (unless `--allow-production`), and refuses a non-local database unless you pass `--yes`.
- **Removal** deletes the demo workspace with its projects, issues, comments, activity and notifications, then the demo users and their sessions. If a non-demo person was added to the demo workspace, that workspace is skipped and reported so nothing of theirs is lost.
- Issue dates are relative to the first seeding (a few overdue, some completed, the rest upcoming) and stay fixed on re-runs. To refresh them, run the remove command and seed again.

## Testing
`cd server && npm test`; `cd client && npm run build`. `tests/unit/demoData.test.js` checks the demo dataset against the schemas and API rules without needing a database.

## Known limitations
No password reset, @mentions, deadline reminders or charts. The board loads all issues without pagination. Search uses a case-insensitive scan and priority sort is computed, which suits small workspaces. Access is per workspace, not per project. The activity list shows the latest 50 events and notifications the latest 30. The session cookie is SameSite=Strict, so the client and API must be on the same site.

## My Code0 activities
_To be filled in with my actual prompts, reviews and results._

## Feedback
Inline form validation, toasts, confirmation dialogs, and a sign-in prompt when a session expires. The UI has not been verified in a browser.
