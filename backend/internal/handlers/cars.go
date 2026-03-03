package handlers

import (
	"context"
	"encoding/json"
	"fmt"
	"log"
	"net/http"
	"strconv"
	"strings"
	"time"

	"backend/internal/models"
	"backend/internal/utils"

	"github.com/google/uuid"
	"github.com/gorilla/mux"
	"go.mongodb.org/mongo-driver/bson"
	"go.mongodb.org/mongo-driver/mongo"
)

// getCollection returns the appropriate MongoDB collection based on condition.
func getCollection(condition string, newCars, usedCars *mongo.Collection) *mongo.Collection {
	if condition == "new" {
		return newCars
	}
	return usedCars
}

// addNewCarModel handles POST requests to add a new car model to the newCars collection.
func addNewCarModel(newCars, usedCars, users *mongo.Collection) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		userID, ok := r.Context().Value("user_id").(string)
		role, roleOk := r.Context().Value("role").(string)
		if !ok || !roleOk {
			utils.SendErrorResponse(w, http.StatusUnauthorized, "User not authenticated", nil)
			return
		}

		if role != "dealer" && role != "admin" {
			utils.SendErrorResponse(w, http.StatusForbidden, "Only dealers and admins can add new cars", nil)
			return
		}

		vars := mux.Vars(r)
		brand := vars["brand"]
		log.Printf("User %s (%s) attempting to add new car to brand %s", userID, role, brand)

		var newCar models.NewCarModel
		if err := json.NewDecoder(r.Body).Decode(&newCar); err != nil {
			utils.SendErrorResponse(w, http.StatusBadRequest, "Invalid request body", fmt.Errorf("decode error: %w", err))
			return
		}

		if newCar.Name == "" || newCar.Type == "" || newCar.OfficialPrice == "" {
			utils.SendErrorResponse(w, http.StatusBadRequest, "Name, type, and official price are required", nil)
			return
		}

		// Generate unique ID
		newCar.ID = uuid.New().String()
		newCar.Brand = brand
		newCar.Condition = "New"
		if newCar.SafetyFeatures == nil {
			newCar.SafetyFeatures = []string{}
		}
		if newCar.Technology == nil {
			newCar.Technology = []string{}
		}
		if newCar.Dimensions == nil {
			newCar.Dimensions = map[string]string{}
		}
		if newCar.PriceChanges == nil {
			newCar.PriceChanges = map[string]string{}
		}

		ctx, cancel := context.WithTimeout(context.Background(), 5*time.Second)
		defer cancel()

		// Add new model to the brand
		filter := bson.M{brand: bson.M{"$exists": true}}
		update := bson.M{
			"$push": bson.M{
				brand + ".models": newCar,
			},
		}

		result, err := newCars.UpdateOne(ctx, filter, update)
		if err != nil {
			utils.SendErrorResponse(w, http.StatusInternalServerError, "Error adding new car", fmt.Errorf("database error: %w", err))
			return
		}
		if result.ModifiedCount == 0 {
			// Create brand document if it doesn't exist
			_, err = newCars.InsertOne(ctx, bson.M{
				brand: bson.M{
					"models": []interface{}{newCar},
				},
			})
			if err != nil {
				utils.SendErrorResponse(w, http.StatusInternalServerError, "Error creating brand", fmt.Errorf("database error: %w", err))
				return
			}
		}

		log.Printf("Successfully added new car %s to %s by user %s", newCar.ID, brand, userID)
		w.WriteHeader(http.StatusCreated)
		json.NewEncoder(w).Encode(map[string]string{"message": "New car added successfully", "id": newCar.ID})
	}
}

// updateNewCarModel handles PUT requests to update a new car model.
func updateNewCarModel(newCars, usedCars, users *mongo.Collection) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		userID, ok := r.Context().Value("user_id").(string)
		role, roleOk := r.Context().Value("role").(string)
		if !ok || !roleOk {
			utils.SendErrorResponse(w, http.StatusUnauthorized, "User not authenticated", nil)
			return
		}

		if role != "dealer" && role != "admin" {
			utils.SendErrorResponse(w, http.StatusForbidden, "Only dealers and admins can update new cars", nil)
			return
		}

		vars := mux.Vars(r)
		brand := vars["brand"]
		modelID := vars["id"]
		log.Printf("User %s (%s) attempting to update new car ID %s in brand %s", userID, role, modelID, brand)

		var updatedCar models.NewCarModel
		if err := json.NewDecoder(r.Body).Decode(&updatedCar); err != nil {
			utils.SendErrorResponse(w, http.StatusBadRequest, "Invalid request body", fmt.Errorf("decode error: %w", err))
			return
		}

		// Validate required fields
		if updatedCar.Name == "" || updatedCar.Type == "" || updatedCar.OfficialPrice == "" {
			utils.SendErrorResponse(w, http.StatusBadRequest, "Name, type, and official price are required", nil)
			return
		}

		updatedCar.ID = modelID
		updatedCar.Brand = brand
		updatedCar.Condition = "New"
		if updatedCar.SafetyFeatures == nil {
			updatedCar.SafetyFeatures = []string{}
		}
		if updatedCar.Technology == nil {
			updatedCar.Technology = []string{}
		}
		if updatedCar.Dimensions == nil {
			updatedCar.Dimensions = map[string]string{}
		}
		if updatedCar.PriceChanges == nil {
			updatedCar.PriceChanges = map[string]string{}
		}

		ctx, cancel := context.WithTimeout(context.Background(), 5*time.Second)
		defer cancel()

		filter := bson.M{brand + ".models.id": modelID}
		update := bson.M{
			"$set": bson.M{
				brand + ".models.$": updatedCar,
			},
		}

		result, err := newCars.UpdateOne(ctx, filter, update)
		if err != nil {
			utils.SendErrorResponse(w, http.StatusInternalServerError, "Error updating new car", fmt.Errorf("database error: %w", err))
			return
		}
		if result.ModifiedCount == 0 {
			utils.SendErrorResponse(w, http.StatusNotFound, fmt.Sprintf("New car %s not found in brand %s", modelID, brand), nil)
			return
		}

		log.Printf("Successfully updated new car %s in %s by user %s", modelID, brand, userID)
		w.WriteHeader(http.StatusOK)
		json.NewEncoder(w).Encode(map[string]string{"message": "New car updated successfully"})
	}
}

