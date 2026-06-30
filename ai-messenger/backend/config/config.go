package config

import (
	"log"
	"os"
	"strconv"

	"github.com/joho/godotenv"
)

// Config holds all environment-driven configuration for the backend service.
type Config struct {
	Port           string
	MongoURI       string
	MongoDBName    string
	JWTSecret      string
	JWTExpiryHours int
	AIServiceURL   string
	FrontendOrigin string
	GinMode        string
}

var AppConfig *Config

// Load reads environment variables (optionally from a .env file) into AppConfig.
func Load() *Config {
	if err := godotenv.Load(); err != nil {
		log.Println("No .env file found, relying on system environment variables")
	}

	expiry, err := strconv.Atoi(getEnv("JWT_EXPIRY_HOURS", "24"))
	if err != nil {
		expiry = 24
	}

	AppConfig = &Config{
		Port:           getEnv("PORT", "8080"),
		MongoURI:       getEnv("MONGO_URI", "mongodb://localhost:27017"),
		MongoDBName:    getEnv("MONGO_DB_NAME", "ai_messenger"),
		JWTSecret:      getEnv("JWT_SECRET", "insecure_dev_secret_change_me"),
		JWTExpiryHours: expiry,
		AIServiceURL:   getEnv("AI_SERVICE_URL", "http://localhost:8000"),
		FrontendOrigin: getEnv("FRONTEND_ORIGIN", "http://localhost:5173"),
		GinMode:        getEnv("GIN_MODE", "debug"),
	}

	return AppConfig
}

func getEnv(key, fallback string) string {
	if v, ok := os.LookupEnv(key); ok && v != "" {
		return v
	}
	return fallback
}
