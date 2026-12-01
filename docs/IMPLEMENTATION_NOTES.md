# FeelTok

Local academic MERN MVP. Authentication uses a 24-hour JWT in an HTTP-only cookie.

The dashboard contains the Hi Six emotion picker, sending form, and activity history.
The old /hi-six URL redirects to /dashboard. The Settings page and navigation entry were
removed, along with the sidebar's Better together / Invite a friend promotional card.
Existing invitation functionality remains accessible through its navigation entry.

## Codebase audit and cleanup — 1 December 2026

This audit covers the entire authored frontend/backend workspace, manifests and lockfiles,
route registrations, Socket.IO events, models/references, scripts, tests, CSS, static assets,
environment-file tracking and existing documentation. Generated dependencies/build output
were treated as generated files, not authored source. Existing uncommitted changes were
retained; the earlier session/settings deletions are not counted as this cleanup's removals.

Architecture: React/Vite/Tailwind uses Axios with credentialed cookies, a restored auth
context, protected routes and one shared Socket.IO connection for Messages/Notifications.
Express/Mongoose provides invitation-only registration, bcrypt credentials, 24-hour JWT
cookies, trusted-origin writes, profiles, recipient search/emotion sending, statistics,
calendar queries, groups/memberships, group-only messaging and notification read state.
All seven Mongoose models are used. Scripts for role inspection and additive emotion
validator migration remain available. Existing error/operational logging is retained.

### Baseline and final verification

| Check | Before cleanup | After cleanup |
| --- | --- | --- |
| Backend automated integration tests | 195 passed, 6 suites | 195 passed, 6 suites; no tests deleted or weakened |
| Full frontend ESLint | 4 errors, 0 warnings | 0 errors, 0 warnings |
| Frontend production build | Passed; JS 450.20 kB, CSS 28.42 kB | Passed; JS about 449.74 kB, CSS unchanged at 28.42 kB |
| Backend lint | No configured lint script | Existing installed ESLint checked Node source/scripts for unused bindings and undefined names: 0 errors |
| Local import/cycle scan | Candidates inspected before deletion | 76 source/script/test modules parsed, 184 local edges, no missing imports or cycles |
| Installed dependency trees | Reviewed against source, scripts, test imports and Vite/ESLint config | npm ls --depth=0 passes for both workspaces |
| Frontend npm audit | 0 advisories | 0 advisories |
| Backend npm audit | 19 moderate findings | 19 moderate development-tool findings remain; production-only audit reports 0 |

Both existing development servers respond successfully. Browser verification covered the
login screen and illustrations, invitation entry/navigation, protected Calendar redirect
to login and a live backend health request (200). The development module response and
production build both resolve the split auth provider correctly on Windows. Authenticated
features, MongoDB ownership/read persistence and real multi-client Socket.IO delivery are
covered by the existing integration suites. A new end-to-end browser login/send scenario
was not performed in this audit: no application accounts/credentials or records were changed.
No claim is made that Stories Feed or full administrator screens were verified: those are
not implemented in the current source, although their database/planned protection remains.

### Actions and risk classification

