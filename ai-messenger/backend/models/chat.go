package models

import (
	"time"

	"go.mongodb.org/mongo-driver/bson/primitive"
)

const (
	ConversationTypeHuman = "human"
	ConversationTypeAI    = "ai"
)

// Conversation links exactly one personal user with one organization.
// participants[0] is always the user id, participants[1] the organization id,
// stored as strings to keep the schema flexible across actor types.
type Conversation struct {
	ID               primitive.ObjectID `bson:"_id,omitempty" json:"id"`
	Participants     []string           `bson:"participants" json:"participants"`
	UserID           primitive.ObjectID `bson:"userId" json:"userId"`
	OrganizationID   primitive.ObjectID `bson:"organizationId" json:"organizationId"`
	ConversationType string             `bson:"conversationType" json:"conversationType"`
	LastMessage      string             `bson:"lastMessage,omitempty" json:"lastMessage,omitempty"`
	LastMessageAt    time.Time          `bson:"lastMessageAt,omitempty" json:"lastMessageAt,omitempty"`
	CreatedAt        time.Time          `bson:"createdAt" json:"createdAt"`
	UpdatedAt        time.Time          `bson:"updatedAt" json:"updatedAt"`
}

const (
	MessageTypeText   = "text"
	MessageTypeSystem = "system"
	SenderUser        = "user"
	SenderOrg         = "organization"
	SenderAI          = "ai"
)

// Message represents a single chat message within a conversation.
type Message struct {
	ID             primitive.ObjectID `bson:"_id,omitempty" json:"id"`
	ConversationID primitive.ObjectID `bson:"conversationId" json:"conversationId"`
	SenderID       string             `bson:"senderId" json:"senderId"`
	SenderType     string             `bson:"senderType" json:"senderType"` // user | organization | ai
	ReceiverID     string             `bson:"receiverId" json:"receiverId"`
	Content        string             `bson:"content" json:"content"`
	MessageType    string             `bson:"messageType" json:"messageType"`
	Delivered      bool               `bson:"delivered" json:"delivered"`
	Seen           bool               `bson:"seen" json:"seen"`
	Timestamp      time.Time          `bson:"timestamp" json:"timestamp"`
}
