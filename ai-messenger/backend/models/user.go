package models

import (
	"time"

	"go.mongodb.org/mongo-driver/bson/primitive"
)

// Role constants distinguish personal users from organization accounts.
const (
	RoleUser         = "user"
	RoleOrganization = "organization"
)

// User represents a personal (non-business) account.
type User struct {
	ID           primitive.ObjectID `bson:"_id,omitempty" json:"id"`
	Name         string             `bson:"name" json:"name"`
	Email        string             `bson:"email" json:"email"`
	Phone        string             `bson:"phone" json:"phone"`
	PasswordHash string             `bson:"passwordHash" json:"-"`
	Role         string             `bson:"role" json:"role"`
	ProfileImage string             `bson:"profileImage,omitempty" json:"profileImage,omitempty"`
	Online       bool               `bson:"online" json:"online"`
	LastSeen     time.Time          `bson:"lastSeen" json:"lastSeen"`
	CreatedAt    time.Time          `bson:"createdAt" json:"createdAt"`
	UpdatedAt    time.Time          `bson:"updatedAt" json:"updatedAt"`
}

// PublicUser strips sensitive fields before returning data to clients.
type PublicUser struct {
	ID           string `json:"id"`
	Name         string `json:"name"`
	Email        string `json:"email"`
	Phone        string `json:"phone"`
	Role         string `json:"role"`
	ProfileImage string `json:"profileImage,omitempty"`
	Online       bool   `json:"online"`
}

func (u *User) ToPublic() PublicUser {
	return PublicUser{
		ID:           u.ID.Hex(),
		Name:         u.Name,
		Email:        u.Email,
		Phone:        u.Phone,
		Role:         u.Role,
		ProfileImage: u.ProfileImage,
		Online:       u.Online,
	}
}
