package main

import (
	"context"
	"log"
	"net/http"

	"backend/internal/db"
	"backend/internal/handlers"
	"backend/internal/middleware"

	"github.com/gorilla/mux"
)

func main() {
	// Initialize MongoDB
	client, newCars, usedCars, users, tokens, contacts, err := db.InitDB()
	if err != nil {
		log.Fatalf("Failed to initialize database: %v", err)
	}
	defer client.Disconnect(context.Background())

	// Set up router
	router := mux.NewRouter()

	// Register routes
	handlers.RegisterRoutes(router, newCars, usedCars, users, tokens, contacts)

	// Apply CORS middleware
	corsHandler := middleware.EnableCORS(router)

	// Start server
	log.Println("Starting server on :8080...")
	if err := http.ListenAndServe(":8080", corsHandler); err != nil {
		log.Fatalf("Failed to start server: %v", err)
	}
}
