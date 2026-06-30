package models

import (
	"time"

	"go.mongodb.org/mongo-driver/bson/primitive"
)

// Organization represents a business account that can chat with customers,
// optionally automating replies through the AI service.
type Organization struct {
	ID               primitive.ObjectID `bson:"_id,omitempty" json:"id"`
	OrganizationName string             `bson:"organizationName" json:"organizationName"`
	Email            string             `bson:"email" json:"email"`
	Phone            string             `bson:"phone" json:"phone"`
	PasswordHash     string             `bson:"passwordHash" json:"-"`
	Category         string             `bson:"category" json:"category"`
	Description      string             `bson:"description" json:"description"`
	ProfileImage     string             `bson:"profileImage,omitempty" json:"profileImage,omitempty"`
	Role             string             `bson:"role" json:"role"`

	AIEnabled     bool    `bson:"aiEnabled" json:"aiEnabled"`
	SelectedModel string  `bson:"selectedModel" json:"selectedModel"`
	Temperature   float64 `bson:"temperature" json:"temperature"`
	MaxTokens     int     `bson:"maxTokens" json:"maxTokens"`
	KnowledgeBase string  `bson:"knowledgeBase" json:"knowledgeBase"`

	CreatedAt time.Time `bson:"createdAt" json:"createdAt"`
	UpdatedAt time.Time `bson:"updatedAt" json:"updatedAt"`
}

type PublicOrganization struct {
	ID               string  `json:"id"`
	OrganizationName string  `json:"organizationName"`
	Email            string  `json:"email"`
	Phone            string  `json:"phone"`
	Category         string  `json:"category"`
	Description      string  `json:"description"`
	ProfileImage     string  `json:"profileImage,omitempty"`
	Role             string  `json:"role"`
	AIEnabled        bool    `json:"aiEnabled"`
	SelectedModel    string  `json:"selectedModel"`
	Temperature      float64 `json:"temperature"`
	MaxTokens        int     `json:"maxTokens"`
}

func (o *Organization) ToPublic() PublicOrganization {
	return PublicOrganization{
		ID:               o.ID.Hex(),
		OrganizationName: o.OrganizationName,
		Email:            o.Email,
		Phone:            o.Phone,
		Category:         o.Category,
		Description:      o.Description,
		ProfileImage:     o.ProfileImage,
		Role:             o.Role,
		AIEnabled:        o.AIEnabled,
		SelectedModel:    o.SelectedModel,
		Temperature:      o.Temperature,
		MaxTokens:        o.MaxTokens,
	}
}

// AISettings is a denormalized settings document, kept for the ai_settings
// collection as specified, mirroring fields stored on Organization.
type AISettings struct {
	ID             primitive.ObjectID `bson:"_id,omitempty" json:"id"`
	OrganizationID primitive.ObjectID `bson:"organizationId" json:"organizationId"`
	Model          string             `bson:"model" json:"model"`
	Temperature    float64            `bson:"temperature" json:"temperature"`
	MaxTokens      int                `bson:"maxTokens" json:"maxTokens"`
	SystemPrompt   string             `bson:"systemPrompt" json:"systemPrompt"`
	UpdatedAt      time.Time          `bson:"updatedAt" json:"updatedAt"`
}
