package services

import (
	"bytes"
	"encoding/json"
	"fmt"
	"net/http"
	"time"

	"ai-messenger-backend/config"
)

// AIGenerateRequest is sent to the Python AI microservice.
type AIGenerateRequest struct {
	OrganizationID string `json:"organization_id"`
	Message        string `json:"message"`
}

// AIGenerateResponse is the expected response shape from the AI microservice.
type AIGenerateResponse struct {
	Reply string `json:"reply"`
	Model string `json:"model"`
}

var httpClient = &http.Client{Timeout: 60 * time.Second}

// GenerateAIReply calls the Python AI service's /generate-reply endpoint.
func GenerateAIReply(organizationID, message string) (string, error) {
	cfg := config.AppConfig
	reqBody := AIGenerateRequest{OrganizationID: organizationID, Message: message}
	bodyBytes, err := json.Marshal(reqBody)
	if err != nil {
		return "", err
	}

	url := fmt.Sprintf("%s/generate-reply", cfg.AIServiceURL)
	resp, err := httpClient.Post(url, "application/json", bytes.NewBuffer(bodyBytes))
	if err != nil {
		return "", fmt.Errorf("ai service request failed: %w", err)
	}
	defer resp.Body.Close()

	if resp.StatusCode != http.StatusOK {
		return "", fmt.Errorf("ai service returned status %d", resp.StatusCode)
	}

	var aiResp AIGenerateResponse
	if err := json.NewDecoder(resp.Body).Decode(&aiResp); err != nil {
		return "", fmt.Errorf("failed to decode ai service response: %w", err)
	}

	return aiResp.Reply, nil
}
