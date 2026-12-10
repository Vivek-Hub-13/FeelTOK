# FeelTok

FeelTok is a group-developed academic MERN MVP for expressing positive emotions and staying
connected through shared circles. The team follows Agile Scrum, using small tasks, feature
branches and reviewed pull requests. The objectives are to practise secure authentication,
MongoDB-backed features and real-time group communication while retaining a simple interface.

Configured repository: **https://github.com/Vivek-Hub-13/FeelTOK**. It must remain **private**
for the group assessment. A configured remote alone does not prove access or successful upload;
see the [repository preparation report](docs/GITHUB_SETUP_REPORT.md) for verified status.

## 1. Project overview and scope

FeelTok lets invited users create accounts, send one of six Hi Six emotions to a registered
recipient, review personal activity, and communicate in groups. It is an assessment prototype,
not a production deployment. There are no private chat conversations, external push/email/SMS
notifications, calls, file sharing, refresh tokens or server-side login sessions.

## 2. Features

| Area | Current implementation |
| --- | --- |
| Registration | Invitation-only signup, input validation, duplicate-email prevention, bcrypt password hashes, default user role |
| Invitations | Authenticated generation, single use, 30-minute expiry, available/redeemed/expired history |
| Authentication | 24-hour JWT in an HTTP-only cookie, restored login after refresh, logout, active-account checks, trusted-origin writes |
| Profiles | Edit display name, bio and personal story; email is read-only; real emotion counts |
| Hi Six / Dashboard | Search/select registered recipients and send Love, Gratitude, Apology, Appreciation, Mindfulness or Thank you |
| Emotion History / Index | Persistent sender history, totals, distinct categories and distribution from MongoDB |
| Happiness Calendar | Current month, local-time activity indicators, unique active days and selected-day details |
| Groups / Circles | Create groups, select registered members, automatically include the creator, member-only group list |
| Group Messages | Persistent text and Hi Six group messages, chronological history, previews and Socket.IO delivery |
| Notifications | Received emotions, group messages and added-to-group activity; grouped unread messages, filters, read controls and live bell count |
| Administrator panel | Admin-only overview dashboard, registered-user search and account activation/suspension, and moderation actions for Hi Six activities and group messages |
| Stories Feed | Planned: existing database collection only; no implemented route, page or model |
| Password recovery/reset | Routed placeholders; recovery is not implemented |

## 3. Technology stack

The lockfiles pin the installed dependency tree. Versions below are the inspected installed
versions; run `npm ci`, rather than installing packages one at a time.

| Technology | Verified version | Purpose |
| --- | --- | --- |
| Node.js / npm | 24.21.0 / 11.19.0 | Runtime and package installation; use Node 24.x for this setup |
| React / React DOM | 19.3.1 | Frontend components |
| Vite | 8.3.8 | Development server and production build |
| React Router | 7.18.6 | Navigation and route protection |
| Tailwind CSS | 4.3.5 | Existing responsive styling |
| Axios | 1.21.1 | Credentialed API requests |
| Express | 5.3.0 | REST API |
| MongoDB Community | 9.0.8 | Verified local database server |
| Mongoose | 9.13.1 | Models, validation and queries |
| jsonwebtoken / bcrypt | 9.0.3 / 6.0.0 | JWT verification/signing and password hashing |
| cookie-parser / cors / helmet | 1.4.7 / 2.8.6 / 8.3.0 | Cookie access and HTTP security configuration |
| Socket.IO server/client | 4.8.4 | Authenticated real-time messages and notifications |
| Jest / Supertest | 30.5.2 / 7.3.2 | Backend HTTP, MongoDB and socket integration tests |
| ESLint | 10.15.0 | Frontend linting |

Node 24.x meets the installed tools' engine requirements. MongoDB 9.0.8 is the version
verified for this project; other server versions have not been certified by this setup.

## 4. Folder structure

