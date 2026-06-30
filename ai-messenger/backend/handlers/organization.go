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

// GetOrganizationProfile handles GET /api/organizations/profile
func GetOrganizationProfile(c *gin.Context) {
	orgID, _ := c.Get("userId")
	objID, err := primitive.ObjectIDFromHex(orgID.(string))
	if err != nil {
		utils.Error(c, http.StatusBadRequest, "Invalid organization id")
		return
	}

	ctx, cancel := context.WithTimeout(context.Background(), 5*time.Second)
	defer cancel()

	var org models.Organization
	if err := database.Collection("organizations").FindOne(ctx, bson.M{"_id": objID}).Decode(&org); err != nil {
		utils.Error(c, http.StatusNotFound, "Organization not found")
		return
	}

	utils.Success(c, http.StatusOK, "Organization fetched", org.ToPublic())
}

type UpdateOrgProfileRequest struct {
	OrganizationName string `json:"organizationName"`
	Description      string `json:"description"`
	Category         string `json:"category"`
	ProfileImage     string `json:"profileImage"`
}

// UpdateOrganizationProfile handles PUT /api/organizations/profile
func UpdateOrganizationProfile(c *gin.Context) {
	orgID, _ := c.Get("userId")
	objID, err := primitive.ObjectIDFromHex(orgID.(string))
	if err != nil {
		utils.Error(c, http.StatusBadRequest, "Invalid organization id")
		return
	}

	var req UpdateOrgProfileRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		utils.Error(c, http.StatusBadRequest, "Invalid input")
		return
	}

	ctx, cancel := context.WithTimeout(context.Background(), 5*time.Second)
	defer cancel()

	update := bson.M{"updatedAt": time.Now()}
	if req.OrganizationName != "" {
		update["organizationName"] = req.OrganizationName
	}
	if req.Description != "" {
		update["description"] = req.Description
	}
	if req.Category != "" {
		update["category"] = req.Category
	}
	if req.ProfileImage != "" {
		update["profileImage"] = req.ProfileImage
	}

	_, err = database.Collection("organizations").UpdateOne(ctx, bson.M{"_id": objID}, bson.M{"$set": update})
	if err != nil {
		utils.Error(c, http.StatusInternalServerError, "Failed to update organization")
		return
	}

	var org models.Organization
	_ = database.Collection("organizations").FindOne(ctx, bson.M{"_id": objID}).Decode(&org)
	utils.Success(c, http.StatusOK, "Organization updated", org.ToPublic())
}

// SearchOrganizations handles GET /api/organizations/search?q=
func SearchOrganizations(c *gin.Context) {
	query := c.Query("q")

	ctx, cancel := context.WithTimeout(context.Background(), 5*time.Second)
	defer cancel()

	filter := bson.M{}
	if query != "" {
		filter = bson.M{
			"$or": []bson.M{
				{"organizationName": bson.M{"$regex": query, "$options": "i"}},
				{"category": bson.M{"$regex": query, "$options": "i"}},
			},
		}
	}

	cursor, err := database.Collection("organizations").Find(ctx, filter)
	if err != nil {
		utils.Error(c, http.StatusInternalServerError, "Search failed")
		return
	}
	defer cursor.Close(ctx)

	var orgs []models.Organization
	if err := cursor.All(ctx, &orgs); err != nil {
		utils.Error(c, http.StatusInternalServerError, "Failed to read results")
		return
	}

	results := make([]gin.H, 0, len(orgs))
	for _, o := range orgs {
		results = append(results, gin.H{
			"id":               o.ID.Hex(),
			"organizationName": o.OrganizationName,
			"description":      o.Description,
			"category":         o.Category,
			"profileImage":     o.ProfileImage,
		})
	}

	utils.Success(c, http.StatusOK, "Search results", results)
}

