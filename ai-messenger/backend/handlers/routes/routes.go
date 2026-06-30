package routes

import (
	"ai-messenger-backend/handlers"
	"ai-messenger-backend/middleware"
	"ai-messenger-backend/models"
	ws "ai-messenger-backend/websocket"

	"github.com/gin-gonic/gin"
)

// RegisterRoutes wires every HTTP and WebSocket route onto the Gin engine.
func RegisterRoutes(r *gin.Engine) {
	r.GET("/health", func(c *gin.Context) {
		c.JSON(200, gin.H{"status": "ok"})
	})

	// WebSocket endpoint (auth via ?token=...)
	r.GET("/ws", ws.ServeWS)

	api := r.Group("/api")

	// ---- Auth (public, rate limited) ----
	auth := api.Group("/auth")
	auth.Use(middleware.RateLimit(2, 10)) // 2 req/sec, burst 10 per IP
	{
		auth.POST("/register/user", handlers.RegisterUser)
		auth.POST("/register/organization", handlers.RegisterOrganization)
		auth.POST("/login", handlers.Login)
	}

	// ---- Users ----
	users := api.Group("/users")
	users.Use(middleware.AuthRequired())
	{
		users.GET("/profile", handlers.GetProfile)
		users.PUT("/profile", handlers.UpdateProfile)
	}

	// ---- Organizations ----
	orgs := api.Group("/organizations")
	{
		orgs.GET("/search", handlers.SearchOrganizations) // public discovery
		orgs.GET("", handlers.ListOrganizations)          // public discovery

		orgAuth := orgs.Group("")
		orgAuth.Use(middleware.AuthRequired())
		{
			orgAuth.GET("/profile", middleware.RequireRole(models.RoleOrganization), handlers.GetOrganizationProfile)
			orgAuth.PUT("/profile", middleware.RequireRole(models.RoleOrganization), handlers.UpdateOrganizationProfile)
		}
	}

	// ---- Conversations ----
	conversations := api.Group("/conversations")
	conversations.Use(middleware.AuthRequired())
	{
		conversations.POST("", handlers.CreateConversation)
		conversations.GET("", handlers.GetConversations)
	}

	// ---- Messages ----
	messages := api.Group("/messages")
	messages.Use(middleware.AuthRequired())
	{
		messages.POST("", handlers.SendMessage)
		messages.GET("/:conversationId", handlers.GetMessages)
	}

	// ---- AI ----
	ai := api.Group("/ai")
	ai.Use(middleware.AuthRequired())
	ai.Use(middleware.RateLimit(1, 5)) // generation is expensive, throttle harder
	{
		ai.POST("/generate", middleware.RequireRole(models.RoleOrganization), handlers.GenerateAIReplyHandler)
		ai.PUT("/settings", middleware.RequireRole(models.RoleOrganization), handlers.UpdateAISettings)
	}
}