```text
FeelTOK/
├── README.md
├── CHANGES_LOG.md                  # Original academic implementation evidence
├── .gitignore
├── docs/
│   ├── IMPLEMENTATION_NOTES.md      # Preserved previous README, audit and feature notes
│   └── GITHUB_SETUP_REPORT.md      # Verification and publishing status
├── backend/
│   ├── .env.example                # Copy to .env locally; never commit .env
│   ├── package.json
│   ├── package-lock.json
│   ├── scripts/
│   │   ├── createLocalInvitation.js # Initial local invitation for a fresh database
│   │   ├── checkRoles.js
│   │   └── enableGroupEmotions.js
│   ├── src/
│   │   ├── app.js                  # Express routes and security middleware
│   │   ├── server.js               # Database connection and HTTP/Socket.IO startup
│   │   ├── socket.js
│   │   ├── config/
│   │   ├── controllers/
│   │   ├── middleware/
│   │   ├── models/                 # Seven models and DATABASE_SCHEMA.md
│   │   ├── routes/
│   │   └── services/
│   └── tests/                      # Six integration test suites
└── frontend/
    ├── .env.example
    ├── package.json
    ├── package-lock.json
    ├── index.html
    ├── vite.config.js
    ├── eslint.config.js
    └── src/
        ├── main.jsx
        ├── App.jsx
        ├── index.css
        ├── components/
        ├── context/
        ├── pages/
        ├── services/
        └── utils/
```

There is no root npm package: install and run commands in the indicated subfolder.

## 5. Prerequisites

