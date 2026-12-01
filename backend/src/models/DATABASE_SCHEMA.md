# FeelTok database schema

Verified on 1 December 2026 against the Mongoose models and the configured MongoDB
collection validators/indexes. This file documents the existing database; it does not
create collections, change validators or modify records.

## Conventions

- MongoDB generates `_id` for each document. Application models use `ObjectId` identities.
- `Date` values are BSON dates stored as UTC instants; the frontend displays local time.
- References are logical relationships, not database-enforced foreign keys. Controllers,
  services and authentication middleware enforce ownership and membership.
- All seven application models have `createdAt` and `updatedAt` timestamps except
  `groupmembers`, which uses `joinedAt`.
- Mongoose also maintains `__v` on `users`, `emotions` and `invitations`. The other four
  application models disable the version key. The user's serialized API data excludes `__v`.
- “Required” below refers to the Mongoose model unless explicitly identified as a MongoDB
  validator rule. Defaults do not by themselves make fields required.

## Relationships

```mermaid
erDiagram
    users ||--o{ emotions : sends
    users o|--o{ emotions : receives
    users ||--o{ groups : creates
    users ||--o{ groupmembers : joins
    groups ||--o{ groupmembers : contains
    groups ||--o{ messages : contains
    users ||--o{ messages : sends
    users ||--o{ notifications : receives
    users o|--o{ notifications : acts
    users o|--o{ invitations : issues
    users o|--o{ invitations : redeems
```

`notifications.referenceId` is polymorphic: its target depends on `referenceType`.
Group messages always belong to a group; there is no direct-message collection/model.

## 1. users

Model: [User.js](./User.js). Stores registered accounts and editable profiles.

| Field | Type | Required | Default / rules |
| --- | --- | --- | --- |
| `_id` | ObjectId | Automatic | User identity |
| `name` | String | Yes | Trimmed; registration/profile edits synchronize it with displayName |
| `displayName` | String | No | Trimmed; API display falls back to name |
| `email` | String | Yes | Unique, lowercase, trimmed |
| `passwordHash` | String | Yes | bcrypt hash; excluded from ordinary queries and JSON serialization |
| `bio` | String or null | No | null |
| `personalStory` | String or null | No | null |
| `avatarUrl` | String or null | No | null |
| `role` | String | No | user; enum: user, admin |
| `status` | String | No | active; enum: active, suspended |
| `lastLoginAt` | Date or null | No | null; retained field, not currently updated by login |
| `createdAt`, `updatedAt` | Date | Automatic | Mongoose timestamps |

MongoDB additionally requires `role` and `status`. Its current validator does not explicitly
list `displayName`, but permits additional properties. Registration assigns role `user` on
the server; users cannot promote themselves. Profile updates allow only displayName, bio
and personalStory. A profile's personalStory is not a Stories Feed document.

## 2. emotions

Model: [Emotion.js](./Emotion.js). Stores personal Hi Six activities sent to users.

| Field | Type | Required | Default / rules |
| --- | --- | --- | --- |
| `_id` | ObjectId | Automatic | Activity identity |
| `userId` | ObjectId → users | Yes | Authenticated sender |
| `emotionType` | String | Yes | One of the six values below |
| `recipientId` | ObjectId → users or null | No | null in schema for historical compatibility |
| `recipientName` | String or null | No | null; current sends copy the registered recipient's display name |
| `message` | String | Yes | Maximum 1000 characters |
| `activityDate` | Date | Yes | Current server time |
| `createdAt`, `updatedAt` | Date | Automatic | Mongoose timestamps |

| Stored enum value | UI label |
| --- | --- |
| `love` | Love |
| `gratitude` | Gratitude |
| `apology` | Apology |
| `appreciation` | Appreciation |
| `mindfulness` | Mindfulness |
| `thank_you` | Thank you |

The UI identifier `thank-you` maps to stored value `thank_you`. Current API sends require
an active registered recipient other than the sender, even though the schema permits null
for existing label-only records. Dashboard history, Emotions Index and Happiness Calendar
use this collection. Group Hi Six cards are stored in messages instead.

## 3. groups

Model: [Group.js](./Group.js).

| Field | Type | Required | Default / rules |
| --- | --- | --- | --- |
| `_id` | ObjectId | Automatic | Group identity |
| `name` | String | Yes | Trimmed; maximum 100 characters |
| `description` | String or null | No | null; maximum 1000 characters |
| `createdBy` | ObjectId → users | Yes | Authenticated creator |
| `avatarUrl` | String or null | No | null |
| `status` | String | No | active; enum: active, archived |
| `createdAt`, `updatedAt` | Date | Automatic | Mongoose timestamps |

MongoDB additionally requires `status`. The creation API requires a name of 2–100 characters
and 1–50 other active registered members. It includes the creator automatically.

## 4. groupmembers

Model: [GroupMember.js](./GroupMember.js). Represents the many-to-many user/group relationship.

| Field | Type | Required | Default / rules |
| --- | --- | --- | --- |
| `_id` | ObjectId | Automatic | Membership identity |
| `groupId` | ObjectId → groups | Yes | Associated group |
| `userId` | ObjectId → users | Yes | Member |
| `role` | String | No | member; enum: owner, admin, member |
| `joinedAt` | Date | No | Current server time |

MongoDB additionally requires `role` and `joinedAt`. Unique `(groupId, userId)` prevents
duplicate membership. The creator receives owner membership. Group membership roles are
distinct from account roles (`users.role`); group ownership does not grant platform admin access.

## 5. messages