// ListOrganizations handles GET /api/organizations
func ListOrganizations(c *gin.Context) {
	ctx, cancel := context.WithTimeout(context.Background(), 5*time.Second)
	defer cancel()

	cursor, err := database.Collection("organizations").Find(ctx, bson.M{})
	if err != nil {
		utils.Error(c, http.StatusInternalServerError, "Failed to list organizations")
		return
	}
	defer cursor.Close(ctx)

	var orgs []models.Organization
	if err := cursor.All(ctx, &orgs); err != nil {
		utils.Error(c, http.StatusInternalServerError, "Failed to read results")
		return
	}

	public := make([]models.PublicOrganization, 0, len(orgs))
	for _, o := range orgs {
		public = append(public, o.ToPublic())
	}

	utils.Success(c, http.StatusOK, "Organizations fetched", public)
}

type AISettingsRequest struct {
	AIEnabled     *bool    `json:"aiEnabled"`
	SelectedModel string   `json:"selectedModel"`
	Temperature   *float64 `json:"temperature"`
	MaxTokens     *int     `json:"maxTokens"`
	KnowledgeBase string   `json:"knowledgeBase"`
	SystemPrompt  string   `json:"systemPrompt"`
}

// UpdateAISettings handles PUT /api/ai/settings — organization-only.
func UpdateAISettings(c *gin.Context) {
	orgID, _ := c.Get("userId")
	objID, err := primitive.ObjectIDFromHex(orgID.(string))
	if err != nil {
		utils.Error(c, http.StatusBadRequest, "Invalid organization id")
		return
	}

	var req AISettingsRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		utils.Error(c, http.StatusBadRequest, "Invalid input")
		return
	}

	ctx, cancel := context.WithTimeout(context.Background(), 5*time.Second)
	defer cancel()

	update := bson.M{"updatedAt": time.Now()}
	if req.AIEnabled != nil {
		update["aiEnabled"] = *req.AIEnabled
	}
	if req.SelectedModel != "" {
		allowed := map[string]bool{"qwen2.5:3b": true, "llama3": true, "mistral": true, "gemma": true}
		if !allowed[req.SelectedModel] {
			utils.Error(c, http.StatusBadRequest, "Unsupported model")
			return
		}
		update["selectedModel"] = req.SelectedModel
	}
	if req.Temperature != nil {
		t := *req.Temperature
		if t < 0 || t > 1 {
			utils.Error(c, http.StatusBadRequest, "Temperature must be between 0.0 and 1.0")
			return
		}
		update["temperature"] = t
	}
	if req.MaxTokens != nil {
		mt := *req.MaxTokens
		if mt < 100 || mt > 2000 {
			utils.Error(c, http.StatusBadRequest, "maxTokens must be between 100 and 2000")
			return
		}
		update["maxTokens"] = mt
	}
	if req.KnowledgeBase != "" {
		update["knowledgeBase"] = req.KnowledgeBase
	}

	_, err = database.Collection("organizations").UpdateOne(ctx, bson.M{"_id": objID}, bson.M{"$set": update})
	if err != nil {
		utils.Error(c, http.StatusInternalServerError, "Failed to update AI settings")
		return
	}

	// Mirror into ai_settings collection as specified in the schema.
	aiUpdate := bson.M{"updatedAt": time.Now()}
	if req.SelectedModel != "" {
		aiUpdate["model"] = req.SelectedModel
	}
	if req.Temperature != nil {
		aiUpdate["temperature"] = *req.Temperature
	}
	if req.MaxTokens != nil {
		aiUpdate["maxTokens"] = *req.MaxTokens
	}
	if req.SystemPrompt != "" {
		aiUpdate["systemPrompt"] = req.SystemPrompt
	}
	_, _ = database.Collection("ai_settings").UpdateOne(
		ctx,
		bson.M{"organizationId": objID},
		bson.M{"$set": aiUpdate, "$setOnInsert": bson.M{"organizationId": objID}},
		options.Update().SetUpsert(true),
	)

	var org models.Organization
	_ = database.Collection("organizations").FindOne(ctx, bson.M{"_id": objID}).Decode(&org)
	utils.Success(c, http.StatusOK, "AI settings updated", org.ToPublic())
}
