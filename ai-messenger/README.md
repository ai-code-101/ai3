# AI Business Messenger

A WhatsApp-style messaging platform where personal users chat with business
accounts ("organizations"), and organizations can choose to have customer
messages answered automatically by a local AI model (via **Ollama**,
defaulting to **`qwen2.5:3b`**) instead of a human agent.

```
ai-messenger/
├── backend/        Go + Gin REST API, WebSocket hub, JWT auth, MongoDB
├── ai-service/      Python + FastAPI microservice that talks to Ollama
├── frontend/        React + Tailwind WhatsApp-style chat UI
├── docker-compose.yml
└── docs/            Architecture, API reference, dev plan
```

---

## 1. Architecture Overview

```
┌─────────────┐   HTTPS/WS    ┌──────────────┐   HTTP    ┌────────────────┐   HTTP   ┌─────────┐
│   React     │ ────────────► │  Go Backend  │ ────────► │  FastAPI AI    │ ───────► │ Ollama  │
│  Frontend   │ ◄──────────── │ (Gin + WS)   │ ◄──────── │  Service       │ ◄─────── │ qwen2.5 │
└─────────────┘               └──────┬───────┘           └───────┬────────┘          └─────────┘
                                      │                           │
                                      ▼                           ▼
                                 ┌─────────┐               ┌─────────────┐
                                 │ MongoDB │ ◄─────────────┤ (reads org  │
                                 │         │               │  settings)  │
                                 └─────────┘               └─────────────┘
```

**Message flow when AI mode is enabled:**

1. Customer sends a message → `POST /api/messages`
2. Go backend stores the message in MongoDB and broadcasts it over
   WebSocket to the organization (if a human is also watching).
3. Go backend checks `organization.aiEnabled`. If `true`, it asynchronously
   calls the Python AI service: `POST /generate-reply` with
   `{ organization_id, message }`.
4. The Python service loads the organization's knowledge base + AI
   settings from MongoDB directly, builds a grounded prompt, and calls
   Ollama's `/api/generate` endpoint with the configured model
   (`qwen2.5:3b` by default), temperature, and max tokens.
5. The reply is returned to the Go backend, stored as a message
   (`senderType: "ai"`), and pushed to the customer over WebSocket.
6. While step 4 is in flight, the customer sees an
   **"Organization is typing..."** indicator, sent as a `typing` WebSocket
   event.

**Design note — Socket.IO vs raw WebSocket:** the original spec listed
`Socket.IO Client` for the frontend, but the backend uses Go's
`gorilla/websocket`, which speaks the raw WebSocket protocol — not the
Socket.IO protocol (which layers its own handshake/framing on top of
WebSocket/HTTP long-polling and requires a Socket.IO-compatible server).
Connecting `socket.io-client` to a plain Gorilla WebSocket server will not
work. This project uses the browser's native `WebSocket` API on the
frontend instead, which is the correct counterpart to `gorilla/websocket`.
If you specifically need Socket.IO semantics (rooms, automatic fallback to
polling, ack callbacks), swap the Go backend to
`github.com/googollee/go-socket.io` and the frontend to `socket.io-client`.

---

## 2. Prerequisites