| File or function | Action taken | Reason | Risk level |
| --- | --- | --- | --- |
| backend/src/middleware/errorMiddleware.js | Removed | Zero bytes; unreferenced; real error handler remains in app.js | Low |
| backend/src/middleware/roleMiddleware.js | Removed | Zero bytes; real requireAdmin remains in authMiddleware.js and its tests | Low |
| backend/src/middleware/validationMiddleware.js | Removed | Zero bytes; live validation remains in services/controllers | Low |
| backend/src/services/emotionService.js | Removed | Zero bytes; emotion controller implements the working endpoints; frontend's separate emotion service retained | Low |
| backend/src/utils/apiResponse.js | Removed | Zero bytes; no static, dynamic, test, script or route references | Low |
| backend/src/utils/constants.js | Removed | Zero bytes; no references; now-empty backend/src/utils directory removed | Low |
| [Backend manifest](../backend/package.json), [lockfile](../backend/package-lock.json): express-rate-limit | Uninstalled with npm; direct dependency and unused transitive package removed | No imports, route mounting, runtime use, test use or dynamic loading; it provided no active rate-limiting control | Low |
| [Notification client](../frontend/src/services/notificationService.js): getUnreadCount | Removed unused client wrapper only | Bell derives count from the full feed; authenticated backend count endpoint and its tests retained | Low |
| [Invitation controller](../backend/src/controllers/inviteController.js) | Removed two unused catch bindings | Existing safe error responses unchanged; no error logging removed | Low |
| [AuthLayout](../frontend/src/components/AuthLayout.jsx), [EmotionCharacter](../frontend/src/components/EmotionCharacter.jsx) | Removed two unused React default imports | Automatic JSX transform; resolves unused-import lint errors | Low |
| [Auth provider](../frontend/src/context/AuthContext.jsx), new [useAuth module](../frontend/src/context/useAuth.js), [App import](../frontend/src/App.jsx) and consumers | Moved context/hook into a component-free module, updated imports, made provider extension explicit | Fixes Fast Refresh lint and Windows resolution without changing authentication; initial filename collision was corrected and checks repeated | Low |
| [EmotionCharacter](../frontend/src/components/EmotionCharacter.jsx), new [emotion constants](../frontend/src/utils/emotionConstants.js) and consumers | Moved the unchanged six metadata definitions out of the component module | Fixes Fast Refresh lint; all illustrations, labels, colours and placeholder messages unchanged | Low |
| [Profile](../frontend/src/pages/Profile.jsx), [Emotions Index](../frontend/src/pages/EmotionsIndex.jsx) | Removed two redundant total-state setters; derive totals from existing counts | Avoids duplicate state and potential inconsistent totals; uses the existing emotion-ID mapper in Profile | Low |
| [Emotions Index](../frontend/src/pages/EmotionsIndex.jsx) | Removed unreachable distribution-loading branch and redundant loading guards | Earlier page-level loading return already handles that state; rendered design unchanged | Low |
| [Messages](../frontend/src/pages/Messages.jsx) | Removed redundant socket ref and repeated auth-error dispatches; avoids duplicate group/history loading on connected route entry | Shared provider already owns/authenticates the same socket; reconnect history recovery retained | Low |
| [Group controller](../backend/src/controllers/groupController.js), [serializeMessage](../backend/src/services/groupService.js) | Reuse already-populated member names/avatars for history serialization | Removes per-message sender queries for current members; existing lookup fallback preserves former/deleted member behaviour | Low |
| [Notification delivery service](../backend/src/services/notificationService.js) | Skip delivery-only DB query when realtime is not attached | Persisted notification creation stays unchanged; no delivery exists to perform in that case | Low |
| [HTML entry](../frontend/index.html) | Removed link to nonexistent favicon.svg | No such asset exists; removes a broken resource request without replacing/changing the design | Low |
| [AdminRoute](../frontend/src/components/AdminRoute.jsx), requireAdmin, routed password placeholders, theme tokens, docs/public directories, all live APIs | Retained after reference/intent review | Planned security/features and design contracts must not be deleted merely for having no current page consumer | Retained |
| MongoDB collections, indexes and fields | Read-only inspection; no changes | Removal/schema changes require explicit approval; legacy sessions, stories and auditlogs kept | High if changed; not performed |
| Jest/nodemon dependency chain | Left unchanged; advisories documented below | Suggested forced downgrade/major change needs a separate compatibility review | Medium/high if changed; not performed |

Totals for this audit: **6 files removed, 2 source modules created, 1 empty directory removed,
1 unused exported function removed, 2 unused import bindings and 2 unused catch bindings removed, 2 redundant state
setters and 1 redundant ref removed, 1 direct dependency removed**. Context/hook and emotion
metadata definitions were relocated, not removed. No other unused local variables were found.
No authored images exist to delete: illustrations are live inline SVG components, profile
avatars are database URLs, and the only CSS file is imported by the entry point. Design-token
definitions are retained as the existing visual contract. No test or documentation files,
environment files, models, schema fields or registered API endpoints were removed.

Duplicate logic consolidated: socket auth-failure handling remains solely in the shared
provider; Profile reuses the existing emotion-type mapper; derived totals no longer have
parallel state; group history reuses existing sender data. Initial notification fetch and
reconnect refresh were intentionally retained because the latter recovers events missed
before socket authentication; deleting that request blindly could lose notifications.

### Dependency, database and remaining findings