Model: [Message.js](./Message.js). Group text and Hi Six messages only.

| Field | Type | Required | Default / rules |
| --- | --- | --- | --- |
| `_id` | ObjectId | Automatic | Message identity |
| `groupId` | ObjectId → groups | Yes | Authorised group |
| `senderId` | ObjectId → users | Yes | Authenticated sender |
| `content` | String | Yes | Maximum 2000 characters; text or generated emotion label |
| `messageType` | String | Yes | Enum: text, emotion |
| `emotionType` | String or null | No | null; same six emotion values as emotions |
| `clientMessageId` | String or null | No | null; API requires a retry/deduplication identifier |
| `createdAt`, `updatedAt` | Date | Automatic | Mongoose timestamps |

Application rules: text messages require nonblank content and no emotionType. Emotion
messages require a valid emotionType; the server generates content. Sending/history/socket
room access requires current membership in an active group. The partial unique index on
`(senderId, clientMessageId)` applies when clientMessageId is a string.

## 6. notifications

Model: [Notification.js](./Notification.js).

| Field | Type | Required | Default / rules |
| --- | --- | --- | --- |
| `_id` | ObjectId | Automatic | Notification identity |
| `userId` | ObjectId → users | Yes | Recipient |
| `actorId` | ObjectId → users or null | No | null; activity sender/creator |
| `type` | String | Yes | emotion_received, group_message, group_invite, story_activity, system |
| `title` | String | Yes | Display heading |
| `body` | String | Yes | Display text / personal message |
| `referenceType` | String or null | No | null; related record category |
| `referenceId` | ObjectId or null | No | null; related record identity |
| `isRead` | Boolean | No | false |
| `readAt` | Date or null | No | null; set when marked read |
| `createdAt`, `updatedAt` | Date | Automatic | Mongoose timestamps |

MongoDB additionally requires `isRead`. Its validator permits the model's updatedAt field
as an additional property. Existing records may lack updatedAt until changed.

| Generated activity | type | referenceType | referenceId target |
| --- | --- | --- | --- |
| Personal emotion received | emotion_received | emotion | emotions._id |
| Group text or emotion message | group_message | message | messages._id |
| Added to a group | group_invite | group | groups._id |

The resolver also supports legacy group-message notifications referencing a group directly.
Only the first three activity types are currently generated. story_activity/system remain
schema-compatible categories. Read/unread state is stored per record; grouping multiple
unread messages for the same group is a UI operation, not a separate database document.

## 7. invitations

Model: [Invitation.js](./Invitation.js).

| Field | Type | Required | Default / rules |
| --- | --- | --- | --- |
| `_id` | ObjectId | Automatic | Invitation identity |
| `code` | String | Yes | Unique, uppercase, trimmed |
| `issuedBy` | ObjectId → users or null | No | null |
| `usedBy` | ObjectId → users or null | No | null |
| `isUsed` | Boolean | No | false |
| `expiresAt` | Date | No | Generation time plus 30 minutes |
| `usedAt` | Date or null | No | null |
| `createdAt`, `updatedAt` | Date | Automatic | Mongoose timestamps |

Registration atomically claims an unused, unexpired code before account creation. Expired
invitations remain available in issuer history: this collection has no TTL deletion index.
There is currently no MongoDB collection validator; Mongoose and application rules validate it.

## Indexes observed in MongoDB

All collections have the standard unique `_id` index. Other indexes below are the actual
inspected database indexes; some were provisioned outside the current Mongoose models.
`1` means ascending and `-1` means descending.

| Collection | Additional indexes |
| --- | --- |
| users | `{email:1}` unique |
| emotions | `{userId:1}`, `{userId:1,activityDate:-1}`, `{userId:1,emotionType:1}` |
| groups | `{createdBy:1}` |
| groupmembers | `{groupId:1,userId:1}` unique; `{userId:1,groupId:1}` |
| messages | `{groupId:1,createdAt:-1,_id:-1}`; `{senderId:1,clientMessageId:1}` unique where clientMessageId is a string |
| notifications | `{userId:1,createdAt:-1}`; `{userId:1,isRead:1,createdAt:-1}` |
| invitations | `{code:1}` unique |

## Existing collections without active Mongoose models

These collections were observed in MongoDB and remain untouched. No missing model or
feature is implied to be implemented by documenting its existing validator.

### stories — planned Stories Feed

Required by MongoDB: authorId (ObjectId → users), title (String), content (String),
emotionType (the six-value enum), visibility (public or hidden), isCurated (Boolean).
Other declared fields: `_id` (ObjectId), createdAt and updatedAt (Date).

Indexes: `{visibility:1,createdAt:-1}`, `{emotionType:1,visibility:1}`,
`{authorId:1,createdAt:-1}`.

### auditlogs — reserved audit data

Required by MongoDB: action (String), outcome (success or failure).
Other declared fields: `_id` (ObjectId), actorId (ObjectId → users or null), targetType
(String or null), targetId (ObjectId or null), metadata (Object), createdAt (Date).
targetId is a polymorphic reference interpreted with targetType.

Indexes: `{actorId:1,createdAt:-1}`, `{action:1,createdAt:-1}`.

### sessions — legacy collection

No collection validator or active Mongoose model exists. The observed indexes are `_id`
and `{expires:1}` with expireAfterSeconds 0 (TTL). The exact historical document shape
is not asserted here because there is no current schema contract for it.

Current authentication uses a JWT in an HTTP-only cookie and does not read or write this
collection. Its presence does not mean server-side session authentication is enabled.
