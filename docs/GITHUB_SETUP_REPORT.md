# FeelTok GitHub preparation report

Date: 1 December 2026. This report distinguishes local verification from remote publication.

## Repository status

| Item | Verified status |
| --- | --- |
| Git initialised | Already initialised; no reinitialisation |
| Branch | main; existing commit history preserved |
| Existing origin | https://github.com/Vivek-Hub-13/FeelTOK.git; left unchanged |
| GitHub access | git ls-remote and GitHub API return repository not found / 404; browser is not signed in |
| Visibility | Cannot verify without authenticated access; private is required |
| GitHub CLI | Not installed; Git Credential Manager 2.9.1 is available |
| Repository creation | Not performed: a pre-existing configured remote must not be replaced or duplicated blindly |
| Push | Not performed or verified; blocked on authentication/access and privacy verification |
| Collaborators | No invitations sent; owner must confirm the three usernames |
| Local commit | Prepared on main; use git log -1 --oneline for the resulting preparation commit |

A private repository can return 404 to an unauthorised account. This response does not
establish that the repository is absent. No remote history was overwritten, no force push
was attempted, and no visibility change was made.

## Created and modified setup files

Created:

- [frontend/.env.example](../frontend/.env.example): public VITE_API_URL configuration.
- [backend/scripts/createLocalInvitation.js](../backend/scripts/createLocalInvitation.js):
  local-only first-invitation bootstrap, using the existing model and expiry rules.
- [docs/IMPLEMENTATION_NOTES.md](IMPLEMENTATION_NOTES.md): previous README retained as
  assessment/implementation/audit evidence, with relative links rebased for its new location.
- This report.

Modified:

- [README.md](../README.md): student setup, actual feature status, stack, folder tree,
  prerequisites, cloning, local MongoDB, first account, environment variables, running,
  checks, troubleshooting, Git/PR workflow, four contributor placeholders and access guidance.
- [.gitignore](../.gitignore): adds coverage, caches, temporary files, local credentials
  and database-export exclusions; environment examples remain included.
- [backend/.env.example](../backend/.env.example): deliberately invalid secret placeholder
  and optional MONGO_TEST_URI guidance.

Previously uncommitted application features, cleanup and the database schema document are
also included in the prepared project snapshot. They were not discarded or represented as
new GitHub-setup features. No runtime dependency or lockfile change was needed for this setup.

## Environment and installation

Use Node 24.x. Verified versions: Node 24.21.0, npm 11.19.0 and MongoDB 9.0.8.

- Backend: PORT, NODE_ENV, CLIENT_URL, MONGO_URI (MONGODB_URI fallback), JWT_SECRET,
  JWT_EXPIRES_IN=24h; MONGO_TEST_URI is optional. Generate a separate secret of at least
  32 bytes locally using the README command.
- Frontend: VITE_API_URL=http://localhost:5000/api. The socket URL is derived from that
  URL's origin; a separate socket variable is not read by the code.
- Both npm lockfiles are version 3. Run npm ci independently in backend and frontend.
  Windows PowerShell users can use npm.cmd to avoid npm.ps1 execution-policy errors.
- No database dump, shared password, JWT secret or personal MongoDB credentials are required.
- A fresh local database needs one initial invitation, not seeded user accounts. The setup
  script creates a normal single-use 30-minute invitation and refuses remote/SRV/production
  targets. It does not create/promote users or bypass registration checks.

## Security review before committing

The read-only pattern scan inspected all 26 reachable commits at scan time, plus candidate
working-tree files. It checked credential-bearing MongoDB URIs, private keys, GitHub token
formats, JWT token strings, bcrypt password hashes, tracked environment files, and matching
actual local JWT/database-password values. No matches were found. This is a heuristic check,
not a guarantee that every possible secret format has been identified. Test-only secrets
in isolated automated tests remain fixtures, not application credentials.

