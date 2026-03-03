package handlers

import (
	"backend/internal/models"
	"context"
	"encoding/json"
	"net/http"
	"time"

	"github.com/gorilla/mux"
	"go.mongodb.org/mongo-driver/mongo"
)

func RegisterContactRoutes(r *mux.Router, contactsCollection *mongo.Collection) {
	r.HandleFunc("/api/contact", handleContact(contactsCollection)).Methods("POST")
}

func handleContact(contactsCollection *mongo.Collection) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		var contact models.Contact
		if err := json.NewDecoder(r.Body).Decode(&contact); err != nil {
			http.Error(w, "Invalid request body", http.StatusBadRequest)
			return
		}

		// Validate required fields
		if contact.Name == "" || contact.Email == "" || contact.Subject == "" || contact.Message == "" {
			http.Error(w, "All fields are required", http.StatusBadRequest)
			return
		}

		// Set created_at timestamp
		contact.CreatedAt = time.Now()

		// Insert into MongoDB
		ctx, cancel := context.WithTimeout(context.Background(), 5*time.Second)
		defer cancel()

		_, err := contactsCollection.InsertOne(ctx, contact)
		if err != nil {
			http.Error(w, "Failed to save message", http.StatusInternalServerError)
			return
		}

		w.WriteHeader(http.StatusOK)
		json.NewEncoder(w).Encode(map[string]string{
			"message": "Message sent successfully",
		})
	}
}
