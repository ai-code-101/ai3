# Step-by-Step Development Plan

This is the suggested build order if you're extending or re-implementing
this project piece by piece (e.g. for learning, or to adapt it to your own
infrastructure).

## Phase 1 — Foundations
1. Stand up MongoDB and confirm connectivity.
2. Scaffold the Go backend (`config`, `database`, `models`) and confirm
   `/health` returns 200.
3. Implement `users` and `organizations` registration + login with bcrypt
   + JWT. Write a couple of manual curl tests for each.
4. Add `AuthRequired` / `RequireRole` middleware and confirm protected
   routes reject missing/invalid tokens.

## Phase 2 — Core Messaging (human-to-human first)
5. Implement `conversations` create/list endpoints.
6. Implement `messages` send/list endpoints (no AI yet, no WebSocket yet —
   just REST + MongoDB).
7. Add the Gorilla WebSocket hub (`/ws`) and wire `SendMessage` to
   broadcast over it. Test with two browser tabs (one user, one org).
8. Add typing indicators and online presence over the same socket.

## Phase 3 — AI Service
9. Stand up the FastAPI service skeleton (`/health`) and confirm it can
   reach both MongoDB and Ollama independently.
10. Implement `knowledge_base.py` to pull an organization's settings.
11. Implement `prompt_builder.py` to construct a grounded prompt.
12. Implement `ollama_client.py` against Ollama's `/api/generate`.
    **Watch for the dict-vs-object footgun**: `requests`'s `.json()`
    returns a `dict`, so always use `data["response"]` / `data.get("response")`,
    never `data.response`.
13. Wire `/generate-reply` end-to-end and test with `curl` before touching
    the Go side.

## Phase 4 — Connecting AI to Messaging
14. Add `services/ai_client.go` in the Go backend to call the Python
    service.
15. In `SendMessage`, after storing a user's message, check
    `organization.aiEnabled` and, if true, call the AI service
    asynchronously (`go handleAIReply(...)`) so the HTTP response to the
    sender isn't blocked on model latency.
16. Broadcast a `typing` event before/after the AI call so the frontend can
    show "Organization is typing...".
17. Store the AI's reply as a message with `senderType: "ai"` and broadcast
    it.

## Phase 5 — Frontend
18. Scaffold Vite + React + Tailwind, set up routing and the Auth context.
19. Build Login/Register pages for both account types.
20. Build the native WebSocket context (`SocketContext`) — remember this
    is a *raw* WebSocket connection, not Socket.IO, matching the Gorilla
    WebSocket backend.
21. Build the conversation list + chat window components.
22. Wire typing indicators and real-time message delivery through the
    socket context.
23. Build the organization's AI Settings page (model picker, temperature /
    max tokens sliders, knowledge base textarea).

## Phase 6 — Hardening
24. Add rate limiting to `/auth/*` and `/ai/*`.
25. Add MongoDB indexes (unique email/phone, text search, message lookup).
26. Add input validation everywhere (`binding:"required"` tags, range
    checks on temperature/maxTokens/model whitelist).
27. Containerize each service and wire `docker-compose.yml`.

## Phase 7 — Future Features (not yet implemented)
28. Image/file messages (extend `messageType`, add object storage).
29. Multiple human agents per organization (separate `agents` collection
    referencing an `organizationId`, with per-agent presence).
30. Sentiment analysis on customer messages (could run as a side-effect in
    the AI service, storing a `sentiment` field per message).
31. Multi-language AI support (detect language, adjust the system prompt).
32. Mobile apps (the REST + WebSocket API is already mobile-agnostic).
