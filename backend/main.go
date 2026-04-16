package main

import (
	"flowgrid-backend/controllers"
	"flowgrid-backend/middleware"
	"flowgrid-backend/models"
	"flowgrid-backend/ws"

	"github.com/gin-contrib/cors"
	"github.com/gin-gonic/gin"
)

func main() {
	// Initialize database
	models.ConnectDB()

	// Initialize WebSocket hub
	go ws.HubInstance.Run()

	r := gin.Default()

	// Setup CORS
	config := cors.DefaultConfig()
	config.AllowOrigins = []string{"http://localhost:3000"} 
	config.AllowCredentials = true
	config.AllowHeaders = []string{"Origin", "Content-Length", "Content-Type", "Authorization"}
	r.Use(cors.New(config))

	api := r.Group("/api")
	
	// Auth
	auth := api.Group("/auth")
	{
		auth.POST("/register", controllers.Register)
		auth.POST("/login", controllers.Login)
	}

	// Core API (Protected)
	protected := api.Group("/")
	protected.Use(middleware.AuthRequired())
	{
		// Boards
		protected.GET("/boards", controllers.GetBoards)
		protected.POST("/boards", controllers.CreateBoard)
		protected.GET("/boards/:id", controllers.GetBoard)

		// Columns
		protected.POST("/boards/:id/cols", controllers.CreateColumn)
		protected.PUT("/cols/:id", controllers.UpdateColumn)
		protected.DELETE("/cols/:id", controllers.DeleteColumn)

		// Tasks
		protected.POST("/cols/:id/tasks", controllers.CreateTask)
		protected.PUT("/tasks/:id", controllers.UpdateTask)
		protected.DELETE("/tasks/:id", controllers.DeleteTask)
	}

	// WebSockets (Handles its own auth if necessary in route or query params)
	api.GET("/boards/:id/ws", ws.ServeWs)

	r.Run(":8080")
}
