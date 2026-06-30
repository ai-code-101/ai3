package handlers

import (
	"context"
	"net/http"
	"time"

	"ai-messenger-backend/database"
	"ai-messenger-backend/models"
	"ai-messenger-backend/utils"

	"github.com/gin-gonic/gin"
	"go.mongodb.org/mongo-driver/bson"
	"go.mongodb.org/mongo-driver/bson/primitive"
	"go.mongodb.org/mongo-driver/mongo/options"
)

type CreateConversationRequest struct {
	OrganizationID string `json:"organizationId" binding:"required"`
}

// CreateConversation handles POST /api/conversations.
// Only personal users initiate conversations with an organization.
// If a conversation already exists between the pair, it is returned instead
// of creating a duplicate.
func CreateConversation(c *gin.Context) {
	userIDStr, _ := c.Get("userId")
	role, _ := c.Get("role")
	if role != models.RoleUser {
		utils.Error(c, http.StatusForbidden, "Only personal users can start conversations")
		return
	}

	var req CreateConversationRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		utils.Error(c, http.StatusBadRequest, "Invalid input")
		return
	}

	userID, err := primitive.ObjectIDFromHex(userIDStr.(string))
	if err != nil {
		utils.Error(c, http.StatusBadRequest, "Invalid user id")
		return
	}
	orgID, err := primitive.ObjectIDFromHex(req.OrganizationID)
	if err != nil {
		utils.Error(c, http.StatusBadRequest, "Invalid organization id")
		return
	}

	ctx, cancel := context.WithTimeout(context.Background(), 5*time.Second)
	defer cancel()

	// Confirm organization exists.
	count, _ := database.Collection("organizations").CountDocuments(ctx, bson.M{"_id": orgID})
	if count == 0 {
		utils.Error(c, http.StatusNotFound, "Organization not found")
		return
	}

	var existing models.Conversation
	err = database.Collection("conversations").FindOne(ctx, bson.M{
		"userId":         userID,
		"organizationId": orgID,
	}).Decode(&existing)

	if err == nil {
		utils.Success(c, http.StatusOK, "Conversation already exists", existing)
		return
	}

	now := time.Now()
	convo := models.Conversation{
		Participants:     []string{userID.Hex(), orgID.Hex()},
		UserID:           userID,
		OrganizationID:   orgID,
		ConversationType: models.ConversationTypeHuman,
		CreatedAt:        now,
		UpdatedAt:        now,
	}

	res, err := database.Collection("conversations").InsertOne(ctx, convo)
	if err != nil {
		utils.Error(c, http.StatusInternalServerError, "Failed to create conversation")
		return
	}
	convo.ID = res.InsertedID.(primitive.ObjectID)

	utils.Success(c, http.StatusCreated, "Conversation created", convo)
}

// GetConversations handles GET /api/conversations.
// Returns conversations for the authenticated user OR organization,
// depending on role, sorted by most recently active.
func GetConversations(c *gin.Context) {
	idStr, _ := c.Get("userId")
	role, _ := c.Get("role")

	id, err := primitive.ObjectIDFromHex(idStr.(string))
	if err != nil {
		utils.Error(c, http.StatusBadRequest, "Invalid id")
		return
	}

	ctx, cancel := context.WithTimeout(context.Background(), 5*time.Second)
	defer cancel()

	filter := bson.M{"userId": id}
	if role == models.RoleOrganization {
		filter = bson.M{"organizationId": id}
	}

	opts := options.Find().SetSort(bson.D{{Key: "updatedAt", Value: -1}})
	cursor, err := database.Collection("conversations").Find(ctx, filter, opts)
	if err != nil {
		utils.Error(c, http.StatusInternalServerError, "Failed to fetch conversations")
		return
	}
	defer cursor.Close(ctx)

	var conversations []models.Conversation
	if err := cursor.All(ctx, &conversations); err != nil {
		utils.Error(c, http.StatusInternalServerError, "Failed to read conversations")
		return
	}

	// Enrich each conversation with the other party's basic display info.
	enriched := make([]gin.H, 0, len(conversations))
	for _, convo := range conversations {
		entry := gin.H{
			"id":               convo.ID.Hex(),
			"conversationType": convo.ConversationType,
			"lastMessage":      convo.LastMessage,
			"lastMessageAt":    convo.LastMessageAt,
			"createdAt":        convo.CreatedAt,
		}

		if role == models.RoleOrganization {
			var u models.User
			_ = database.Collection("users").FindOne(ctx, bson.M{"_id": convo.UserID}).Decode(&u)
			entry["with"] = u.ToPublic()
		} else {
			var o models.Organization
			_ = database.Collection("organizations").FindOne(ctx, bson.M{"_id": convo.OrganizationID}).Decode(&o)
			entry["with"] = o.ToPublic()
		}

		enriched = append(enriched, entry)
	}

	utils.Success(c, http.StatusOK, "Conversations fetched", enriched)
}