1. Install [Visual Studio Code](https://code.visualstudio.com/download). On Windows, enable
   its PATH integration if offered, then reopen the terminal.
2. Install [Git](https://git-scm.com/downloads/). Git for Windows includes Git Credential
   Manager for browser-based GitHub sign-in.
3. Install [Node.js 24.x](https://nodejs.org/en/download/), including npm. An exact Node 24
   release is also available in the [official archive](https://nodejs.org/en/download/archive/v24).
4. Install [MongoDB Community Server](https://www.mongodb.com/try/download/community).
   Choose the matching operating system and the verified 9.0.x version. Follow the
   [official installation instructions](https://www.mongodb.com/docs/manual/administration/install-community/).
   On Windows, install it as a service named MongoDB. Compass alone is not the database server.
5. Optionally install [MongoDB Compass](https://www.mongodb.com/try/download/compass) and
   [MongoDB Shell](https://www.mongodb.com/try/download/shell).

Verify in a new terminal:

```powershell
git --version
node --version
npm.cmd --version
code --version
Get-Service MongoDB
```

`mongod --version` / `mongosh --version` work when their installation directories are on
PATH. A missing shell command does not by itself mean the MongoDB Windows service is absent.
On macOS/Linux use `npm` instead of `npm.cmd`; Git, Node and npm verification commands are
otherwise the same. Use the MongoDB installer instructions for your OS/service manager.

## 6. Accept access and clone

The repository owner must invite you as a collaborator. Sign into the invited GitHub account,
accept the email/GitHub invitation, then run:

```powershell
git clone https://github.com/Vivek-Hub-13/FeelTOK.git
cd FeelTOK
code .
```

Complete Git Credential Manager's browser sign-in if prompted. Do not put passwords or
personal access tokens in the clone URL. If the owner supplies a corrected repository URL,
use that URL instead. Do not create a public copy to work around access errors.

## 7. Backend installation

From the cloned project root, open terminal 1:

```powershell
cd backend
npm.cmd ci
Copy-Item .env.example .env
node -e "console.log(require('node:crypto').randomBytes(48).toString('hex'))"
```

Copy the generated random value into `backend/.env` as JWT_SECRET. Keep it on your machine;
do not paste it into chat, screenshots, commits or Jira. The placeholder is deliberately too
short to start the server. Example local configuration (replace the placeholder):

```dotenv
PORT=5000
NODE_ENV=development
CLIENT_URL=http://localhost:5173
MONGO_URI=mongodb://127.0.0.1:27017/FeelTOK
JWT_SECRET=REPLACE_WITH_GENERATED_SECRET
JWT_EXPIRES_IN=24h
```

| Variable | Requirement |
| --- | --- |
| PORT | Backend HTTP and Socket.IO port; defaults to 5000 |
| NODE_ENV | development locally; production enables secure HTTPS-only cookies |
| CLIENT_URL | Exact frontend origin; no trailing slash; http://localhost:5173 locally |
| MONGO_URI | Preferred MongoDB connection string; use your own local database |
| MONGODB_URI | Supported fallback when MONGO_URI is absent; do not configure conflicting values |
| JWT_SECRET | Your generated secret, at least 32 bytes |
| JWT_EXPIRES_IN | Must be exactly 24h for this MVP |
| MONGO_TEST_URI | Optional separate local MongoDB server URI for tests; suites still override database names |

Start MongoDB first (next section), then run:

```powershell
npm.cmd run dev
```

Keep the terminal running. Verify [http://localhost:5000/api/health](http://localhost:5000/api/health)
returns success. `npm.cmd start` runs the same backend without nodemon. Backend startup through
`src/server.js` is required for Socket.IO; importing the Express app alone is insufficient.

On macOS/Linux, copy configuration using `cp .env.example .env` and use `npm ci` / `npm run dev`.

## 8. Frontend installation

Open terminal 2 at the project root; keep the backend running:

```powershell
cd frontend
npm.cmd ci
Copy-Item .env.example .env
npm.cmd run dev
```

The frontend environment contains only public configuration:

```dotenv
VITE_API_URL=http://localhost:5000/api
```

Open **http://localhost:5173**. Vite uses port 5173 with strictPort enabled. Axios sends
cookies using withCredentials. Socket.IO automatically uses the origin of VITE_API_URL;
there is no separate socket URL variable. Never put JWT_SECRET or database credentials in
VITE_* variables because Vite exposes these values to the browser. Restart Vite after env edits.

## 9. MongoDB and the first account

On Windows, open PowerShell as Administrator only when starting the service requires it:

```powershell
Get-Service MongoDB
Start-Service MongoDB
```

In Compass, connect to `mongodb://127.0.0.1:27017`. In mongosh, an optional health check is:

```powershell
mongosh "mongodb://127.0.0.1:27017/FeelTOK" --eval "db.runCommand({ ping: 1 })"
```

On Linux with a standard systemd installation use `sudo systemctl start mongod` and
`sudo systemctl status mongod`. On macOS start the installed MongoDB Homebrew service
using the versioned service name from its official installer instructions. If using a
manual mongod process, follow your OS guide for a local data directory; do not copy another
member's database files or personal credentials.

The application creates its model collections/indexes automatically after connecting; do
not manually create them. The database becomes visible in Compass once collections/data exist.

| Collection | Purpose |
| --- | --- |
| users | Accounts and profiles |
| invitations | Single-use, expiring registration codes |
| emotions | Personal Hi Six sending/history |
| groups | Circle/group information |
| groupmembers | Group memberships and group roles |
| messages | Group text and Hi Six chat messages |
| notifications | Received emotion, group-message and membership activity |

The [database schema](backend/src/models/DATABASE_SCHEMA.md) also documents pre-existing
stories/auditlogs and the inactive legacy sessions collection from the original development
database. Fresh installation does not need or create those collections. JWT authentication
does not use a sessions collection. Database data is local to each machine; Git clone does
not download anyone's accounts or messages.

Because registration requires an invitation, on a fresh **local development** database run
this once from backend in a third terminal:

```powershell
node scripts/createLocalInvitation.js
```

Use the displayed code within 30 minutes through **Register using Invitation Code** on the
login page. Then create a normal account. The script uses the real invitation model and
normal backend validation; it does not create users or grant roles. It refuses remote/SRV
databases and production mode. Existing users can generate later codes from Invitations.
No sample users or password seed is required, and no shared account password is supplied.

There is no supported administrator-creation script/UI. Every public signup remains `user`.
Do not add a registration role field or silently promote someone. The administrator guards
are tested with isolated test fixtures; future account promotion requires owner review.

For an existing database whose messages validator accepts only text, the existing additive
`node scripts/enableGroupEmotions.js` migration enables group emotions. It is not needed for
a new automatically created collection. Do not run schema migrations against someone else's
database without reviewing them and obtaining permission.

## 10. Daily startup

1. Start your local MongoDB server/service.
2. Terminal 1: `cd backend`, then `npm.cmd run dev`.
3. Terminal 2: `cd frontend`, then `npm.cmd run dev`.
4. Open http://localhost:5173 using **localhost**, matching CLIENT_URL.
5. Log in, or use a valid invitation to register. Use the local setup script only if you need
   the first invitation. Keep both development terminals open; Ctrl+C stops a server.

## 11. Tests and build checks

MongoDB must be running. Backend tests use separate databases named FeelTOK_auth_test,
FeelTOK_profile_test, FeelTOK_emotion_test, FeelTOK_invitation_test, FeelTOK_group_test and
FeelTOK_notification_test. Check the test source for the exact configured names before
changing DB access policies. Use your own local MongoDB, never an important/shared database.

```powershell
# From backend
npm.cmd test -- --runInBand

# From frontend
npm.cmd run lint
npm.cmd run build
```

There is no standalone frontend automated-test script and no backend compilation/build
script. Frontend build creates ignored dist output. `npm.cmd run preview` is an optional
local preview of that build and still needs a running backend; the default preview origin
differs from CLIENT_URL, so dev on 5173 is the simplest integrated setup.

Manual checklist (use test accounts with no personal data):

- Verify valid/expired/redeemed invitations, signup, duplicate email and invalid login.
- Log in, refresh, edit a profile and log out; private pages should require login afterward.
- Search another active registered user and send each Hi Six; check history, Index and Calendar.
- Create a group including another user, open it in a second browser/profile and exchange text/Hi Six.
- Verify another non-member cannot access its history or receive its events.
- Inspect recipient notifications, live bell count, filters, emotion details, group navigation,
  individual reads and mark-all; refresh to verify persistence.

## 12. Troubleshooting

| Problem | Fix |
| --- | --- |
| Node/npm/Git not recognised | Reopen the terminal after installation; verify PATH and the commands in prerequisites. Use Node 24.x. |
| PowerShell blocks npm.ps1 | Use npm.cmd and npx.cmd on Windows; no machine-wide execution-policy change is required. |
| MongoDB connection refused | Start MongoDB, verify port 27017, check MONGO_URI, and use 127.0.0.1 for the local DB. |
| MongoDB service not found | Install Community Server as a Windows service; Compass alone does not install a running server. |
| Missing environment/config error | Copy the correct .env.example to .env, generate JWT_SECRET and start commands from backend/frontend as documented. |
| Invalid JWT secret / expiry | Use the generated secret of at least 32 bytes; JWT_EXPIRES_IN must be 24h. |
| Port in use | Stop your own old server with Ctrl+C. On Windows inspect Get-NetTCPConnection -LocalPort 5000 or 5173; on macOS/Linux use lsof -i :5000. Do not kill unknown processes. |
| Changed ports | Change PORT, VITE_API_URL and CLIENT_URL consistently; update Vite configuration if changing 5173. Restart both servers. |
| Missing dependencies or module errors | In the affected folder run npm.cmd ci using its committed lockfile. Do not mix package managers. |
| Frontend cannot reach API | Check /api/health, VITE_API_URL and both running terminals. /api must remain part of the API URL. |
| CORS/cookie problems | Open localhost:5173, keep CLIENT_URL exactly http://localhost:5173 without slash; do not mix localhost and 127.0.0.1 browser origins. Keep NODE_ENV=development on local HTTP. |
| Socket not connected | Start backend via npm run dev/start, verify its port and API URL origin, log in again and inspect browser/server errors. HTTP-only cookie authentication is required. |
| No account/code on fresh install | Run node scripts/createLocalInvitation.js from backend against your local DB, then use the normal invitation registration screen. |
| Repository not found / access denied | Sign into the invited account, accept access and confirm the remote URL with the owner; a private repo can return 404 to unauthorised accounts. |
| npm audit reports development advisories | Review the preparation/audit notes. Do not run npm audit fix --force: its proposed Jest downgrade changes the testing toolchain. |

If npm ci fails while downloading a platform-specific package, check network access, Node
version and CPU/OS compatibility; share the error message with the group without attaching .env.

## 13. GitHub collaboration workflow

Keep the repository private. Work on a branch for each Jira/task item, for example
`feature/FT-123-group-notifications` (replace FT-123 with the actual issue ID).

```powershell
git switch main
git pull --ff-only origin main
git switch -c feature/FT-123-short-description
# Make changes and run the relevant tests, lint and build.
git status
git add frontend/src/path-you-changed.jsx
git diff --cached
git commit -m "feat: describe the completed task"
git push -u origin feature/FT-123-short-description
```

The add path above is illustrative: stage your actual changed source/documentation files,
not environment files or generated output. Open **Compare & pull request** on GitHub,
explain the change and checks, and request review from another member. Merge approved PRs
through GitHub, then pull main before the next task. Avoid unreviewed direct pushes to main.

For a basic conflict: save/commit your work on its branch, `git fetch origin`, then
`git merge origin/main`. VS Code shows conflict markers; discuss overlapping work, keep
the intended code, remove the markers, test, stage and commit the merge. Use `git merge
--abort` if you need to stop and ask for help. Never resolve a conflict by blindly deleting
someone else's work, force-pushing, or overwriting a whole lockfile. Do not commit tokens,
database dumps or account data. The ignore rules are a first safeguard, not a secret scanner.

## 14. Contributors and repository access

| Group member | Name | GitHub username | Role/contribution |
| --- | --- | --- | --- |
| 1 | To be added | To be added | To be added |
| 2 | To be added | To be added | To be added |
| 3 | To be added | To be added | To be added |
| 4 | To be added | To be added | To be added |

Owner checklist after the private upload:

1. Open repository **Settings → Collaborators / Manage access → Add people**.
2. Invite only the other three confirmed GitHub usernames; each must accept the invitation.
3. For an organisation repository grant contributors Write rather than Admin; personal
   repositories use owner/collaborator access instead of the same granular role selection.
4. Use PRs and at least one teammate review. Under **Settings → Rules / Branches**, protect
   main with PR reviews and no force pushes/deletion where your GitHub plan supports it.
   Private-repository branch protection can require a paid plan; if unavailable, keep the
   repository private and follow the review workflow manually rather than making it public.
5. Do not enable requirements for nonexistent CI checks; this repository currently documents
   locally run checks, not a hosted CI workflow.

Official guidance: [collaborator access](https://docs.github.com/en/repositories/managing-your-repositorys-settings-and-features/repository-access-and-collaboration),
[protected branches](https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-protected-branches),
[repository visibility](https://docs.github.com/en/repositories/managing-your-repositorys-settings-and-features/managing-repository-settings/setting-repository-visibility).

## 15. Project status and documentation

Academic MVP, developed for assessment with Agile Scrum. Do not deploy it as a production
service. Standalone MongoDB activity/notification writes use compensating cleanup and are
not atomic across process crashes. Logout removes the browser's JWT cookie; a copied token
remains valid until its expiry. Future production hardening is a separate task.

- [Database schema and relationships](backend/src/models/DATABASE_SCHEMA.md)
- [Preserved implementation notes and codebase audit](docs/IMPLEMENTATION_NOTES.md)
- [Original changes/assessment log](CHANGES_LOG.md)
- [GitHub preparation and fresh-install verification report](docs/GITHUB_SETUP_REPORT.md)

No personal database export is distributed with this project. Each team member uses their
own local database, secrets and test accounts. Keep the repository private throughout assessment.

## 12. Super Admin panel

The Super Admin workspace is available at `/admin` for authenticated accounts with `role: "admin"`. It includes platform overview metrics, registered-user management, and moderation actions for Hi Six activities and group messages. See [ADMIN_PANEL_SETUP.md](docs/ADMIN_PANEL_SETUP.md) for the one-time local administrator setup and presentation steps.
