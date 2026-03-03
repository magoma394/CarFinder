package handlers

import (
	"context"
	"encoding/json"
	"fmt"
	"log"
	"net/http"
	"time"

	"backend/internal/utils"

	"github.com/gorilla/mux"
	"go.mongodb.org/mongo-driver/bson"
	"go.mongodb.org/mongo-driver/mongo"
)

// addPhotoToUsedCar handles POST requests to add a photo to a used car.
func addPhotoToUsedCar(newCars, usedCars, users *mongo.Collection) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		userID, ok := r.Context().Value("user_id").(string)
		role, roleOk := r.Context().Value("role").(string)
		if !ok || !roleOk {
			utils.SendErrorResponse(w, http.StatusUnauthorized, "User not authenticated", nil)
			return
		}

		if role != "seller" && role != "dealer" {
			utils.SendErrorResponse(w, http.StatusForbidden, "Only sellers and dealers can add photos", nil)
			return
		}

		vars := mux.Vars(r)
		brand := vars["brand"]
		carID := vars["id"]
		log.Printf("User %s (%s) attempting to add photo to used car ID %s in brand %s", userID, role, carID, brand)

		var photoData struct {
			PhotoURL string `json:"photo_url"`
		}
		if err := json.NewDecoder(r.Body).Decode(&photoData); err != nil {
			utils.SendErrorResponse(w, http.StatusBadRequest, "Invalid request body", fmt.Errorf("decode error: %w", err))
			return
		}

		if photoData.PhotoURL == "" {
			utils.SendErrorResponse(w, http.StatusBadRequest, "Photo URL is required", nil)
			return
		}

		ctx, cancel := context.WithTimeout(context.Background(), 5*time.Second)
		defer cancel()

		filter := bson.M{brand + ".models.id": carID}
		update := bson.M{
			"$push": bson.M{
				brand + ".models.$.photos": photoData.PhotoURL,
			},
		}

		result, err := usedCars.UpdateOne(ctx, filter, update)
		if err != nil {
			utils.SendErrorResponse(w, http.StatusInternalServerError, "Error adding photo", fmt.Errorf("database error: %w", err))
			return
		}
		if result.ModifiedCount == 0 {
			utils.SendErrorResponse(w, http.StatusNotFound, fmt.Sprintf("Used car %s not found in brand %s", carID, brand), nil)
			return
		}

		log.Printf("Successfully added photo to used car %s in brand %s by user %s", carID, brand, userID)
		w.WriteHeader(http.StatusOK)
		json.NewEncoder(w).Encode(map[string]string{"message": "Photo added successfully"})
	}
}

// removePhotoFromUsedCar handles DELETE requests to remove a photo from a used car.
func removePhotoFromUsedCar(newCars, usedCars, users *mongo.Collection) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		userID, ok := r.Context().Value("user_id").(string)
		role, roleOk := r.Context().Value("role").(string)
		if !ok || !roleOk {
			utils.SendErrorResponse(w, http.StatusUnauthorized, "User not authenticated", nil)
			return
		}

		if role != "seller" && role != "dealer" {
			utils.SendErrorResponse(w, http.StatusForbidden, "Only sellers and dealers can remove photos", nil)
			return
		}

		vars := mux.Vars(r)
		brand := vars["brand"]
		carID := vars["id"]
		log.Printf("User %s (%s) attempting to remove photo from used car ID %s in brand %s", userID, role, carID, brand)

		var photoData struct {
			PhotoURL string `json:"photo_url"`
		}
		if err := json.NewDecoder(r.Body).Decode(&photoData); err != nil {
			utils.SendErrorResponse(w, http.StatusBadRequest, "Invalid request body", fmt.Errorf("decode error: %w", err))
			return
		}

		if photoData.PhotoURL == "" {
			utils.SendErrorResponse(w, http.StatusBadRequest, "Photo URL is required", nil)
			return
		}

		ctx, cancel := context.WithTimeout(context.Background(), 5*time.Second)
		defer cancel()

		filter := bson.M{brand + ".models.id": carID}
		update := bson.M{
			"$pull": bson.M{
				brand + ".models.$.photos": photoData.PhotoURL,
			},
		}

		result, err := usedCars.UpdateOne(ctx, filter, update)
		if err != nil {
			utils.SendErrorResponse(w, http.StatusInternalServerError, "Error removing photo", fmt.Errorf("database error: %w", err))
			return
		}
		if result.ModifiedCount == 0 {
			utils.SendErrorResponse(w, http.StatusNotFound, fmt.Sprintf("Used car %s or photo not found in brand %s", carID, brand), nil)
			return
		}

		log.Printf("Successfully removed photo from used car %s in brand %s by user %s", carID, brand, userID)
		w.WriteHeader(http.StatusOK)
		json.NewEncoder(w).Encode(map[string]string{"message": "Photo removed successfully"})
	}
}

// updateNewCarPhotoLink handles PUT requests to update the photo link of a new car.
func updateNewCarPhotoLink(newCars, usedCars, users *mongo.Collection) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		userID, ok := r.Context().Value("user_id").(string)
		role, roleOk := r.Context().Value("role").(string)
		if !ok || !roleOk {
			utils.SendErrorResponse(w, http.StatusUnauthorized, "User not authenticated", nil)
			return
		}

		// Restrict to dealers or admins (new cars are typically managed by dealers or platform admins)
		if role != "dealer" && role != "admin" {
			utils.SendErrorResponse(w, http.StatusForbidden, "Only dealers and admins can update new car photos", nil)
			return
		}

		vars := mux.Vars(r)
		brand := vars["brand"]
		carID := vars["id"]
		log.Printf("User %s (%s) attempting to update photo link for new car ID %s in brand %s", userID, role, carID, brand)

		var photoData struct {
			PhotoLink string `json:"photo_link"`
		}
		if err := json.NewDecoder(r.Body).Decode(&photoData); err != nil {
			utils.SendErrorResponse(w, http.StatusBadRequest, "Invalid request body", fmt.Errorf("decode error: %w", err))
			return
		}

		if photoData.PhotoLink == "" {
			utils.SendErrorResponse(w, http.StatusBadRequest, "Photo link is required", nil)
			return
		}

		ctx, cancel := context.WithTimeout(context.Background(), 5*time.Second)
		defer cancel()

		filter := bson.M{brand + ".models.id": carID}
		update := bson.M{
			"$set": bson.M{
				brand + ".models.$.photo_link": photoData.PhotoLink,
			},
		}

		result, err := newCars.UpdateOne(ctx, filter, update)
		if err != nil {
			utils.SendErrorResponse(w, http.StatusInternalServerError, "Error updating photo link", fmt.Errorf("database error: %w", err))
			return
		}
		if result.ModifiedCount == 0 {
			utils.SendErrorResponse(w, http.StatusNotFound, fmt.Sprintf("New car %s not found in brand %s", carID, brand), nil)
			return
		}

		log.Printf("Successfully updated photo link for new car %s in brand %s by user %s", carID, brand, userID)
		w.WriteHeader(http.StatusOK)
		json.NewEncoder(w).Encode(map[string]string{"message": "Photo link updated successfully"})
	}
}
