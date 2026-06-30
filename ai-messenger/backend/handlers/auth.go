package handlers

import (
	"context"
	"net/http"
	"strings"
	"time"

	"ai-messenger-backend/database"
	"ai-messenger-backend/models"
	"ai-messenger-backend/utils"

	"github.com/gin-gonic/gin"
	"go.mongodb.org/mongo-driver/bson"
)

type RegisterUserRequest struct {
	Name     string `json:"name" binding:"required"`
	Email    string `json:"email" binding:"required,email"`
	Phone    string `json:"phone" binding:"required"`
	Password string `json:"password" binding:"required,min=8"`
}

type RegisterOrganizationRequest struct {
	OrganizationName string `json:"organizationName" binding:"required"`
	Email            string `json:"email" binding:"required,email"`
	Phone            string `json:"phone" binding:"required"`
	Password         string `json:"password" binding:"required,min=8"`
	Category         string `json:"category" binding:"required"`
	Description      string `json:"description"`
}

type LoginRequest struct {
	Email       string `json:"email" binding:"required,email"`
	Password    string `json:"password" binding:"required"`
	AccountType string `json:"accountType" binding:"required,oneof=user organization"`
}

// RegisterUser handles POST /api/auth/register/user
func RegisterUser(c *gin.Context) {
	var req RegisterUserRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		utils.Error(c, http.StatusBadRequest, "Invalid input: "+err.Error())
		return
	}

	req.Email = strings.ToLower(strings.TrimSpace(req.Email))
	ctx, cancel := context.WithTimeout(context.Background(), 5*time.Second)
	defer cancel()

	count, _ := database.Collection("users").CountDocuments(ctx, bson.M{"$or": []bson.M{
		{"email": req.Email}, {"phone": req.Phone},
	}})
	if count > 0 {
		utils.Error(c, http.StatusConflict, "Email or phone number already registered")
		return
	}

	hash, err := utils.HashPassword(req.Password)
	if err != nil {
		utils.Error(c, http.StatusInternalServerError, "Failed to process password")
		return
	}

	now := time.Now()
	user := models.User{
		Name:         req.Name,
		Email:        req.Email,
		Phone:        req.Phone,
		PasswordHash: hash,
		Role:         models.RoleUser,
		Online:       false,
		LastSeen:     now,
		CreatedAt:    now,
		UpdatedAt:    now,
	}

	res, err := database.Collection("users").InsertOne(ctx, user)
	if err != nil {
		utils.Error(c, http.StatusInternalServerError, "Failed to create user")
		return
	}

	var created models.User
	_ = database.Collection("users").FindOne(ctx, bson.M{"_id": res.InsertedID}).Decode(&created)

	token, _ := utils.GenerateToken(created.ID.Hex(), models.RoleUser)
	utils.Success(c, http.StatusCreated, "User registered successfully", gin.H{
		"token": token,
		"user":  created.ToPublic(),
	})
}

// RegisterOrganization handles POST /api/auth/register/organization
func RegisterOrganization(c *gin.Context) {
	var req RegisterOrganizationRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		utils.Error(c, http.StatusBadRequest, "Invalid input: "+err.Error())
		return
	}

	req.Email = strings.ToLower(strings.TrimSpace(req.Email))
	ctx, cancel := context.WithTimeout(context.Background(), 5*time.Second)
	defer cancel()

	count, _ := database.Collection("organizations").CountDocuments(ctx, bson.M{"$or": []bson.M{
		{"email": req.Email}, {"phone": req.Phone},
	}})
	if count > 0 {
		utils.Error(c, http.StatusConflict, "Email or phone number already registered")
		return
	}

	hash, err := utils.HashPassword(req.Password)
	if err != nil {
		utils.Error(c, http.StatusInternalServerError, "Failed to process password")
		return
	}

	now := time.Now()
	org := models.Organization{
		OrganizationName: req.OrganizationName,
		Email:            req.Email,
		Phone:            req.Phone,
		PasswordHash:     hash,
		Category:         req.Category,
		Description:      req.Description,
		Role:             models.RoleOrganization,
		AIEnabled:        false,
		SelectedModel:    "qwen2.5:3b",
		Temperature:      0.7,
		MaxTokens:        500,
		KnowledgeBase:    "",
		CreatedAt:        now,
		UpdatedAt:        now,
	}

	res, err := database.Collection("organizations").InsertOne(ctx, org)
	if err != nil {
		utils.Error(c, http.StatusInternalServerError, "Failed to create organization")
		return
	}

	var created models.Organization
	_ = database.Collection("organizations").FindOne(ctx, bson.M{"_id": res.InsertedID}).Decode(&created)

	token, _ := utils.GenerateToken(created.ID.Hex(), models.RoleOrganization)
	utils.Success(c, http.StatusCreated, "Organization registered successfully", gin.H{
		"token":        token,
		"organization": created.ToPublic(),
	})
}

// Login handles POST /api/auth/login for both users and organizations,
// distinguished by the "accountType" field in the request body.
func Login(c *gin.Context) {
	var req LoginRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		utils.Error(c, http.StatusBadRequest, "Invalid input: "+err.Error())
		return
	}

	req.Email = strings.ToLower(strings.TrimSpace(req.Email))
	ctx, cancel := context.WithTimeout(context.Background(), 5*time.Second)
	defer cancel()

	if req.AccountType == models.RoleUser {
		var user models.User
		err := database.Collection("users").FindOne(ctx, bson.M{"email": req.Email}).Decode(&user)
		if err != nil || !utils.CheckPasswordHash(req.Password, user.PasswordHash) {
			utils.Error(c, http.StatusUnauthorized, "Invalid email or password")
			return
		}

		token, _ := utils.GenerateToken(user.ID.Hex(), models.RoleUser)
		utils.Success(c, http.StatusOK, "Login successful", gin.H{
			"token": token,
			"user":  user.ToPublic(),
		})
		return
	}

	var org models.Organization
	err := database.Collection("organizations").FindOne(ctx, bson.M{"email": req.Email}).Decode(&org)
	if err != nil || !utils.CheckPasswordHash(req.Password, org.PasswordHash) {
		utils.Error(c, http.StatusUnauthorized, "Invalid email or password")
		return
	}

	token, _ := utils.GenerateToken(org.ID.Hex(), models.RoleOrganization)
	utils.Success(c, http.StatusOK, "Login successful", gin.H{
		"token":        token,
		"organization": org.ToPublic(),
	})
}