Direct dependencies were verified through their runtime imports, tests, package scripts and
configuration, not static analysis alone. No redundant replacement for bcrypt, JWT,
cookie-parser, Axios, Socket.IO, Mongoose, Tailwind or the test tools was found. Current npm
registry metadata reports no deprecations for the 31 remaining installed direct dependency
versions (17 frontend, 14 backend). Lock metadata flags one deprecated transitive glob 10.5.0
under test-exclude. Current advisories concern glob/minimatch and propagate through Jest and
nodemon: [glob advisory](https://github.com/advisories/GHSA-3g3m-2fjr-6pw4),
[minimatch advisory](https://github.com/advisories/GHSA-g3hv-75wg-m249).
There are no reported high/critical findings. npm proposes a forced Jest downgrade to 29.7.0;
no forced downgrade, override or unrelated upgrade was performed. These development-tool
findings remain unresolved; review compatible upstream fixes separately. Production-only
npm audit reports zero advisories. No rate-limiting code was removed; adding actual login,
invitation and socket rate limits is a separate security enhancement requiring its own scope.

Read-only inspection found **zero orphaned ObjectId references in 11 checked relationships**:
emotion sender/recipient, group creator, membership group/user, message group/sender,
notification recipient/actor, invitation issuer/redeemer. Existing unique memberships and
sender/client-message IDs remain indexed. Notification references are polymorphic and remain
validated by the existing resolver and automated access-control tests. Duplicate-looking
user name/displayName fields and optional legacy fields were retained. No schema migration
scripts were executed. Environment files remain ignored by Git; no real env files are tracked.

No runtime req.session, express-session, connect-mongo, token localStorage or token
sessionStorage use remains. The pre-existing MongoDB sessions collection is inactive from
the application perspective and was left intact. Operational startup and error logs remain.
Historical documentation describing prior architecture remains as academic evidence.

Recommendations requiring separate work/approval: review the remaining development-tool
advisories; consider batched notification resolution and history pagination if data volume
grows; retain manual review before any collection/field deletion; preserve the existing
standalone MongoDB crash-consistency limitation until transactional deployment is approved.
Stories Feed currently has a database collection but no frontend route/model/controller;
administrator authorization guards exist but no production administrator page/API suite.
Those are pre-existing incomplete features, not cleanup regressions, and were not built or
removed during this audit. Password recovery/reset placeholders are also deliberately retained.

## Notifications

Notifications now uses the existing MongoDB feed with All Activity, Unread (including the
live unread count) and Hi Six filters. The page retains FeelTok's colours and typography,
with the subtitle "Stay connected to the moments that matter.", Recent activity,
emotion illustrations/group avatars or initials, relative timestamps, New indicators,
loading/error/empty states, and Mark all as read. Unread group-message notifications from
the same group are grouped into one row; its count is the actual number of underlying
unread records. The bell count counts those records, rather than grouped UI rows.

Selecting an emotion marks its notification read and opens a details dialog containing
sender, emotion, personal message and local timestamp. Selecting group-message or membership
activity marks the selected notification records read and opens the existing group chat.
The message API still verifies current membership. Removed groups/memberships and invalid
emotion references return unavailable details rather than exposing unrelated records.
Read status, readAt and updatedAt persist in MongoDB, and other open tabs receive read updates.

The existing notifications fields are retained: actorId is the activity sender; title/body
are the display text; referenceType/referenceId identify the related activity. The Mongoose
model now maintains updatedAt as well as createdAt. Existing records acquire updatedAt when
modified; no bulk backfill, new collection, destructive migration or new dependency was
needed. The inspected MongoDB validator permits the additional timestamp without changes.
New notifications default to unread. Backend activities create only emotion_received,
group_message and group_invite (used for being added to a group). The group creator and
message sender do not receive their own activity notifications. Existing legacy notification
categories remain visible in All Activity; no unrelated activities are generated.

### Notification APIs and realtime

| Endpoint | Purpose |
| --- | --- |
| GET /api/notifications?filter=all\|unread\|hi-six | Recipient-owned, enriched records sorted newest first, plus total unreadCount |
| GET /api/notifications/unread-count | Raw unread count for the authenticated user |
| PATCH /api/notifications/:id/read | Mark one owned record read |
| PATCH /api/notifications/read | Mark owned records from {ids:[...]} read, including a grouped notification |
| PATCH /api/notifications/read-all | Mark all current unread records belonging to this user read |

All routes require the existing JWT cookie. Writes use existing trusted-origin validation.
Mixed-owner read batches fail without partial updates. There is no notification creation
endpoint. New group creation saves one membership notification per distinct added member,
and existing emotion/message save paths save notifications before delivering them.

Socket.IO automatically joins user:<authenticatedUserId>; clients cannot choose or subscribe
to another user's room. Notification delivery revalidates the account and JWT before emitting.
notification:new carries the saved, safely resolved notification; notification:read carries
the exact marked IDs and read timestamp. The NotificationProvider in the authenticated shell
owns one socket shared with Messages. It merges records by ID, prevents late responses from
undoing read status, restores missed data on reconnect/visibility changes, and disconnects on
logout. New notifications and read events update the list and header bell immediately.
Persisted notification delivery can recover on refresh/reconnect if live delivery fails.

### Notification validation and changed files

All **195 tests across six suites pass**, including 25 new notification tests. The previous
group tests now expect the newly required membership notification and clean up its fixtures.
Coverage includes all six received emotions, membership and text/emotion group activity,
filters/counts/order, read persistence, mark-all and grouped read, ownership/authentication,
CSRF, invalid references, membership checks, real saved-before-delivery socket events,
user-room isolation, multi-tab read updates, duplicate group-send retries, relative times,
actual grouped counts and failed-write cleanup. Run npm test -- --runInBand in backend.
Frontend production build, focused lint on changed files and editor diagnostics pass.

Browser checks confirmed empty state, five live unread records appearing as three grouped
rows, accurate bell count, Hi Six filtering/details, grouped-message navigation/read,
membership navigation, mark-all, badge hiding, refresh/re-login persistence, and sending
text/Hi Six after navigating into Messages using the shared socket. Temporary fixtures
were removed after checking; the browser was signed out. No reference image was attached
to this request, so the UI follows the supplied layout description and existing styling.

Created:

- [Reference resolution and delivery service](../backend/src/services/notificationService.js)
- [Notification integration tests](../backend/tests/notification.test.js)
- [Shared notification/socket provider](../frontend/src/context/NotificationProvider.jsx), [context hook](../frontend/src/context/notificationContext.js)
- [Grouping/filtering and relative-time helpers](../frontend/src/utils/notificationUtils.js)

Modified:

- [Notification model](../backend/src/models/Notification.js), [controller](../backend/src/controllers/notificationController.js), [routes](../backend/src/routes/notificationRoutes.js)
- [Emotion controller](../backend/src/controllers/emotionController.js), [group controller](../backend/src/controllers/groupController.js), [group service](../backend/src/services/groupService.js), [Socket.IO server](../backend/src/socket.js)
- [Notifications page](../frontend/src/pages/Notifications.jsx), [header bell/shell](../frontend/src/components/AppShell.jsx), [shared-socket Messages integration](../frontend/src/pages/Messages.jsx), [notification API service](../frontend/src/services/notificationService.js)
- [Updated group tests](../backend/tests/group.test.js), this README

No files removed; no new environment variables. Run both existing development servers,
sign in with two registered users, send a Hi Six or create/message a shared group, and
check the recipient's bell, filters, details/navigation, read controls and refresh persistence.
The standalone MongoDB compensation limitation documented below still applies to activity
and notification writes across a process crash.

## Group messages

Messages supports group conversations only. Its two-panel interface lists the signed-in
user's active groups with name/avatar/initials, latest preview, timestamp and local name
filter. The plus button opens a modal with name, optional description and multi-member
selection using the existing debounced registered-user search. The creator is included
automatically; at least one other active registered member is required. Circles uses the
same group list API and creation modal, and opens the same chat records.

Group history is chronological, with incoming sender names, outgoing messages on the
right, local timestamps, loading/error/empty states and scrolling when near the latest
message. The Hi Six picker sends all six existing illustrations as coloured group cards.
Group emotion messages stay in messages; they do not create private conversations or
personal emotion activities in the dashboard/index/calendar.

### APIs and socket protocol

All group HTTP endpoints use the existing JWT-cookie authentication. Writes also use the
existing trusted-origin CSRF protection. Sender and creator identity always come from
authentication, never request fields. Unavailable/non-member groups return 403, malformed
inputs 400, conflicting client message IDs 409, and unauthenticated requests 401.

| Endpoint | Purpose |
| --- | --- |
| GET /api/groups | Authenticated user's active groups, member counts and latest messages |
| POST /api/groups | Create group from name, optional description and memberIds |
| GET /api/groups/:id/messages | Member-only chronological history and minimal member information |
| POST /api/groups/:id/messages | Member-only message save and socket broadcast; alternative to socket send |
| GET /api/users/search?q=... | Reused partial/case-insensitive active-user search for member selection |
| GET /api/notifications | Existing recipient-owned feed, extended to include group_message notifications |

The server attaches Socket.IO to the existing HTTP server. It accepts only CLIENT_URL,
authenticates the same HTTP-only JWT cookie, reloads the active account, disconnects at
token expiration, and rechecks account and membership on joins, sends and delivery.
Each group has its own group:<groupId> room. The Messages client joins its authorised
groups for previews, disconnects on unmount/logout, and rejoins/reloads history after
reconnection. There are no individual conversation rooms or direct-message endpoints.

| Event | Direction and payload |
| --- | --- |
| group:join | Client to server: {groupId}; acknowledgement {success,error?} |
| group:send | Client to server: {groupId,message}; acknowledgement {success,message,duplicate} or {success:false,error} |
| group:message | Server to authorised room members: saved message with minimal sender information |
| group:created | Server to selected members only: {groupId}; clients refresh their groups |

Text message payload: {messageType:"text",content,clientMessageId}. Content must contain
1–2000 characters. Hi Six payload: {messageType:"emotion",emotionType,clientMessageId},
where emotionType uses love, gratitude, apology, appreciation, mindfulness or thank_you.
clientMessageId is a random UUID generated by the client. The existing unique sender/ID
index prevents duplicate saves; retries reuse the ID, conflicting reuse is rejected,
and the UI merges history, broadcasts and acknowledgements by MongoDB message ID.
One group_message notification is saved for each other active registered member, with
referenceType message and referenceId pointing to the saved message. The Notifications
page displays these through its existing feed.

### Database compatibility and setup

No new collection names were introduced. New Mongoose models map to the pre-existing
groups, groupmembers and messages collections and match their inspected validators.
The existing unique (groupId,userId) membership index is retained. Message records retain
groupId, senderId, content, messageType, clientMessageId and timestamps; the only message
schema extension is messageType emotion plus optional emotionType. Old text messages
remain readable. User records and existing application data were not migrated or deleted.

The existing messages MongoDB validator previously accepted only text. Run this additive,
repeatable migration against each existing database before using group emotions:

```powershell
cd backend
node scripts/enableGroupEmotions.js
```

It preserves other validator rules, adds the emotion enum/field, and changes no records.
It has already been applied to the local application database. No new environment variables
are required; CLIENT_URL must exactly match the frontend origin. Install the updated lockfile
dependencies in both folders, then start the backend and frontend with their existing
npm run dev commands. The HTTP server must run through src/server.js to enable sockets.

Dependencies added: backend socket.io, frontend socket.io-client, and backend development
socket.io-client for integration tests. No dependencies removed for this feature.

The local database is standalone MongoDB. Group/member and message/notification writes use
compensating cleanup on write failure, without adding sessions or requiring transactions.
They are not atomic across a process crash. History loads the complete group conversation,
appropriate for this MVP; pagination and multi-server Socket.IO adapters are not included.
No design-reference image was attached to the group-messaging request; the interface follows
the requested panels and existing FeelTok styling rather than a verified image match.

### Group messaging verification and files

At the group-messaging stage, **170 tests in five suites passed**, including the prior 134 tests and 36 new group tests. The latest notification-stage total is 195 tests above.
Run npm test -- --runInBand in backend. New coverage includes creation, unique memberships,
active-user search/privacy, own-groups filtering, validation, JWT/origin checks, sender
spoofing/direct-message rejection, persistent chronological history, all six emotions,
notification ownership, sequential/concurrent duplicate retries, conflicting retries,
write-failure cleanup, expired/invalid/inactive socket authentication, real-time multi-user
delivery, room isolation, archived groups, membership/account revocation, and member-only
group-created events. Socket tests use real HTTP and Socket.IO servers in an isolated test
database. Frontend production build and focused lint checks pass.

Browser verification covered modal member search/selection, creation/opening, text send,
incoming text and all six emotions from a second authenticated socket, correct left/right
alignment for both accounts, nine messages surviving reload/login, group filter/no results,
shared Circles navigation and recipient notifications. All temporary browser records
(three users, one group, two memberships, nine messages and nine notifications) were removed;
existing application records were left intact. Browser is signed out after verification.

Created:

- [Group model](../backend/src/models/Group.js), [GroupMember model](../backend/src/models/GroupMember.js), [Message model](../backend/src/models/Message.js)
- [Shared group service](../backend/src/services/groupService.js), [group controller](../backend/src/controllers/groupController.js), [group routes](../backend/src/routes/groupRoutes.js), [socket server](../backend/src/socket.js)
- [Additive validator migration](../backend/scripts/enableGroupEmotions.js), [group integration tests](../backend/tests/group.test.js)
- [Group API service](../frontend/src/services/groupService.js), [shared creation modal](../frontend/src/components/CreateGroupModal.jsx)

Modified:

- [API app](../backend/src/app.js), [HTTP server startup](../backend/src/server.js), [notification feed controller](../backend/src/controllers/notificationController.js)
- [Messages](../frontend/src/pages/Messages.jsx), [Circles](../frontend/src/pages/Groups.jsx), [legacy group URL redirect](../frontend/src/pages/GroupDetail.jsx), [Notifications empty text](../frontend/src/pages/Notifications.jsx)
- [Reused recipient search/avatar](../frontend/src/components/RecipientSearch.jsx), now also accepting the member-search label
- [Backend manifest](../backend/package.json), [backend lockfile](../backend/package-lock.json), [frontend manifest](../frontend/package.json), [frontend lockfile](../frontend/package-lock.json), this README

No files removed for group messaging.

Manual check: sign into two browsers with different active users; create a group using +,
select the other user, then open Messages in both. Send text and each Hi Six emotion,
refresh/re-login and inspect history/notifications. A third non-member should see no group
and receive 403 from its history/send APIs. The automated tests cover these access checks.

## Recipient search and emotion sending

The dashboard searches registered users after two characters with a 300 ms debounce and
cancels stale requests. Matching is partial, case-insensitive and literal (regex syntax is
escaped). Results exclude the sender and inactive accounts, are limited to ten, and contain
only ID, display name and avatar. The dropdown supports keyboard selection, removal,
existing avatars/initials, loading, errors and no-match feedback.

Sending requires a selected registered recipient and a personal message. The existing
POST /api/emotions endpoint now accepts emotionType, recipientId and message. It validates
the recipient again, rejects self/inactive/missing recipients and caller-supplied identities,
and obtains recipientName from the database. Old records with label-only recipients remain
readable. The button displays Send Love, Send Gratitude, etc.; success updates sender history
immediately. Statistics and calendar fetch the saved records on navigation.

Each send creates an emotion_received notification using the existing notifications
collection and its existing validator fields: userId, actorId, type, title, body,
referenceType, referenceId, isRead, readAt and createdAt. The existing Notifications page
displays the authenticated recipient's emotion notifications. The Notifications implementation
above now adds read management, realtime in-app delivery and group activity; external push
notifications remain outside scope.

APIs:
- GET /api/users/search?q=... (new authenticated search)
- POST /api/emotions (updated existing sending endpoint)
- GET /api/notifications (new authenticated recipient-only emotion notification feed)

Local MongoDB is standalone, so the two writes use compensating cleanup when notification
creation is rejected. This handles normal write failures but is not a multi-document
transaction and cannot guarantee atomicity across a process crash. No authentication
sessions, dependencies, new application collection names or existing-record migrations were added.

Files changed for recipient search and sending:
- [User controller](../backend/src/controllers/userController.js), [user routes](../backend/src/routes/userRoutes.js)
- [Emotion controller](../backend/src/controllers/emotionController.js), [Express app](../backend/src/app.js)
- [Hi Six dashboard](../frontend/src/pages/HiSix.jsx), [Notifications page](../frontend/src/pages/Notifications.jsx)
- [User API client](../frontend/src/services/userService.js), [emotion API client](../frontend/src/services/emotionService.js)
- [User/search tests](../backend/tests/user.test.js), [emotion/notification tests](../backend/tests/emotion.test.js), this README

Created files:
- [Recipient autocomplete](../frontend/src/components/RecipientSearch.jsx)
- [Notification model](../backend/src/models/Notification.js), [controller](../backend/src/controllers/notificationController.js),
  [routes](../backend/src/routes/notificationRoutes.js), [frontend service](../frontend/src/services/notificationService.js)

Verification: all 134 automated tests passed. Coverage includes search matching, privacy,
result limits, inactive/self exclusion, literal query escaping, all six sends, invalid
recipients, recipient revalidation, notification ownership, rollback on rejected writes,
and legacy history compatibility. Prior recipient-free recording assertions were updated
to enforce the new required-recipient contract; existing history/statistics/calendar tests remain.
Build, focused frontend lint and browser checks passed. Browser checks covered debounce,
selection/removal, avatars, no matches, successful sending, updated sender data, recipient
notification display and refresh persistence. Temporary browser test data was removed.

## Dashboard, Emotions Index and Happiness Calendar

The existing Emotion model and six database enum values are preserved. The existing JWT
middleware protects every emotion route, and all queries use the authenticated database user.
There are no new collection names, schema migrations, dependencies or existing-record migrations.

Reused APIs:

| Endpoint | Behavior |
| --- | --- |
| POST /api/emotions | Validates emotionType, required recipientId and message (1-1000 characters); assigns userId/activityDate and resolves recipientName on the server, then creates a recipient notification. |
| GET /api/emotions | Returns the user's complete history ordered by activityDate descending, with no 50-record truncation. |
| GET /api/emotions?start=...&end=... | Uses the same history endpoint for a calendar range: start inclusive, end exclusive. The browser converts local month boundaries to UTC. |
| GET /api/emotions/stats | Returns all six category counts, including zero counts, totalCount and activeCategoryCount. |

The dashboard retains its selection, illustrations, colours and form layout. Successful
sending refreshes history immediately. History displays activityDate in local time and
survives reload/login. Emotions Index fetches actual counts whenever opened, displays all
categories even when empty, and computes percentages from the recorded totals.

The calendar uses activityDate and local date getters. It displays multiple distinct emotion
indicators per day, highlights today, counts unique active days, and lists all selected-day
activities with recipient, message and local time. The current-month query includes every
activity, including those beyond the old history limit. No personal reflections were added.

Modified files for this work:
- [Emotion controller](../backend/src/controllers/emotionController.js)
- [Emotion API client](../frontend/src/services/emotionService.js)
- [Dashboard's Hi Six content](../frontend/src/pages/HiSix.jsx)
- [Emotions Index](../frontend/src/pages/EmotionsIndex.jsx)
- [Happiness Calendar](../frontend/src/pages/Calendar.jsx)
- [Emotion tests](../backend/tests/emotion.test.js)
- This README

Created: [shared emotion/date helpers](../frontend/src/utils/emotionUtils.js).
The [Emotion model](../backend/src/models/Emotion.js), [routes](../backend/src/routes/emotionRoutes.js),
and [JWT middleware](../backend/src/middleware/authMiddleware.js) were reused unchanged.

Verification: all 109 tests across four suites passed, including 35 emotion/date tests.
Coverage includes all six types, recipient validation, invalid/readonly fields, histories
beyond 50 records, total/distinct/distribution calculations, authenticated isolation,
UTC range boundaries, local day grouping, and daylight-saving behavior.
Frontend build, focused lint, editor diagnostics and whitespace checks passed.
Browser checks confirmed six real recordings, nine persisted activities, six active
categories, three active days, multiple indicators, Day Details/empty states, weekday
alignment, refresh and re-login persistence. Temporary verification data was removed.

## Invitation-only registration

New users select Register using Invitation Code on the login page, enter their code, and
continue to registration after server validation. Opening /register directly redirects to
code entry. Refresh revalidates the code, and expiration hides the registration form.

Registration requires invitationCode in addition to displayName, email and password. The
backend independently checks that the stored code exists, is unused and unexpired. It
atomically claims the code before creating an account, preventing concurrent reuse, then
records usedBy and usedAt. A failed account creation releases its own claim. Verification
alone does not consume a code. New codes use cryptographic randomness; demo bypasses do
not exist. Existing accounts can continue to log in.

Verification: all 74 authentication, profile, and invitation integration tests passed.
Browser checks confirmed direct-route blocking, invalid-code rejection, registration after
validation, refresh revalidation, backend rejection of missing/reused codes, and creator
history showing Redeemed. Temporary test accounts and invitations were removed.

## Invitation expiry

New invitation codes expire 30 minutes after generation. Unused codes show Available
until their deadline and Expired afterward; redeemed codes remain Redeemed. The creator's
list includes expiry times and an Expired count, excludes expired codes from Available,
and hides their copy controls. Status updates automatically while the page is open.
The verification API rejects codes at or after their expiry time.

Expired records remain in history; no TTL deletion is configured. Existing codes retain
their previously stored expiry dates. Eight invitation integration tests, a browser check
with an advanced clock, frontend build, and focused lint passed.

## Profile editing

The profile page now saves display name, bio, and personal story through authenticated
`PATCH /api/users/me`. Display names require 2-100 characters; bio allows 500 and personal
story allows 5,000. Text is trimmed; blank optional fields are saved as null. The existing
name/displayName fields stay synchronized. Email, role, status, credentials, avatar, and
user IDs cannot be changed through this endpoint. It always updates the authenticated user.

Save changes shows progress and success only after MongoDB confirms the update. The sidebar
and profile header update immediately; refresh restores the saved values. Cancel discards
unsaved edits. Failed saves retain the draft and display an error. Existing styling and
emotion statistics remain in place.

Verification: 26 profile integration tests and 27 authentication tests passed. Browser checks
verified saving, refresh persistence, sidebar updates, Cancel, read-only email, and failed-save
handling. Frontend build and focused profile/service lint passed. Tests used separate databases
and a temporary browser account; the two original application accounts were not edited.

## Demo behavior cleanup

Sample groups, group activity, conversations, contacts, and mock notifications were removed.
Their routes retain the application theme and show an unavailable state until real functionality exists.
Simulated settings, profile saves, calendar reflections, and password recovery/reset were removed.
Profiles show the current user's saved data; the profile editor described above now persists changes.
Calendar month arrows without handlers,
the static unread-notification dot, the unused Remember me checkbox, and dashboard sprint/readiness
claims were removed. The invitation page now validates codes before opening registration.

Authentication, real invitation APIs, emotion recording/history/statistics, and the current-month
calendar remain connected to the backend. Emotion sending now requires a real recipient
and creates an in-app notification. Failed data requests show errors instead of zero/empty results. Clipboard success
appears only after the copy operation succeeds.

Required emotion categories, theme values, navigation labels, and deliberate test fixtures remain.
No existing application records were removed. A temporary browser-verification user and its one
emotion were cleaned up after checking persistence.

Verification: frontend build and focused lint passed; browser checks covered the affected routes,
unavailable states, real emotion persistence after refresh, and error states for failed activity/statistics
requests. Full frontend lint reports four remaining pre-existing issues in shared components/context.

## Run locally

Requirements: Node.js, npm, and a running MongoDB instance.

1. Run `npm.cmd install` in both `backend` and `frontend` (use `npm` on non-Windows systems).
2. Copy [backend/.env.example](../backend/.env.example) to `backend/.env` if it does not already exist.
3. Set `MONGO_URI` (or `MONGODB_URI`), `CLIENT_URL=http://localhost:5173`, `PORT=5000`,
   `NODE_ENV=development`, `JWT_EXPIRES_IN=24h`, and a random `JWT_SECRET` of at least 32 bytes.
   Generate a secret locally with `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"`.
4. In `backend`, run `npm.cmd run dev`.
5. In `frontend`, run `npm.cmd run dev`, then visit http://localhost:5173.

The frontend uses `VITE_API_URL=http://localhost:5000/api` by default. Use localhost consistently;
mixing localhost and 127.0.0.1 changes cookie/origin behavior. CLIENT_URL must be exactly one
origin, without a trailing slash. Secrets belong only in the ignored backend environment file.
Restart the backend after environment changes.

## Authentication workflow

- POST `/api/auth/register`: email, password, displayName, and a valid invitationCode.
  Extra role/status/credential fields are ignored. New users always have role `user`.
- POST `/api/auth/login`: email and password, with active account verification.
- Both issue `feeltok.auth` with HttpOnly, SameSite=Lax, Path=/ and a 24-hour lifetime.
  The JWT contains a user ID, expiration, issuer and audience; no role or password.
- GET `/api/auth/me` verifies the JWT, reloads the user, and returns explicitly allowed fields.
  React restores authentication here on refresh. Tokens are never stored in browser storage.
- POST `/api/auth/logout` clears the cookie with matching attributes. It works even when
  the token is expired. React clears user state after successful logout.
- Private emotion and invitation endpoints now use the verified database user.
- Administrator endpoints must chain `requireAuth, requireAdmin`. Future administrator
  pages must be nested under [AdminRoute](../frontend/src/components/AdminRoute.jsx).
  There are currently no administrator pages/endpoints; tests use a test-only route.
- All POST/PUT/PATCH/DELETE requests require `Origin` to equal CLIENT_URL. Missing,
  null, untrusted, or browser-reported cross-site origins receive 403. Command-line API
  clients must send that trusted Origin header too.
- Production HTTPS requires NODE_ENV=production, which enables Secure cookies.
  The configured frontend and API must be same-site for this SameSite=Lax architecture.

Stateless logout removes the browser cookie; it does not revoke a separately copied JWT.
A copied token remains valid until expiration unless the account is disabled/deleted or the
signing secret is rotated. No token blacklist, refresh tokens or session store is used.

## Existing data and role compatibility

The application accepts only `user` and `admin`. No existing account is automatically promoted.

From `backend`, run `node scripts/checkRoles.js` for read-only counts. Run
`node scripts/checkRoles.js --apply-schema` to update only the existing MongoDB role
validator while preserving its other rules. This never updates user documents.

The migration inspected the local database: two users, both with role `user`.
The old validator allowed `super_admin`; its allowed values were changed to `user/admin`.
No existing users, sessions, invitations, or other data were deleted or promoted.
If incompatible roles are found in another database, back up the records and review each
account manually. A reviewed legacy account can be demoted to `user`; granting `admin`
requires a separate explicit decision. Do not bulk-map legacy roles to administrator.

Registration now requires validation through the invitation screens/APIs.
The old public demo-code auto-creation bypass was removed. The public
`/invitation` URL provides code entry and verification. Existing session cookies no longer authenticate;
users need to log in again. Old MongoDB collections remain untouched.

## Verification

In `backend`: `npm.cmd test -- --runInBand`.
The Jest/Supertest suites use dedicated `FeelTOK_auth_test`, `FeelTOK_profile_test`,
`FeelTOK_invitation_test`, and `FeelTOK_emotion_test` databases, overriding the URI
database name. Optionally set MONGO_TEST_URI to another MongoDB server. It creates temporary
test accounts and removes only their recorded IDs afterward. It never drops a database.
All four backend test files now contain executable suites.

In `frontend`: `npm.cmd run build` and `npm.cmd run lint`.

Verified on 28 November 2026:
- 27 authentication integration tests passed against real MongoDB in the separate test database.
- Frontend production build passed; editor diagnostics and Git whitespace checks passed.
- Browser registration with an invitation, login, refresh persistence, logout redirect,
  and post-logout 401 were verified. The token was unavailable to page JavaScript and
  absent from localStorage/sessionStorage. The temporary browser account was removed.
- Full frontend lint still reports 10 pre-existing issues (unused imports, shared hook/
  component exports, and state-setting effects). Unrelated feature code was not changed.
- npm installation reported 19 moderate dependency advisories; broad dependency upgrades
  were not performed as part of the authentication migration.
- A real production HTTPS environment was not available. Secure cookie behavior was
  verified through automated response/header tests. Cookie metadata enumeration was
  unsupported by the integrated browser; automated tests checked all cookie attributes.

Manual checks:

1. Open /register directly and confirm redirect to /invitation. Use a code generated by an
   existing member, verify it, register, and reach the dashboard. Confirm the creator sees Redeemed.
2. Refresh the dashboard and confirm the account remains authenticated.
3. In browser developer tools, confirm the auth cookie is HttpOnly, Path=/, SameSite=Lax,
   with a 24-hour expiration; login/register JSON must contain no token or password hash.
4. Sign out, confirm redirect to /login, then revisit /dashboard and confirm access is denied.
5. Log back in; verify wrong-password and duplicate-registration errors.
6. Send a write request with an untrusted or missing Origin and confirm 403.
7. For administrator checks, use the automated test-only route; no admin UI is implemented.

## Authentication migration files

Created:
- [JWT configuration and user serializer](../backend/src/config/auth.js)
- [Trusted-origin middleware](../backend/src/middleware/originMiddleware.js)
- [Role inspection/schema script](../backend/scripts/checkRoles.js)
- [Administrator frontend guard](../frontend/src/components/AdminRoute.jsx)

Modified:
- [.gitignore](.gitignore), this README, [environment template](../backend/.env.example)
- [Backend manifest](../backend/package.json) and [lockfile](../backend/package-lock.json)
- [Express application](../backend/src/app.js)
- [Authentication controller](../backend/src/controllers/authController.js)
- [Authentication service](../backend/src/services/authService.js)
- [Authentication middleware](../backend/src/middleware/authMiddleware.js)
- [Authentication routes](../backend/src/routes/authRoutes.js)
- [User model](../backend/src/models/User.js)
- [Emotion controller](../backend/src/controllers/emotionController.js)
- [Invitation controller](../backend/src/controllers/inviteController.js)
- [Authentication tests](../backend/tests/auth.test.js)
- [Frontend routes](../frontend/src/App.jsx)
- [Application shell](../frontend/src/components/AppShell.jsx)
- [Protected-route guard](../frontend/src/components/ProtectedRoute.jsx)
- [Authentication context](../frontend/src/context/AuthContext.jsx)
- [Login](../frontend/src/pages/Login.jsx), [registration](../frontend/src/pages/Register.jsx)
- [Axios client](../frontend/src/services/api.js), [authentication API](../frontend/src/services/authService.js)
- Local ignored backend environment: generated JWT_SECRET, set JWT_EXPIRES_IN=24h,
  removed obsolete session settings without exposing credentials.

Removed: obsolete backend session configuration.
Dependencies added: jsonwebtoken, cookie-parser. Removed: express-session, connect-mongo.
