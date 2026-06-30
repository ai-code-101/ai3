package handlers

import (
	"context"
	"log"
	"net/http"
	"time"

	"ai-messenger-backend/database"
	"ai-messenger-backend/models"
	"ai-messenger-backend/services"
	"ai-messenger-backend/utils"
	ws "ai-messenger-backend/websocket"

	"github.com/gin-gonic/gin"
	"go.mongodb.org/mongo-driver/bson"
	"go.mongodb.org/mongo-driver/bson/primitive"
)

type SendMessageRequest struct {
	ConversationID string `json:"conversationId" binding:"required"`
	Content        string `json:"content" binding:"required"`
}

// SendMessage handles POST /api/messages.
// Flow: store message -> broadcast to recipient -> if org has AI enabled and
// sender is the user, asynchronously call the AI service, store the reply,
// and broadcast it too.
func SendMessage(c *gin.Context) {
	senderIDStr, _ := c.Get("userId")
	role, _ := c.Get("role")

	var req SendMessageRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		utils.Error(c, http.StatusBadRequest, "Invalid input")
		return
	}

	convoID, err := primitive.ObjectIDFromHex(req.ConversationID)
	if err != nil {
		utils.Error(c, http.StatusBadRequest, "Invalid conversation id")
		return
	}

	ctx, cancel := context.WithTimeout(context.Background(), 5*time.Second)
	defer cancel()

	var convo models.Conversation
	if err := database.Collection("conversations").FindOne(ctx, bson.M{"_id": convoID}).Decode(&convo); err != nil {
		utils.Error(c, http.StatusNotFound, "Conversation not found")
		return
	}

	var senderType, receiverID string
	if role == models.RoleUser {
		if convo.UserID.Hex() != senderIDStr.(string) {
			utils.Error(c, http.StatusForbidden, "Not a participant in this conversation")
			return
		}
		senderType = models.SenderUser
		receiverID = convo.OrganizationID.Hex()
	} else {
		if convo.OrganizationID.Hex() != senderIDStr.(string) {
			utils.Error(c, http.StatusForbidden, "Not a participant in this conversation")
			return
		}
		senderType = models.SenderOrg
		receiverID = convo.UserID.Hex()
	}

	now := time.Now()
	msg := models.Message{
		ConversationID: convoID,
		SenderID:       senderIDStr.(string),
		SenderType:     senderType,
		ReceiverID:     receiverID,
		Content:        req.Content,
		MessageType:    models.MessageTypeText,
		Delivered:      false,
		Seen:           false,
		Timestamp:      now,
	}

	res, err := database.Collection("messages").InsertOne(ctx, msg)
	if err != nil {
		utils.Error(c, http.StatusInternalServerError, "Failed to send message")
		return
	}
	msg.ID = res.InsertedID.(primitive.ObjectID)
	msg.Delivered = ws.GlobalHub.IsOnline(receiverID)

	_, _ = database.Collection("conversations").UpdateOne(ctx, bson.M{"_id": convoID}, bson.M{
		"$set": bson.M{"lastMessage": req.Content, "lastMessageAt": now, "updatedAt": now},
	})

	// Broadcast to recipient in real time.
	ws.GlobalHub.SendToClient(receiverID, ws.Event{Type: "message:new", Data: msg})

	utils.Success(c, http.StatusCreated, "Message sent", msg)

	// If the sender is the personal user and the organization has AI mode
	// enabled, kick off AI generation asynchronously so the HTTP response
	// to the sender isn't blocked on model latency.
	if senderType == models.SenderUser {
		go handleAIReply(convo, req.Content)
	}
}

