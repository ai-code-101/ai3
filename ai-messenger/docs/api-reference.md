# API Reference

Base URL (local dev): `http://localhost:8080/api`

All responses follow this envelope:
```json
{ "success": true, "message": "...", "data": { ... } }
```
or on error:
```json
{ "success": false, "message": "..." }
```

Authenticated routes require a header:
```
Authorization: Bearer <jwt>
```

---

## Auth

### POST /auth/register/user
Register a personal user account.

Request:
```json
{ "name": "Jane Doe", "email": "jane@example.com", "phone": "+254700000001", "password": "secret123" }
```
Response `201`:
```json
{ "success": true, "message": "User registered successfully",
  "data": { "token": "<jwt>", "user": { "id": "...", "name": "Jane Doe", "role": "user", ... } } }
```

### POST /auth/register/organization
Register a business account.

Request:
```json
{
  "organizationName": "ES Gaming Kenya",
  "email": "support@esgaming.co.ke",
  "phone": "+254700000002",
  "password": "secret123",
  "category": "Electronics",
  "description": "Gaming gear retailer based in Nairobi"
}
```
Response `201`: same shape, with `"organization"` instead of `"user"`.
New organizations default to `aiEnabled: false`, `selectedModel: "qwen2.5:3b"`.

### POST /auth/login
Request:
```json
{ "email": "jane@example.com", "password": "secret123", "accountType": "user" }
```
`accountType` is `"user"` or `"organization"`.
Response `200`: `{ token, user }` or `{ token, organization }`.

---

## Users

### GET /users/profile  *(auth required)*
Returns the authenticated user's profile.

### PUT /users/profile  *(auth required)*
```json
{ "name": "New Name", "profileImage": "https://..." }
```

---

## Organizations

### GET /organizations/search?q=term  *(public)*
Searches by organization name or category (case-insensitive substring match).
```json
{ "data": [ { "id": "...", "organizationName": "...", "description": "...", "category": "...", "profileImage": "" } ] }
```

### GET /organizations  *(public)*
Lists all organizations.

### GET /organizations/profile  *(auth required, organization only)*
Returns the authenticated organization's full profile + AI config.

### PUT /organizations/profile  *(auth required, organization only)*
```json
{ "organizationName": "...", "description": "...", "category": "...", "profileImage": "..." }
```

---

## Conversations

### POST /conversations  *(auth required, user only)*
Starts (or returns existing) conversation with an organization.
```json
{ "organizationId": "665f1b2c8a1e2f0012345678" }
```

### GET /conversations  *(auth required)*
Returns conversations for the authenticated account (filtered automatically
by role — a `user` sees their own chats, an `organization` sees its
customer chats), each enriched with the other party's display info:
```json
{
  "data": [
    {
      "id": "...",
      "conversationType": "human",
      "lastMessage": "Do you sell laptops?",
      "lastMessageAt": "2026-06-20T10:00:00Z",
      "with": { "id": "...", "organizationName": "ES Gaming Kenya", "category": "Electronics" }
    }
  ]
}
```

---

## Messages

### POST /messages  *(auth required)*
```json
{ "conversationId": "665f...", "content": "Do you sell laptops?" }
```
Stores the message, broadcasts it over WebSocket to the recipient, marks it
delivered if they're online, and — if the sender is a personal user and the
organization has AI mode enabled — asynchronously triggers an AI-generated
reply (delivered separately over WebSocket once ready, not in this response).

### GET /messages/:conversationId  *(auth required)*
Returns the full message history for a conversation the requester is a
participant in, and marks unseen messages addressed to the requester as
seen.

---

## AI

### POST /ai/generate  *(auth required, organization only)*
Manually request an AI-drafted reply without sending it — useful for a
human agent who wants a suggestion before replying.
```json
{ "organization_id": "665f...", "message": "Do you sell laptops?" }
```
Response:
```json
{ "data": { "reply": "Yes! We carry a wide range of laptops..." } }
```

### PUT /ai/settings  *(auth required, organization only)*
```json
{
  "aiEnabled": true,
  "selectedModel": "qwen2.5:3b",
  "temperature": 0.7,
  "maxTokens": 500,
  "knowledgeBase": "We sell laptops, phones, and accessories...",
  "systemPrompt": "Optional override of the default system prompt"
}
```
`selectedModel` must be one of: `qwen2.5:3b`, `llama3`, `mistral`, `gemma`.
`temperature` must be `0.0–1.0`. `maxTokens` must be `100–2000`.

---

## WebSocket — `/ws?token=<jwt>`

Connect with the JWT as a query parameter (browsers can't set custom
headers during the WS handshake easily).

### Server → Client events
```json
{ "type": "message:new", "data": { "id": "...", "conversationId": "...", "content": "...", "senderType": "user|organization|ai", ... } }
{ "type": "typing", "data": { "fromId": "...", "typing": true } }
{ "type": "presence", "data": { "id": "...", "online": true } }
```

### Client → Server events
```json
{ "type": "typing", "data": { "toId": "<other party id>", "typing": true } }
```

---

## AI Microservice (internal — called by the Go backend, not the frontend)

Base URL: `http://localhost:8000`

### POST /generate-reply
```json
{ "organization_id": "665f...", "message": "Do you sell laptops?" }
```
Response:
```json
{ "reply": "...", "model": "qwen2.5:3b", "organization_id": "665f..." }
```

### GET /health
```json
{ "status": "ok", "ollama_reachable": true, "default_model": "qwen2.5:3b" }
```

### GET /models
Lists models currently pulled in the connected Ollama instance.
