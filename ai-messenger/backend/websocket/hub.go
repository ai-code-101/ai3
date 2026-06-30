package websocket

import (
	"encoding/json"
	"log"
	"net/http"
	"sync"

	"ai-messenger-backend/utils"

	"github.com/gin-gonic/gin"
	"github.com/gorilla/websocket"
)

var upgrader = websocket.Upgrader{
	ReadBufferSize:  1024,
	WriteBufferSize: 1024,
	CheckOrigin: func(r *http.Request) bool {
		// Origin is already restricted by CORS at the HTTP layer; allow here.
		return true
	},
}

// Client represents a single authenticated WebSocket connection.
type Client struct {
	ID   string // user or organization id (hex)
	conn *websocket.Conn
	send chan []byte
}

// Event is the envelope sent over the wire to the frontend.
type Event struct {
	Type string      `json:"type"` // message:new | message:seen | typing | presence
	Data interface{} `json:"data"`
}

// Hub keeps track of connected clients keyed by their account id, allowing
// targeted delivery to a specific user or organization.
type Hub struct {
	mu      sync.RWMutex
	clients map[string]*Client
}

var GlobalHub = &Hub{clients: make(map[string]*Client)}

func (h *Hub) register(c *Client) {
	h.mu.Lock()
	h.clients[c.ID] = c
	h.mu.Unlock()
}

func (h *Hub) unregister(id string) {
	h.mu.Lock()
	delete(h.clients, id)
	h.mu.Unlock()
}

// SendToClient delivers an event to a specific user/organization id if connected.
// Returns false if the recipient is not currently online.
func (h *Hub) SendToClient(id string, event Event) bool {
	h.mu.RLock()
	client, ok := h.clients[id]
	h.mu.RUnlock()
	if !ok {
		return false
	}

	payload, err := json.Marshal(event)
	if err != nil {
		return false
	}

	select {
	case client.send <- payload:
		return true
	default:
		return false
	}
}

// IsOnline reports whether the given id currently has an active socket.
func (h *Hub) IsOnline(id string) bool {
	h.mu.RLock()
	defer h.mu.RUnlock()
	_, ok := h.clients[id]
	return ok
}

// ServeWS upgrades the HTTP connection to a WebSocket, authenticating via the
// "token" query parameter (since browsers can't set custom headers on the
// initial WS handshake easily).
func ServeWS(c *gin.Context) {
	tokenStr := c.Query("token")
	claims, err := utils.ParseToken(tokenStr)
	if err != nil {
		c.JSON(http.StatusUnauthorized, gin.H{"success": false, "message": "Invalid or missing token"})
		return
	}

	conn, err := upgrader.Upgrade(c.Writer, c.Request, nil)
	if err != nil {
		log.Println("websocket upgrade failed:", err)
		return
	}

	client := &Client{
		ID:   claims.UserID,
		conn: conn,
		send: make(chan []byte, 32),
	}

	GlobalHub.register(client)
	GlobalHub.broadcastPresence(client.ID, true)

	go client.writePump()
	client.readPump()
}

func (c *Client) readPump() {
	defer func() {
		GlobalHub.unregister(c.ID)
		GlobalHub.broadcastPresence(c.ID, false)
		c.conn.Close()
	}()

	for {
		_, msg, err := c.conn.ReadMessage()
		if err != nil {
			break
		}

		var incoming struct {
			Type string          `json:"type"`
			Data json.RawMessage `json:"data"`
		}
		if err := json.Unmarshal(msg, &incoming); err != nil {
			continue
		}

		switch incoming.Type {
		case "typing":
			var payload struct {
				ToID   string `json:"toId"`
				Typing bool   `json:"typing"`
			}
			if err := json.Unmarshal(incoming.Data, &payload); err == nil {
				GlobalHub.SendToClient(payload.ToID, Event{
					Type: "typing",
					Data: gin.H{"fromId": c.ID, "typing": payload.Typing},
				})
			}
		}
	}
}

func (c *Client) writePump() {
	for msg := range c.send {
		if err := c.conn.WriteMessage(websocket.TextMessage, msg); err != nil {
			break
		}
	}
}

func (h *Hub) broadcastPresence(id string, online bool) {
	h.mu.RLock()
	defer h.mu.RUnlock()
	event := Event{Type: "presence", Data: gin.H{"id": id, "online": online}}
	payload, _ := json.Marshal(event)
	for _, client := range h.clients {
		select {
		case client.send <- payload:
		default:
		}
	}
}
