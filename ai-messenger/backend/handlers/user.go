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
)

type UpdateProfileRequest struct {
	Name         string `json:"name"`
	ProfileImage string `json:"profileImage"`
}

// GetProfile handles GET /api/users/profile
func GetProfile(c *gin.Context) {
	userID, _ := c.Get("userId")
	objID, err := primitive.ObjectIDFromHex(userID.(string))
	if err != nil {
		utils.Error(c, http.StatusBadRequest, "Invalid user id")
		return
	}

	ctx, cancel := context.WithTimeout(context.Background(), 5*time.Second)
	defer cancel()

	var user models.User
	if err := database.Collection("users").FindOne(ctx, bson.M{"_id": objID}).Decode(&user); err != nil {
		utils.Error(c, http.StatusNotFound, "User not found")
		return
	}

	utils.Success(c, http.StatusOK, "Profile fetched", user.ToPublic())
}

// UpdateProfile handles PUT /api/users/profile
func UpdateProfile(c *gin.Context) {
	userID, _ := c.Get("userId")
	objID, err := primitive.ObjectIDFromHex(userID.(string))
	if err != nil {
		utils.Error(c, http.StatusBadRequest, "Invalid user id")
		return
	}

	var req UpdateProfileRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		utils.Error(c, http.StatusBadRequest, "Invalid input")
		return
	}

	ctx, cancel := context.WithTimeout(context.Background(), 5*time.Second)
	defer cancel()

	update := bson.M{"updatedAt": time.Now()}
	if req.Name != "" {
		update["name"] = req.Name
	}
	if req.ProfileImage != "" {
		update["profileImage"] = req.ProfileImage
	}

	_, err = database.Collection("users").UpdateOne(ctx, bson.M{"_id": objID}, bson.M{"$set": update})
	if err != nil {
		utils.Error(c, http.StatusInternalServerError, "Failed to update profile")
		return
	}

	var user models.User
	_ = database.Collection("users").FindOne(ctx, bson.M{"_id": objID}).Decode(&user)
	utils.Success(c, http.StatusOK, "Profile updated", user.ToPublic())
}