// handleAIReply checks the organization's AI settings and, if enabled,
// requests a reply from the Python AI service, persists it, and pushes it
// to both parties over WebSocket.
func handleAIReply(convo models.Conversation, customerMessage string) {
	ctx, cancel := context.WithTimeout(context.Background(), 10*time.Second)
	defer cancel()

	var org models.Organization
	if err := database.Collection("organizations").FindOne(ctx, bson.M{"_id": convo.OrganizationID}).Decode(&org); err != nil {
		log.Println("handleAIReply: organization lookup failed:", err)
		return
	}

	if !org.AIEnabled {
		return // human agent will reply manually
	}

	// Notify the customer that the organization (AI) is "typing".
	ws.GlobalHub.SendToClient(convo.UserID.Hex(), ws.Event{
		Type: "typing",
		Data: gin.H{"fromId": convo.OrganizationID.Hex(), "typing": true},
	})

	reply, err := services.GenerateAIReply(convo.OrganizationID.Hex(), customerMessage)

	ws.GlobalHub.SendToClient(convo.UserID.Hex(), ws.Event{
		Type: "typing",
		Data: gin.H{"fromId": convo.OrganizationID.Hex(), "typing": false},
	})

	if err != nil {
		log.Println("handleAIReply: AI service error:", err)
		reply = "Sorry, our assistant is temporarily unavailable. A human agent will respond shortly."
	}

	now := time.Now()
	aiMsg := models.Message{
		ConversationID: convo.ID,
		SenderID:       convo.OrganizationID.Hex(),
		SenderType:     models.SenderAI,
		ReceiverID:     convo.UserID.Hex(),
		Content:        reply,
		MessageType:    models.MessageTypeText,
		Delivered:      ws.GlobalHub.IsOnline(convo.UserID.Hex()),
		Seen:           false,
		Timestamp:      now,
	}

	insertCtx, cancel2 := context.WithTimeout(context.Background(), 5*time.Second)
	defer cancel2()

	res, err := database.Collection("messages").InsertOne(insertCtx, aiMsg)
	if err != nil {
		log.Println("handleAIReply: failed to store AI reply:", err)
		return
	}
	aiMsg.ID = res.InsertedID.(primitive.ObjectID)

	_, _ = database.Collection("conversations").UpdateOne(insertCtx, bson.M{"_id": convo.ID}, bson.M{
		"$set": bson.M{"lastMessage": reply, "lastMessageAt": now, "updatedAt": now},
	})

	ws.GlobalHub.SendToClient(convo.UserID.Hex(), ws.Event{Type: "message:new", Data: aiMsg})
}

// GetMessages handles GET /api/messages/:conversationId
func GetMessages(c *gin.Context) {
	convoIDStr := c.Param("conversationId")
	convoID, err := primitive.ObjectIDFromHex(convoIDStr)
	if err != nil {
		utils.Error(c, http.StatusBadRequest, "Invalid conversation id")
		return
	}

	requesterID, _ := c.Get("userId")
	role, _ := c.Get("role")

	ctx, cancel := context.WithTimeout(context.Background(), 5*time.Second)
	defer cancel()

	var convo models.Conversation
	if err := database.Collection("conversations").FindOne(ctx, bson.M{"_id": convoID}).Decode(&convo); err != nil {
		utils.Error(c, http.StatusNotFound, "Conversation not found")
		return
	}

	if role == models.RoleUser && convo.UserID.Hex() != requesterID.(string) {
		utils.Error(c, http.StatusForbidden, "Not a participant in this conversation")
		return
	}
	if role == models.RoleOrganization && convo.OrganizationID.Hex() != requesterID.(string) {
		utils.Error(c, http.StatusForbidden, "Not a participant in this conversation")
		return
	}

	cursor, err := database.Collection("messages").Find(ctx, bson.M{"conversationId": convoID})
	if err != nil {
		utils.Error(c, http.StatusInternalServerError, "Failed to fetch messages")
		return
	}
	defer cursor.Close(ctx)

	var messages []models.Message
	if err := cursor.All(ctx, &messages); err != nil {
		utils.Error(c, http.StatusInternalServerError, "Failed to read messages")
		return
	}

	// Mark messages addressed to the requester as seen.
	_, _ = database.Collection("messages").UpdateMany(ctx, bson.M{
		"conversationId": convoID,
		"receiverId":     requesterID.(string),
		"seen":           false,
	}, bson.M{"$set": bson.M{"seen": true}})

	utils.Success(c, http.StatusOK, "Messages fetched", messages)
}