- Go 1.22+
- Node.js 18+ and npm
- Python 3.11+
- MongoDB (local install or Docker)
- [Ollama](https://ollama.com) installed and running, with the model pulled:
  ```bash
  ollama serve
  ollama pull qwen2.5:3b
  ```
- (Optional) Docker + Docker Compose, for the one-command setup

---

## 3. Quick Start — Docker Compose (recommended)

This assumes Ollama is already running on your **host** machine (e.g. your
existing WSL setup with `qwen2.5:3b` pulled) — Docker Compose is configured
to reach it via `host.docker.internal`.

```bash
cd ai-messenger
docker compose up --build
```

- Frontend: http://localhost:5173
- Backend API: http://localhost:8080
- AI service: http://localhost:8000
- MongoDB: localhost:27017

If you'd rather run Ollama *inside* Docker too, uncomment the `ollama`
service block at the bottom of `docker-compose.yml` and update
`ai-service`'s `OLLAMA_BASE_URL` to `http://ollama:11434`, then:

```bash
docker compose up --build
docker exec -it ai-messenger-ollama ollama pull qwen2.5:3b
```

---

## 4. Manual Local Setup (no Docker)

### 4.1 MongoDB
```bash
# if not already running
mongod --dbpath /path/to/data
```

### 4.2 Ollama
```bash
ollama serve
ollama pull qwen2.5:3b
```

### 4.3 AI Service (Python)
```bash
cd ai-service
python3 -m venv venv
source venv/bin/activate          # on WSL/Linux/macOS
pip install -r requirements.txt
cp .env.example .env              # adjust if needed
uvicorn app:app --host 0.0.0.0 --port 8000 --reload
```
Verify: http://localhost:8000/health should show `"ollama_reachable": true`.

### 4.4 Backend (Go)
```bash
cd backend
cp .env.example .env              # adjust JWT_SECRET etc.
go mod tidy
go run ./cmd
```
Verify: http://localhost:8080/health → `{"status":"ok"}`

### 4.5 Frontend (React)
```bash
cd frontend
cp .env.example .env
npm install
npm run dev
```
Visit: http://localhost:5173

---

## 5. Environment Variables

### backend/.env
| Variable | Description | Default |
|---|---|---|
| `PORT` | HTTP port | `8080` |
| `MONGO_URI` | MongoDB connection string | `mongodb://localhost:27017` |
| `MONGO_DB_NAME` | Database name | `ai_messenger` |
| `JWT_SECRET` | Secret for signing JWTs — **change in production** | — |
| `JWT_EXPIRY_HOURS` | Access token lifetime | `24` |
| `AI_SERVICE_URL` | Base URL of the Python AI service | `http://localhost:8000` |
| `FRONTEND_ORIGIN` | Allowed CORS origin | `http://localhost:5173` |

### ai-service/.env
| Variable | Description | Default |
|---|---|---|
| `OLLAMA_BASE_URL` | Ollama server URL | `http://localhost:11434` |
| `DEFAULT_MODEL` | Fallback model name | `qwen2.5:3b` |
| `MONGO_URI` | MongoDB connection string | `mongodb://localhost:27017` |
| `MONGO_DB_NAME` | Database name | `ai_messenger` |
| `REQUEST_TIMEOUT_SECONDS` | Ollama request timeout | `60` |

### frontend/.env
| Variable | Description |
|---|---|
| `VITE_API_BASE_URL` | Go backend REST base URL |
| `VITE_WS_BASE_URL` | Go backend WebSocket base URL |

---

## 6. MongoDB Collections

See `docs/database-schema.md` for full field-level documentation. Summary:

- `users` — personal accounts
- `organizations` — business accounts, including AI configuration
- `conversations` — one per (user, organization) pair
- `messages` — all chat messages, `senderType` is `user` | `organization` | `ai`
- `ai_settings` — denormalized AI config per organization (mirrors fields
  also stored directly on the `organizations` document for fast reads)

---

## 7. API Reference

See `docs/api-reference.md` for the full endpoint list with request/response
examples.

---

## 8. Security Notes

- Passwords are hashed with bcrypt (cost factor: library default, 10).
- JWT access tokens expire after 24 hours (configurable).
- `/api/auth/*` and `/api/ai/*` routes are rate-limited per IP.
- Role-based access control: only `organization` accounts can enable AI
  mode, configure AI settings, or access organization-only endpoints;
  only `user` accounts can initiate new conversations.
- CORS is restricted to `FRONTEND_ORIGIN`.
- **Before deploying to production**: rotate `JWT_SECRET` to a long random
  value, put MongoDB behind authentication, and put the Go backend + AI
  service behind a reverse proxy (e.g. Nginx/Caddy) with TLS.

---

## 9. Known Limitations / Future Work

These map to the "Future Features" in the original spec and are not yet
implemented — they're good next milestones:

- Voice messages, image uploads, file sharing
- Multiple human agents per organization (currently one org account = one agent identity)
- AI training dashboard / fine-tuning workflow
- Sentiment analysis & deeper customer analytics
- Multi-language AI support
- Native mobile apps

---

## 10. Troubleshooting

**AI replies aren't showing up:**
1. Check `http://localhost:8000/health` — is `ollama_reachable` true?
2. Confirm the model is pulled: `ollama list` should show `qwen2.5:3b`.
3. Check the AI service logs for `OllamaError` — it will tell you exactly
   what went wrong (connection refused, model not found, timeout, etc.)
4. Confirm the organization has `aiEnabled: true` (toggle it in the AI
   Settings page, or check the `organizations` collection directly).

**WebSocket won't connect:**
- The token is passed as a query parameter: `ws://.../ws?token=...` —
  make sure you're logged in (token stored in `localStorage`).
- Check the Go backend logs for `websocket upgrade failed`.

**"dict has no attribute" type errors from the AI service:**
- This was a known footgun in early versions: Ollama's HTTP API returns a
  plain JSON object (Python `dict`), so the reply text must be read with
  `data["response"]`, not `data.response`. `ollama_client.py` already
  handles this correctly with `.get("response")` — if you modify it, keep
  that dict-style access.