// deleteNewCarModel handles DELETE requests to remove a new car model.
func deleteNewCarModel(newCars, usedCars, users *mongo.Collection) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		userID, ok := r.Context().Value("user_id").(string)
		role, roleOk := r.Context().Value("role").(string)
		if !ok || !roleOk {
			utils.SendErrorResponse(w, http.StatusUnauthorized, "User not authenticated", nil)
			return
		}

		if role != "dealer" && role != "admin" {
			utils.SendErrorResponse(w, http.StatusForbidden, "Only dealers and admins can delete new cars", nil)
			return
		}

		vars := mux.Vars(r)
		brand := vars["brand"]
		modelID := vars["id"]
		log.Printf("User %s (%s) attempting to delete new car ID %s from brand %s", userID, role, modelID, brand)

		ctx, cancel := context.WithTimeout(context.Background(), 5*time.Second)
		defer cancel()

		filter := bson.M{brand: bson.M{"$exists": true}}
		update := bson.M{
			"$pull": bson.M{
				brand + ".models": bson.M{"id": modelID},
			},
		}

		result, err := newCars.UpdateOne(ctx, filter, update)
		if err != nil {
			utils.SendErrorResponse(w, http.StatusInternalServerError, "Error deleting new car", fmt.Errorf("database error: %w", err))
			return
		}
		if result.ModifiedCount == 0 {
			utils.SendErrorResponse(w, http.StatusNotFound, fmt.Sprintf("New car %s not found in brand %s", modelID, brand), nil)
			return
		}

		log.Printf("Successfully deleted new car %s from %s by user %s", modelID, brand, userID)
		w.WriteHeader(http.StatusOK)
		json.NewEncoder(w).Encode(map[string]string{"message": "New car deleted successfully"})
	}
}

// addModel handles POST requests to add a new used car model.
func addModel(newCars, usedCars, users *mongo.Collection) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		userID, ok := r.Context().Value("user_id").(string)
		role, roleOk := r.Context().Value("role").(string)
		if !ok || !roleOk {
			utils.SendErrorResponse(w, http.StatusUnauthorized, "User not authenticated", nil)
			return
		}

		if role != "buyer" && role != "seller" && role != "dealer" && role != "admin" {
			utils.SendErrorResponse(w, http.StatusForbidden, "Insufficient permissions", nil)
			return
		}

		vars := mux.Vars(r)
		brand := vars["brand"]
		log.Printf("User %s (%s) attempting to add used car to brand %s", userID, role, brand)

		// Check seller car limit
		if role == "seller" {
			var user models.User
			ctx, cancel := context.WithTimeout(context.Background(), 5*time.Second)
			defer cancel()
			err := users.FindOne(ctx, bson.M{"_id": userID}).Decode(&user)
			if err != nil {
				utils.SendErrorResponse(w, http.StatusInternalServerError, "Error fetching user", err)
				return
			}
			if user.SellerDetails == nil {
				user.SellerDetails = &models.SellerDetails{CarCount: 0}
			}
			if user.SellerDetails.CarCount >= 2 {
				utils.SendErrorResponse(w, http.StatusForbidden, "Sellers can list up to 2 cars", nil)
				return
			}
		}

		var newCar models.UsedCarModel
		if err := json.NewDecoder(r.Body).Decode(&newCar); err != nil {
			utils.SendErrorResponse(w, http.StatusBadRequest, "Invalid request body", fmt.Errorf("decode error: %w", err))
			return
		}

		if newCar.Name == "" || newCar.Price == "" {
			utils.SendErrorResponse(w, http.StatusBadRequest, "Name and price are required", nil)
			return
		}

		// Generate unique ID
		newCar.ID = uuid.New().String()
		newCar.Brand = brand
		newCar.Condition = "Used"
		if newCar.Photos == nil {
			newCar.Photos = []string{}
		}
		if newCar.Features == nil {
			newCar.Features = []string{}
		}

		ctx, cancel := context.WithTimeout(context.Background(), 5*time.Second)
		defer cancel()

		// Add new model to the brand
		filter := bson.M{brand: bson.M{"$exists": true}}
		update := bson.M{
			"$push": bson.M{
				brand + ".models": newCar,
			},
		}

		result, err := usedCars.UpdateOne(ctx, filter, update)
		if err != nil {
			utils.SendErrorResponse(w, http.StatusInternalServerError, "Error adding used car", fmt.Errorf("database error: %w", err))
			return
		}
		if result.ModifiedCount == 0 {
			// Create brand document if it doesn't exist
			_, err = usedCars.InsertOne(ctx, bson.M{
				brand: bson.M{
					"models": []interface{}{newCar},
				},
			})
			if err != nil {
				utils.SendErrorResponse(w, http.StatusInternalServerError, "Error creating brand", fmt.Errorf("database error: %w", err))
				return
			}
		}

		// Increment seller's car count if applicable
		if role == "seller" {
			_, err = users.UpdateOne(ctx, bson.M{"_id": userID}, bson.M{
				"$inc": bson.M{"seller_details.car_count": 1},
			})
			if err != nil {
				log.Printf("Error incrementing seller car count: %v", err)
			}
		}

		log.Printf("Successfully added used car %s to %s by user %s", newCar.ID, brand, userID)
		w.WriteHeader(http.StatusCreated)
		json.NewEncoder(w).Encode(map[string]string{"message": "Used car added successfully", "id": newCar.ID})
	}
}