Actual backend/frontend .env files are ignored. Examples are included. No environment
credentials were printed or copied to the fresh installation. No database records or dumps
were added to Git. The existing Git author metadata is preserved as ordinary commit metadata.
Known development-tool advisories remain documented in the prior audit; no forced major
upgrade/downgrade was performed.

## Fresh installation verification

A separate temporary copy was made from the Git candidate file set, without .git,
node_modules, dist or real .env files. Environment files were generated from the examples
with a new random secret, local database FeelTOK_fresh_install_1796103021999, backend port
5500 and frontend port 5174. This avoided the existing application database and servers.

| Check | Result |
| --- | --- |
| Clean backend install | npm ci --offline --no-audit --no-fund succeeded; 446 packages installed into empty node_modules |
| Clean frontend install | Same lockfile-based npm ci succeeded; 192 packages installed into empty node_modules |
| Backend integration tests | 195 tests passed across 6 suites |
| Frontend lint | Passed, zero reported errors/warnings |
| Frontend production build | Passed |
| Backend startup | MongoDB connected; /api/health returned 200 |
| Frontend startup | Vite served the fresh copy on localhost:5174 |
| First local account | Setup invitation script, invite-required rejection and normal registration passed |
| Authentication | Correct/incorrect login, cookie identity restore, logout (204) and unauthenticated rejection passed |
| User/profile | Registered-user search, duplicate email rejection and saved profile readback passed |
| Hi Six | All six types saved; six historical records, correct totals/categories and current-month records retrieved |
| Groups and sockets | Creation/membership, text plus all six emotion messages, two authenticated socket clients and seven persisted messages passed |
| Notifications | Saved/live recipient delivery, Hi Six filtering, individual read and mark-all/readback passed |
| Browser | Fresh login, Dashboard history, Index, Calendar, group history after refresh and logout passed |

Installation used the local npm cache in offline mode. This verifies clean directories and
lockfile reproducibility on the inspected Windows x64/Node 24 environment; it does not certify
uncached internet downloads or installations on every macOS/Linux/CPU combination. npm noted
the existing deprecated transitive glob and package install-script policy warnings; bcrypt,
tests and the frontend build worked. No globally installed application/test packages were used.

The smoke harness was corrected to handle logout's empty 204 response and repeated fixture
searches, then passed completely. These were harness issues, not application changes. Fake
test accounts/activity exist only in the separate fresh-install database; no existing
development records were modified or deleted. No temporary verification files, credentials
or fixture exports are committed to the project.

## Remaining owner actions / authenticated continuation

1. Sign into the account authorised for the existing repository, using a normal browser or
   Git Credential Manager. On Git for Windows, a manual option is:

   ```powershell
   git credential-manager github login --username Vivek-Hub-13 --browser
   ```

   Complete login/2FA yourself. Do not send passwords or tokens in chat. If using another
   owner/account, substitute its actual username and confirm the correct remote URL.
2. Open https://github.com/Vivek-Hub-13/FeelTOK after signing in. Confirm that it is the
   intended repository and its badge/Settings shows **Private**. If it truly does not exist,
   create a **private** repository named FeelTok without initialising a README/license,
   then use its actual URL. Do not overwrite an existing remote or repository blindly.
3. Verify access using git ls-remote origin, then fetch and inspect remote main before
   pushing. If remote history has commits absent locally, review/merge rather than force-push.
4. After privacy/access/history checks pass, push the prepared commit with git push -u
   origin main. Verify the remote hash matches git rev-parse HEAD. Publication is complete
   only after that succeeds; it has not been claimed here.
5. Invite only the other three confirmed team members in repository Settings. Use PRs and
   reviews; protect main where the GitHub plan supports private-repository protection.
   Detailed contributor workflow and official references are in the README.

No user approval of a generic “upload” question substitutes for authenticated repository
access or confirmed private visibility. Local preparation is complete; remote publishing
remains a separate pending action until those requirements can be verified.
