# MongoDB Database Schema

Database name: `ai_messenger` (configurable via `MONGO_DB_NAME`)

## users
| Field | Type | Notes |
|---|---|---|
| `_id` | ObjectId | |
| `name` | string | |
| `email` | string | unique index |
| `phone` | string | unique index, platform identifier |
| `passwordHash` | string | bcrypt, never returned to client |
| `role` | string | always `"user"` |
| `profileImage` | string | optional |
| `online` | bool | maintained by WebSocket presence events |
| `lastSeen` | datetime | |
| `createdAt` / `updatedAt` | datetime | |

## organizations
| Field | Type | Notes |
|---|---|---|
| `_id` | ObjectId | |
| `organizationName` | string | |
| `email` | string | unique index |
| `phone` | string | unique index |
| `passwordHash` | string | bcrypt |
| `category` | string | text-indexed for search |
| `description` | string | text-indexed for search |
| `profileImage` | string | optional |
| `role` | string | always `"organization"` |
| `aiEnabled` | bool | toggles AI auto-reply |
| `selectedModel` | string | one of `qwen2.5:3b`, `llama3`, `mistral`, `gemma` |
| `temperature` | float | `0.0–1.0` |
| `maxTokens` | int | `100–2000` |
| `knowledgeBase` | string | free-text business info fed into AI prompts |
| `createdAt` / `updatedAt` | datetime | |

## conversations
| Field | Type | Notes |
|---|---|---|
| `_id` | ObjectId | |
| `participants` | [string] | `[userIdHex, organizationIdHex]`, kept for flexible querying |
| `userId` | ObjectId | |
| `organizationId` | ObjectId | |
| `conversationType` | string | `"human"` or `"ai"` (currently always created as `"human"`; AI involvement is per-message via `senderType`) |
| `lastMessage` | string | denormalized for conversation list previews |
| `lastMessageAt` | datetime | |
| `createdAt` / `updatedAt` | datetime | |

Unique pairing of `(userId, organizationId)` is enforced at the application
level in `CreateConversation` (returns the existing conversation instead of
creating a duplicate).

## messages
| Field | Type | Notes |
|---|---|---|
| `_id` | ObjectId | |
| `conversationId` | ObjectId | indexed together with `timestamp` |
| `senderId` | string | hex id of the sender (user or organization) |
| `senderType` | string | `"user"` \| `"organization"` \| `"ai"` |
| `receiverId` | string | hex id of the recipient |
| `content` | string | |
| `messageType` | string | `"text"` (room to extend to `"image"`, `"file"`, etc.) |
| `delivered` | bool | true if the recipient was online at send time |
| `seen` | bool | flipped to true when the recipient fetches the thread |
| `timestamp` | datetime | |

## ai_settings
A denormalized mirror of the AI-related fields on `organizations`, as
specified in the original schema. Kept in sync by `UpdateAISettings`
(upserted on every settings change). Useful if you want to evolve AI
configuration independently of the core organization profile later (e.g.
versioned settings, per-channel overrides) without migrating the
`organizations` collection.

| Field | Type | Notes |
|---|---|---|
| `_id` | ObjectId | |
| `organizationId` | ObjectId | |
| `model` | string | |
| `temperature` | float | |
| `maxTokens` | int | |
| `systemPrompt` | string | optional override of the default system prompt |
| `updatedAt` | datetime | |

## Indexes created on startup
- `users.email` (unique), `users.phone` (unique)
- `organizations.email` (unique), `organizations.phone` (unique)
- `organizations.organizationName` + `organizations.category` (text index, for search)
- `messages.conversationId` + `messages.timestamp` (compound, for fast thread loading)