// updateModel handles PUT requests to update a used car model.
func updateModel(newCars, usedCars, users *mongo.Collection) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		userID, ok := r.Context().Value("user_id").(string)
		role, roleOk := r.Context().Value("role").(string)
		if !ok || !roleOk {
			utils.SendErrorResponse(w, http.StatusUnauthorized, "User not authenticated", nil)
			return
		}

		if role != "buyer" && role != "seller" && role != "dealer" && role != "admin" {
			utils.SendErrorResponse(w, http.StatusForbidden, "Insufficient permissions", nil)
			return
		}

		vars := mux.Vars(r)
		brand := vars["brand"]
		modelID := vars["id"]
		log.Printf("User %s (%s) attempting to update used car ID %s in brand %s", userID, role, modelID, brand)

		var updatedCar models.UsedCarModel
		if err := json.NewDecoder(r.Body).Decode(&updatedCar); err != nil {
			utils.SendErrorResponse(w, http.StatusBadRequest, "Invalid request body", fmt.Errorf("decode error: %w", err))
			return
		}

		updatedCar.ID = modelID
		updatedCar.Brand = brand
		updatedCar.Condition = "Used"
		if updatedCar.Photos == nil {
			updatedCar.Photos = []string{}
		}
		if updatedCar.Features == nil {
			updatedCar.Features = []string{}
		}

		ctx, cancel := context.WithTimeout(context.Background(), 5/time.Second)
		defer cancel()

		filter := bson.M{brand + ".models.id": modelID}
		update := bson.M{
			"$set": bson.M{
				brand + ".models.$": updatedCar,
			},
		}

		result, err := usedCars.UpdateOne(ctx, filter, update)
		if err != nil {
			utils.SendErrorResponse(w, http.StatusInternalServerError, "Error updating car", fmt.Errorf("database error: %w", err))
			return
		}
		if result.ModifiedCount == 0 {
			utils.SendErrorResponse(w, http.StatusNotFound, fmt.Sprintf("Used car %s not found in brand %s", modelID, brand), nil)
			return
		}

		log.Printf("Successfully updated used car %s in %s by user %s", modelID, brand, userID)
		w.WriteHeader(http.StatusOK)
		json.NewEncoder(w).Encode(map[string]string{"message": "Car updated successfully"})
	}
}

// deleteModel handles DELETE requests to remove a used car model.
func deleteModel(newCars, usedCars, users *mongo.Collection) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		userID, ok := r.Context().Value("user_id").(string)
		role, roleOk := r.Context().Value("role").(string)
		if !ok || !roleOk {
			utils.SendErrorResponse(w, http.StatusUnauthorized, "User not authenticated", nil)
			return
		}

		if role != "buyer" && role != "seller" && role != "dealer" && role != "admin" {
			utils.SendErrorResponse(w, http.StatusForbidden, "Insufficient permissions", nil)
			return
		}

		vars := mux.Vars(r)
		brand := vars["brand"]
		modelID := vars["id"]
		log.Printf("User %s (%s) attempting to delete used car ID %s from brand %s", userID, role, modelID, brand)

		ctx, cancel := context.WithTimeout(context.Background(), 5*time.Second)
		defer cancel()

		filter := bson.M{brand: bson.M{"$exists": true}}
		update := bson.M{
			"$pull": bson.M{
				brand + ".models": bson.M{"id": modelID},
			},
		}

		result, err := usedCars.UpdateOne(ctx, filter, update)
		if err != nil {
			utils.SendErrorResponse(w, http.StatusInternalServerError, "Error deleting car", fmt.Errorf("database error: %w", err))
			return
		}
		if result.ModifiedCount == 0 {
			utils.SendErrorResponse(w, http.StatusNotFound, fmt.Sprintf("Used car %s not found in brand %s", modelID, brand), nil)
			return
		}

		// Decrement seller's car count if applicable
		if role == "seller" {
			_, err = users.UpdateOne(ctx, bson.M{"_id": userID}, bson.M{
				"$inc": bson.M{"seller_details.car_count": -1},
			})
			if err != nil {
				log.Printf("Error decrementing seller car count: %v", err)
			}
		}

		log.Printf("Successfully deleted used car %s from %s by user %s", modelID, brand, userID)
		w.WriteHeader(http.StatusOK)
		json.NewEncoder(w).Encode(map[string]string{"message": "Car deleted successfully"})
	}
}

