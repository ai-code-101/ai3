package handlers

import (
	"net/http"

	"ai-messenger-backend/services"
	"ai-messenger-backend/utils"

	"github.com/gin-gonic/gin"
)

type GenerateAIRequest struct {
	OrganizationID string `json:"organization_id" binding:"required"`
	Message        string `json:"message" binding:"required"`
}

// GenerateAIReplyHandler handles POST /api/ai/generate.
// Lets an organization (or an internal tool) manually request an AI-drafted
// reply without it being tied to the SendMessage flow — useful for a human
// agent who wants an AI-suggested draft before sending.
func GenerateAIReplyHandler(c *gin.Context) {
	var req GenerateAIRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		utils.Error(c, http.StatusBadRequest, "Invalid input")
		return
	}

	reply, err := services.GenerateAIReply(req.OrganizationID, req.Message)
	if err != nil {
		utils.Error(c, http.StatusBadGateway, "AI service unavailable: "+err.Error())
		return
	}

	utils.Success(c, http.StatusOK, "AI reply generated", gin.H{"reply": reply})
}
