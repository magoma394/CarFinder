package handlers

import (
	"context"
	"encoding/json"
	"log"
	"net/http"
	"time"

	"backend/internal/models"
	"backend/internal/utils"

	"go.mongodb.org/mongo-driver/bson"
	"go.mongodb.org/mongo-driver/mongo"
)

// ListUsers handles GET requests to list all users (Admin only).
func ListUsers(users *mongo.Collection) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		ctx, cancel := context.WithTimeout(context.Background(), 10*time.Second)
		defer cancel()

		cursor, err := users.Find(ctx, bson.M{})
		if err != nil {
			utils.SendErrorResponse(w, http.StatusInternalServerError, "Error fetching users", err)
			return
		}
		defer cursor.Close(ctx)

		var usersList []models.User
		for cursor.Next(ctx) {
			var user models.User
			if err := cursor.Decode(&user); err != nil {
				log.Printf("Error decoding user: %v", err)
				continue
			}
			user.Password = "" // Don't return password
			usersList = append(usersList, user)
		}

		log.Printf("Fetched %d users for admin", len(usersList))
		w.Header().Set("Content-Type", "application/json")
		json.NewEncoder(w).Encode(usersList)
	}
}

// DeleteUser handles DELETE requests to remove a user (Admin only).
func DeleteUser(users *mongo.Collection) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		userID := r.URL.Query().Get("id")
		if userID == "" {
			utils.SendErrorResponse(w, http.StatusBadRequest, "User ID is required", nil)
			return
		}

		ctx, cancel := context.WithTimeout(context.Background(), 5*time.Second)
		defer cancel()

		result, err := users.DeleteOne(ctx, bson.M{"_id": userID})
		if err != nil {
			utils.SendErrorResponse(w, http.StatusInternalServerError, "Error deleting user", err)
			return
		}
		if result.DeletedCount == 0 {
			utils.SendErrorResponse(w, http.StatusNotFound, "User not found", nil)
			return
		}

		log.Printf("Deleted user ID: %s", userID)
		w.WriteHeader(http.StatusOK)
		json.NewEncoder(w).Encode(map[string]string{"message": "User deleted successfully"})
	}
}