func getAllCars(newCars, usedCars *mongo.Collection) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		log.Println("Fetching all cars...")
		ctx, cancel := context.WithTimeout(context.Background(), 10*time.Second)
		defer cancel()

		var allCars []models.Car

		// Process new cars
		newCursor, err := newCars.Find(ctx, bson.M{})
		if err != nil {
			utils.SendErrorResponse(w, http.StatusInternalServerError, "Error querying new cars collection", fmt.Errorf("database error: %w", err))
			return
		}
		defer newCursor.Close(ctx)
		log.Println("Processing new cars collection...")
		newCarCount := 0

		for newCursor.Next(ctx) {
			var rawDoc bson.M
			if err := newCursor.Decode(&rawDoc); err != nil {
				log.Printf("Error decoding new car document: %v", err)
				continue
			}

			for key, value := range rawDoc {
				if key == "_id" {
					continue
				}
				brand := key
				brandData, ok := value.(bson.M)
				if !ok {
					log.Printf("Invalid brand data format for %s", brand)
					continue
				}
				modelsData, ok := brandData["models"].(bson.A)
				if !ok {
					log.Printf("Invalid models data format for brand %s", brand)
					continue
				}

				for _, modelData := range modelsData {
					modelMap, ok := modelData.(bson.M)
					if !ok {
						log.Printf("Invalid model data format in %s", brand)
						continue
					}
					jsonData, err := json.Marshal(modelMap)
					if err != nil {
						log.Printf("Error marshaling model data in %s: %v", brand, err)
						continue
					}

					var newCar models.NewCarModel
					if err := json.Unmarshal(jsonData, &newCar); err != nil {
						log.Printf("Error unmarshaling model data in %s: %v", brand, err)
						continue
					}

					newCar.Brand = brand
					newCar.Condition = "New"
					if newCar.PhotoLink == "" {
						log.Printf("No photo_link found for new car %s (ID: %s), setting to empty string", newCar.Name, newCar.ID)
					}
					allCars = append(allCars, models.Car{
						ID:             newCar.ID,
						Name:           newCar.Name,
						Brand:          newCar.Brand,
						Type:           newCar.Type,
						Year:           newCar.Year,
						OfficialPrice:  newCar.OfficialPrice,
						PhotoLink:      newCar.PhotoLink,
						Condition:      newCar.Condition,
						Trending:       newCar.Trending,
						Engine:         newCar.Engine,
						Horsepower:     newCar.Horsepower,
						Transmission:   newCar.Transmission,
						FuelEfficiency: newCar.FuelEfficiency,
						Dimensions:     newCar.Dimensions,
						SafetyFeatures: newCar.SafetyFeatures,
						Technology:     newCar.Technology,
						PriceChanges:   newCar.PriceChanges,
					})
					newCarCount++
				}
			}
		}
		log.Printf("Found %d new cars", newCarCount)

		// Process used cars
		usedCursor, err := usedCars.Find(ctx, bson.M{})
		if err != nil {
			utils.SendErrorResponse(w, http.StatusInternalServerError, "Error querying used cars collection", fmt.Errorf("database error: %w", err))
			return
		}
		defer usedCursor.Close(ctx)
		log.Println("Processing used cars collection...")
		usedCarCount := 0

		for usedCursor.Next(ctx) {
			var rawDoc bson.M
			if err := usedCursor.Decode(&rawDoc); err != nil {
				log.Printf("Error decoding used car document: %v", err)
				continue
			}

			for key, value := range rawDoc {
				if key == "_id" {
					continue
				}
				brand := key
				brandData, ok := value.(bson.M)
				if !ok {
					log.Printf("Invalid brand data format for %s", brand)
					continue
				}
				modelsData, ok := brandData["models"].(bson.A)
				if !ok {
					log.Printf("Invalid models data format for brand %s", brand)
					continue
				}

				for _, modelData := range modelsData {
					modelMap, ok := modelData.(bson.M)
					if !ok {
						log.Printf("Invalid model data format in %s", brand)
						continue
					}
					jsonData, err := json.Marshal(modelMap)
					if err != nil {
						log.Printf("Error marshaling model data in %s: %v", brand, err)
						continue
					}

					var usedCar models.UsedCarModel
					if err := json.Unmarshal(jsonData, &usedCar); err != nil {
						log.Printf("Error unmarshaling model data in %s: %v", brand, err)
						continue
					}

					usedCar.Brand = brand
					usedCar.Condition = "Used"
					if usedCar.Photos == nil {
						usedCar.Photos = []string{}
						log.Printf("No photos found for used car %s (ID: %s), setting to empty array", usedCar.Name, usedCar.ID)
					}
					allCars = append(allCars, models.Car{
						ID:           usedCar.ID,
						Name:         usedCar.Name,
						Brand:        usedCar.Brand,
						BodyType:     usedCar.BodyType,
						Year:         usedCar.Year,
						Price:        usedCar.Price,
						Photos:       usedCar.Photos,
						Condition:    usedCar.Condition,
						KM:           usedCar.KM,
						Variant:      usedCar.Variant,
						City:         usedCar.City,
						Color:        usedCar.Color,
						Engine:       usedCar.Engine,
						Horsepower:   usedCar.Horsepower,
						Transmission: usedCar.Transmission,
					})
					usedCarCount++
				}
			}
		}
		log.Printf("Found %d used cars", usedCarCount)

		log.Printf("Returning total of %d cars", len(allCars))
		w.Header().Set("Content-Type", "application/json")
		if err := json.NewEncoder(w).Encode(allCars); err != nil {
			utils.SendErrorResponse(w, http.StatusInternalServerError, "Error encoding response", fmt.Errorf("encode error: %w", err))
		}
	}
}

