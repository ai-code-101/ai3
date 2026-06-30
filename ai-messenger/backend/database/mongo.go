package database

import (
	"context"
	"log"
	"time"

	"ai-messenger-backend/config"

	"go.mongodb.org/mongo-driver/mongo"
	"go.mongodb.org/mongo-driver/mongo/options"
)

var Client *mongo.Client
var DB *mongo.Database

// Connect establishes a connection to MongoDB and stores it on package-level vars.
func Connect(cfg *config.Config) {
	ctx, cancel := context.WithTimeout(context.Background(), 10*time.Second)
	defer cancel()

	clientOpts := options.Client().ApplyURI(cfg.MongoURI)
	client, err := mongo.Connect(ctx, clientOpts)
	if err != nil {
		log.Fatalf("failed to connect to mongo: %v", err)
	}

	if err := client.Ping(ctx, nil); err != nil {
		log.Fatalf("failed to ping mongo: %v", err)
	}

	Client = client
	DB = client.Database(cfg.MongoDBName)

	log.Println("Connected to MongoDB:", cfg.MongoDBName)
	ensureIndexes()
}

// Collection is a convenience accessor for a named MongoDB collection.
func Collection(name string) *mongo.Collection {
	return DB.Collection(name)
}

func ensureIndexes() {
	ctx, cancel := context.WithTimeout(context.Background(), 10*time.Second)
	defer cancel()

	usersIdx := mongo.IndexModel{Keys: map[string]int{"email": 1}, Options: options.Index().SetUnique(true)}
	usersPhoneIdx := mongo.IndexModel{Keys: map[string]int{"phone": 1}, Options: options.Index().SetUnique(true)}
	_, err := Collection("users").Indexes().CreateMany(ctx, []mongo.IndexModel{usersIdx, usersPhoneIdx})
	if err != nil {
		log.Println("warning creating user indexes:", err)
	}

	orgEmailIdx := mongo.IndexModel{Keys: map[string]int{"email": 1}, Options: options.Index().SetUnique(true)}
	orgPhoneIdx := mongo.IndexModel{Keys: map[string]int{"phone": 1}, Options: options.Index().SetUnique(true)}
	orgNameTextIdx := mongo.IndexModel{Keys: map[string]interface{}{"organizationName": "text", "category": "text"}}
	_, err = Collection("organizations").Indexes().CreateMany(ctx, []mongo.IndexModel{orgEmailIdx, orgPhoneIdx, orgNameTextIdx})
	if err != nil {
		log.Println("warning creating organization indexes:", err)
	}

	msgConvoIdx := mongo.IndexModel{Keys: map[string]int{"conversationId": 1, "timestamp": 1}}
	_, err = Collection("messages").Indexes().CreateOne(ctx, msgConvoIdx)
	if err != nil {
		log.Println("warning creating message indexes:", err)
	}
}