// getCarById handles GET requests to fetch a car by ID.
func getCarById(newCars, usedCars *mongo.Collection) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		vars := mux.Vars(r)
		carID := vars["id"]
		log.Printf("Searching for car with ID %s", carID)

		ctx, cancel := context.WithTimeout(context.Background(), 5*time.Second)
		defer cancel()

		// Check new cars
		newCursor, err := newCars.Find(ctx, bson.M{})
		if err != nil {
			log.Printf("Error querying new cars for ID %s: %v", carID, err)
		} else {
			defer newCursor.Close(ctx)
			log.Println("Checking new cars collection...")
			for newCursor.Next(ctx) {
				var rawDoc bson.M
				if err := newCursor.Decode(&rawDoc); err != nil {
					log.Printf("Error decoding new car document: %v", err)
					continue
				}

				for key, value := range rawDoc {
					if key == "_id" {
						continue
					}
					brand := key
					brandData, ok := value.(bson.M)
					if !ok {
						log.Printf("Invalid brand data format for %s", brand)
						continue
					}
					modelsData, ok := brandData["models"].(bson.A)
					if !ok {
						log.Printf("Invalid models data format for %s", brand)
						continue
					}

					for _, modelData := range modelsData {
						modelMap, ok := modelData.(bson.M)
						if !ok {
							log.Printf("Invalid model data format in %s", brand)
							continue
						}
						jsonData, err := json.Marshal(modelMap)
						if err != nil {
							log.Printf("Error marshaling model data in %s: %v", brand, err)
							continue
						}

						var newCar models.NewCarModel
						if err := json.Unmarshal(jsonData, &newCar); err != nil {
							log.Printf("Error unmarshaling model data in %s: %v", brand, err)
							continue
						}

						if newCar.ID == carID {
							newCar.Brand = brand
							newCar.Condition = "New"
							if newCar.PhotoLink == "" {
								log.Printf("No photo_link found for new car %s (ID: %s), setting to empty string", newCar.Name, newCar.ID)
							}
							car := models.Car{
								ID:             newCar.ID,
								Name:           newCar.Name,
								Brand:          newCar.Brand,
								Type:           newCar.Type,
								Year:           newCar.Year,
								OfficialPrice:  newCar.OfficialPrice,
								PhotoLink:      newCar.PhotoLink,
								Condition:      newCar.Condition,
								Trending:       newCar.Trending,
								Engine:         newCar.Engine,
								Horsepower:     newCar.Horsepower,
								Transmission:   newCar.Transmission,
								FuelEfficiency: newCar.FuelEfficiency,
								Dimensions:     newCar.Dimensions,
								SafetyFeatures: newCar.SafetyFeatures,
								Technology:     newCar.Technology,
								PriceChanges:   newCar.PriceChanges,
							}
							log.Printf("Found new car with ID %s: %s", carID, newCar.Name)
							w.Header().Set("Content-Type", "application/json")
							if err := json.NewEncoder(w).Encode(car); err != nil {
								utils.SendErrorResponse(w, http.StatusInternalServerError, "Error encoding response", fmt.Errorf("encode error: %w", err))
							}
							return
						}
					}
				}
			}
			log.Printf("Car ID %s not found in new cars", carID)
		}

		// Check used cars
		usedCursor, err := usedCars.Find(ctx, bson.M{})
		if err != nil {
			log.Printf("Error querying used cars for ID %s: %v", carID, err)
		} else {
			defer usedCursor.Close(ctx)
			log.Println("Checking used cars collection...")
			for usedCursor.Next(ctx) {
				var rawDoc bson.M
				if err := usedCursor.Decode(&rawDoc); err != nil {
					log.Printf("Error decoding used car document: %v", err)
					continue
				}

				for key, value := range rawDoc {
					if key == "_id" {
						continue
					}
					brand := key
					brandData, ok := value.(bson.M)
					if !ok {
						log.Printf("Invalid brand data format for %s", brand)
						continue
					}
					modelsData, ok := brandData["models"].(bson.A)
					if !ok {
						log.Printf("Invalid models data format for %s", brand)
						continue
					}

					for _, modelData := range modelsData {
						modelMap, ok := modelData.(bson.M)
						if !ok {
							log.Printf("Invalid model data format in %s", brand)
							continue
						}
						jsonData, err := json.Marshal(modelMap)
						if err != nil {
							log.Printf("Error marshaling model data in %s: %v", brand, err)
							continue
						}

						var usedCar models.UsedCarModel
						if err := json.Unmarshal(jsonData, &usedCar); err != nil {
							log.Printf("Error unmarshaling model data in %s: %v", brand, err)
							continue
						}

						if usedCar.ID == carID {
							usedCar.Brand = brand
							usedCar.Condition = "Used"
							if usedCar.Photos == nil {
								usedCar.Photos = []string{}
								log.Printf("No photos found for used car %s (ID: %s), setting to empty array", usedCar.Name, usedCar.ID)
							}
							car := models.Car{
								ID:           usedCar.ID,
								Name:         usedCar.Name,
								Brand:        usedCar.Brand,
								BodyType:     usedCar.BodyType,
								Year:         usedCar.Year,
								Price:        usedCar.Price,
								Photos:       usedCar.Photos,
								Condition:    usedCar.Condition,
								KM:           usedCar.KM,
								Variant:      usedCar.Variant,
								City:         usedCar.City,
								Color:        usedCar.Color,
								Engine:       usedCar.Engine,
								Horsepower:   usedCar.Horsepower,
								Transmission: usedCar.Transmission,
							}
							log.Printf("Found used car with ID %s: %s", carID, usedCar.Name)
							w.Header().Set("Content-Type", "application/json")
							if err := json.NewEncoder(w).Encode(car); err != nil {
								utils.SendErrorResponse(w, http.StatusInternalServerError, "Error encoding response", fmt.Errorf("encode error: %w", err))
							}
							return
						}
					}
				}
			}
			log.Printf("Car ID %s not found in used cars", carID)
		}

		utils.SendErrorResponse(w, http.StatusNotFound, fmt.Sprintf("Car with ID %s not found in any collection", carID), nil)
	}
}

// searchCars handles GET requests to search cars based on query parameters.
func searchCars(newCars, usedCars *mongo.Collection) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		query := r.URL.Query().Get("query")
		brand := r.URL.Query().Get("brand")
		carType := r.URL.Query().Get("type")
		condition := r.URL.Query().Get("condition")
		minPriceStr := r.URL.Query().Get("minPrice")
		maxPriceStr := r.URL.Query().Get("maxPrice")
		log.Printf("Searching cars with query: query=%s, brand=%s, type=%s, condition=%s, minPrice=%s, maxPrice=%s",
			query, brand, carType, condition, minPriceStr, maxPriceStr)

		var minPrice, maxPrice int
		if minPriceStr != "" {
			var err error
			minPrice, err = strconv.Atoi(minPriceStr)
			if err != nil {
				utils.SendErrorResponse(w, http.StatusBadRequest, "Invalid minPrice value", fmt.Errorf("parse error: %w", err))
				return
			}
		}
		if maxPriceStr != "" {
			var err error
			maxPrice, err = strconv.Atoi(maxPriceStr)
			if err != nil {
				utils.SendErrorResponse(w, http.StatusBadRequest, "Invalid maxPrice value", fmt.Errorf("parse error: %w", err))
				return
			}
		}

		ctx, cancel := context.WithTimeout(context.Background(), 10*time.Second)
		defer cancel()

		var matchedCars []models.Car
		collections := []*mongo.Collection{newCars, usedCars}
		if condition == "new" {
			collections = []*mongo.Collection{newCars}
			log.Println("Searching only new cars")
		} else if condition == "used" {
			collections = []*mongo.Collection{usedCars}
			log.Println("Searching only used cars")
		} else {
			log.Println("Searching both new and used cars")
		}

		for _, collection := range collections {
			isNew := collection == newCars
			collectionName := "newCars"
			if !isNew {
				collectionName = "usedCars"
			}

			cursor, err := collection.Find(ctx, bson.M{})
			if err != nil {
				log.Printf("Error querying %s collection: %v", collectionName, err)
				continue
			}
			defer cursor.Close(ctx)
			log.Printf("Processing %s collection...", collectionName)

			for cursor.Next(ctx) {
				var rawDoc bson.M
				if err := cursor.Decode(&rawDoc); err != nil {
					log.Printf("Error decoding document in %s: %v", collectionName, err)
					continue
				}

				for key, value := range rawDoc {
					if key == "_id" {
						continue
					}
					brandName := key
					if brand != "" && !strings.EqualFold(brandName, brand) {
						continue
					}

					brandData, ok := value.(bson.M)
					if !ok {
						log.Printf("Invalid brand data format for %s in %s", brandName, collectionName)
						continue
					}
					modelsData, ok := brandData["models"].(bson.A)
					if !ok {
						log.Printf("Invalid models data format for %s in %s", brandName, collectionName)
						continue
					}

					for _, modelData := range modelsData {
						modelMap, ok := modelData.(bson.M)
						if !ok {
							log.Printf("Invalid model data format in %s/%s", collectionName, brandName)
							continue
						}
						jsonData, err := json.Marshal(modelMap)
						if err != nil {
							log.Printf("Error marshaling model data in %s/%s: %v", collectionName, brandName, err)
							continue
						}

						if isNew {
							var newCar models.NewCarModel
							if err := json.Unmarshal(jsonData, &newCar); err != nil {
								log.Printf("Error unmarshaling model data in %s/%s: %v", collectionName, brandName, err)
								continue
							}
							if !utils.MatchesSearchCriteria(newCar.Name, brandName, newCar.Type, query, carType) {
								continue
							}
							price := utils.ParsePriceValue(newCar.OfficialPrice)
							if (minPrice > 0 && price < minPrice) || (maxPrice > 0 && price > maxPrice) {
								continue
							}
							newCar.Brand = brandName
							newCar.Condition = "New"
							if newCar.PhotoLink == "" {
								log.Printf("No photo_link found for new car %s (ID: %s), setting to empty string", newCar.Name, newCar.ID)
							}
							matchedCars = append(matchedCars, models.Car{
								ID:             newCar.ID,
								Name:           newCar.Name,
								Brand:          newCar.Brand,
								Type:           newCar.Type,
								Year:           newCar.Year,
								OfficialPrice:  newCar.OfficialPrice,
								PhotoLink:      newCar.PhotoLink,
								Condition:      newCar.Condition,
								Trending:       newCar.Trending,
								Engine:         newCar.Engine,
								Horsepower:     newCar.Horsepower,
								Transmission:   newCar.Transmission,
								FuelEfficiency: newCar.FuelEfficiency,
								Dimensions:     newCar.Dimensions,
								SafetyFeatures: newCar.SafetyFeatures,
								Technology:     newCar.Technology,
								PriceChanges:   newCar.PriceChanges,
							})
							log.Printf("Matched new car: %s (ID: %s)", newCar.Name, newCar.ID)
						} else {
							var usedCar models.UsedCarModel
							if err := json.Unmarshal(jsonData, &usedCar); err != nil {
								log.Printf("Error unmarshaling model data in %s/%s: %v", collectionName, brandName, err)
								continue
							}
							if !utils.MatchesSearchCriteria(usedCar.Name, brandName, usedCar.BodyType, query, carType) {
								continue
							}
							price := utils.ParsePriceValue(usedCar.Price)
							if (minPrice > 0 && price < minPrice) || (maxPrice > 0 && price > maxPrice) {
								continue
							}
							usedCar.Brand = brandName
							usedCar.Condition = "Used"
							if usedCar.Photos == nil {
								usedCar.Photos = []string{}
								log.Printf("No photos found for used car %s (ID: %s), setting to empty array", usedCar.Name, usedCar.ID)
							}
							matchedCars = append(matchedCars, models.Car{
								ID:           usedCar.ID,
								Name:         usedCar.Name,
								Brand:        usedCar.Brand,
								BodyType:     usedCar.BodyType,
								Year:         usedCar.Year,
								Price:        usedCar.Price,
								Photos:       usedCar.Photos,
								Condition:    usedCar.Condition,
								KM:           usedCar.KM,
								Variant:      usedCar.Variant,
								City:         usedCar.City,
								Color:        usedCar.Color,
								Engine:       usedCar.Engine,
								Horsepower:   usedCar.Horsepower,
								Transmission: usedCar.Transmission,
							})
							log.Printf("Matched used car: %s (ID: %s)", usedCar.Name, usedCar.ID)
						}
					}
				}
			}
		}

		log.Printf("Search completed, returning %d matching cars", len(matchedCars))
		w.Header().Set("Content-Type", "application/json")
		if err := json.NewEncoder(w).Encode(matchedCars); err != nil {
			utils.SendErrorResponse(w, http.StatusInternalServerError, "Error encoding response", fmt.Errorf("encode error: %w", err))
		}
	}
}

// getCarsByType handles GET requests to fetch cars by type.
func getCarsByType(newCars, usedCars *mongo.Collection) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		vars := mux.Vars(r)
		carType := vars["type"]
		log.Printf("Fetching cars of type %s", carType)

		ctx, cancel := context.WithTimeout(context.Background(), 10*time.Second)
		defer cancel()

		var matchedCars []models.Car

		for _, collection := range []*mongo.Collection{newCars, usedCars} {
			isNew := collection == newCars
			collectionName := "newCars"
			if !isNew {
				collectionName = "usedCars"
			}

			cursor, err := collection.Find(ctx, bson.M{})
			if err != nil {
				log.Printf("Error querying %s collection: %v", collectionName, err)
				continue
			}
			defer cursor.Close(ctx)
			log.Printf("Processing %s collection for type %s...", collectionName, carType)

			for cursor.Next(ctx) {
				var rawDoc bson.M
				if err := cursor.Decode(&rawDoc); err != nil {
					log.Printf("Error decoding document in %s: %v", collectionName, err)
					continue
				}

				for key, value := range rawDoc {
					if key == "_id" {
						continue
					}
					brand := key
					brandData, ok := value.(bson.M)
					if !ok {
						log.Printf("Invalid brand data format for %s in %s", brand, collectionName)
						continue
					}
					modelsData, ok := brandData["models"].(bson.A)
					if !ok {
						log.Printf("Invalid models data format for %s in %s", brand, collectionName)
						continue
					}

					for _, modelData := range modelsData {
						modelMap, ok := modelData.(bson.M)
						if !ok {
							log.Printf("Invalid model data format in %s/%s", collectionName, brand)
							continue
						}
						jsonData, err := json.Marshal(modelMap)
						if err != nil {
							log.Printf("Error marshaling model data in %s/%s: %v", collectionName, brand, err)
							continue
						}

						if isNew {
							var newCar models.NewCarModel
							if err := json.Unmarshal(jsonData, &newCar); err != nil {
								log.Printf("Error unmarshaling model data in %s/%s: %v", collectionName, brand, err)
								continue
							}
							if strings.EqualFold(newCar.Type, carType) {
								newCar.Brand = brand
								newCar.Condition = "New"
								if newCar.PhotoLink == "" {
									log.Printf("No photo_link found for new car %s (ID: %s), setting to empty string", newCar.Name, newCar.ID)
								}
								matchedCars = append(matchedCars, models.Car{
									ID:             newCar.ID,
									Name:           newCar.Name,
									Brand:          newCar.Brand,
									Type:           newCar.Type,
									Year:           newCar.Year,
									OfficialPrice:  newCar.OfficialPrice,
									PhotoLink:      newCar.PhotoLink,
									Condition:      newCar.Condition,
									Trending:       newCar.Trending,
									Engine:         newCar.Engine,
									Horsepower:     newCar.Horsepower,
									Transmission:   newCar.Transmission,
									FuelEfficiency: newCar.FuelEfficiency,
									Dimensions:     newCar.Dimensions,
									SafetyFeatures: newCar.SafetyFeatures,
									Technology:     newCar.Technology,
									PriceChanges:   newCar.PriceChanges,
								})
								log.Printf("Matched new car of type %s: %s (ID: %s)", carType, newCar.Name, newCar.ID)
							}
						} else {
							var usedCar models.UsedCarModel
							if err := json.Unmarshal(jsonData, &usedCar); err != nil {
								log.Printf("Error unmarshaling model data in %s/%s: %v", collectionName, brand, err)
								continue
							}
							if strings.EqualFold(usedCar.BodyType, carType) {
								usedCar.Brand = brand
								usedCar.Condition = "Used"
								if usedCar.Photos == nil {
									usedCar.Photos = []string{}
									log.Printf("No photos found for used car %s (ID: %s), setting to empty array", usedCar.Name, usedCar.ID)
								}
								matchedCars = append(matchedCars, models.Car{
									ID:           usedCar.ID,
									Name:         usedCar.Name,
									Brand:        usedCar.Brand,
									BodyType:     usedCar.BodyType,
									Year:         usedCar.Year,
									Price:        usedCar.Price,
									Photos:       usedCar.Photos,
									Condition:    usedCar.Condition,
									KM:           usedCar.KM,
									Variant:      usedCar.Variant,
									City:         usedCar.City,
									Color:        usedCar.Color,
									Engine:       usedCar.Engine,
									Horsepower:   usedCar.Horsepower,
									Transmission: usedCar.Transmission,
								})
								log.Printf("Matched used car of type %s: %s (ID: %s)", carType, usedCar.Name, usedCar.ID)
							}
						}
					}
				}
			}
		}

		log.Printf("Found %d cars of type %s", len(matchedCars), carType)
		w.Header().Set("Content-Type", "application/json")
		if err := json.NewEncoder(w).Encode(matchedCars); err != nil {
			utils.SendErrorResponse(w, http.StatusInternalServerError, "Error encoding response", fmt.Errorf("encode error: %w", err))
		}
	}
}

// getTrendingCars handles GET requests to fetch trending cars.
func getTrendingCars(newCars, usedCars *mongo.Collection) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		log.Println("Fetching trending cars...")
		ctx, cancel := context.WithTimeout(context.Background(), 10*time.Second)
		defer cancel()

		var trendingCars []models.Car

		cursor, err := newCars.Find(ctx, bson.M{})
		if err != nil {
			utils.SendErrorResponse(w, http.StatusInternalServerError, "Error querying new cars for trending", fmt.Errorf("database error: %w", err))
			return
		}
		defer cursor.Close(ctx)
		log.Println("Processing new cars collection for trending cars...")

		trendingCount := 0
		for cursor.Next(ctx) {
			var rawDoc bson.M
			if err := cursor.Decode(&rawDoc); err != nil {
				log.Printf("Error decoding document: %v", err)
				continue
			}

			for key, value := range rawDoc {
				if key == "_id" {
					continue
				}
				brand := key
				brandData, ok := value.(bson.M)
				if !ok {
					log.Printf("Invalid brand data format for %s", brand)
					continue
				}
				modelsData, ok := brandData["models"].(bson.A)
				if !ok {
					log.Printf("Invalid models data format for %s", brand)
					continue
				}

				for _, modelData := range modelsData {
					modelMap, ok := modelData.(bson.M)
					if !ok {
						log.Printf("Invalid model data format in %s", brand)
						continue
					}
					jsonData, err := json.Marshal(modelMap)
					if err != nil {
						log.Printf("Error marshaling model data in %s: %v", brand, err)
						continue
					}

					var newCar models.NewCarModel
					if err := json.Unmarshal(jsonData, &newCar); err != nil {
						log.Printf("Error unmarshaling model data in %s: %v", brand, err)
						continue
					}

					if newCar.Trending {
						newCar.Brand = brand
						newCar.Condition = "New"
						if newCar.PhotoLink == "" {
							log.Printf("No photo_link found for trending car %s (ID: %s), setting to empty string", newCar.Name, newCar.ID)
						}
						trendingCars = append(trendingCars, models.Car{
							ID:             newCar.ID,
							Name:           newCar.Name,
							Brand:          newCar.Brand,
							Type:           newCar.Type,
							Year:           newCar.Year,
							OfficialPrice:  newCar.OfficialPrice,
							PhotoLink:      newCar.PhotoLink,
							Condition:      newCar.Condition,
							Trending:       newCar.Trending,
							Engine:         newCar.Engine,
							Horsepower:     newCar.Horsepower,
							Transmission:   newCar.Transmission,
							FuelEfficiency: newCar.FuelEfficiency,
							Dimensions:     newCar.Dimensions,
							SafetyFeatures: newCar.SafetyFeatures,
							Technology:     newCar.Technology,
							PriceChanges:   newCar.PriceChanges,
						})
						trendingCount++
						log.Printf("Found trending car: %s (ID: %s)", newCar.Name, newCar.ID)
					}
				}
			}
		}

		log.Printf("Returning %d trending cars", trendingCount)
		w.Header().Set("Content-Type", "application/json")
		if err := json.NewEncoder(w).Encode(trendingCars); err != nil {
			utils.SendErrorResponse(w, http.StatusInternalServerError, "Error encoding response", fmt.Errorf("encode error: %w", err))
		}
	}
}
