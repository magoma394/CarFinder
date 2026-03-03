package handlers

import (
	"context"
	"encoding/json"
	"net/http"
	"time"

	"backend/internal/middleware"
	"backend/internal/models"

	"github.com/gorilla/mux"
	"go.mongodb.org/mongo-driver/bson/primitive"
	"go.mongodb.org/mongo-driver/mongo"
)

// RegisterRoutes registers all API routes with the provided router and MongoDB collections.
func RegisterRoutes(r *mux.Router, newCars, usedCars, users, tokens, contacts *mongo.Collection) {
	// API base path
	api := r.PathPrefix("/api").Subrouter()

	// Contact route (no authentication required)
	api.HandleFunc("/contact", SaveContact(contacts)).Methods("POST")

	// Authentication routes (no authentication required)
	api.HandleFunc("/auth/register", Register(users)).Methods("POST")
	api.HandleFunc("/auth/login", Login(users)).Methods("POST")
	api.HandleFunc("/auth/reset-password/request", RequestPasswordReset(users, tokens)).Methods("POST")
	api.HandleFunc("/auth/reset-password", ResetPassword(users, tokens)).Methods("POST")

	// User routes (require authentication)
	userRoutes := api.PathPrefix("/users").Subrouter()
	userRoutes.Use(middleware.AuthMiddleware)
	userRoutes.HandleFunc("/me", GetProfile(users)).Methods("GET")
	userRoutes.HandleFunc("/me", UpdateProfile(users)).Methods("PUT")
	userRoutes.Use(middleware.AuthMiddleware)
	userRoutes.HandleFunc("/me", GetProfile(users)).Methods("GET")

	// Admin routes (require authentication and admin role)
	adminRoutes := api.PathPrefix("/admin").Subrouter()
	adminRoutes.Use(middleware.AuthMiddleware, middleware.RequireRole("admin"))
	adminRoutes.HandleFunc("/users", ListUsers(users)).Methods("GET")
	adminRoutes.HandleFunc("/users/delete", DeleteUser(users)).Methods("DELETE")

	// Car-related routes
	carRoutes := api.PathPrefix("/cars").Subrouter()
	// Public routes (no authentication required)
	carRoutes.HandleFunc("", getAllCars(newCars, usedCars)).Methods("GET")
	carRoutes.HandleFunc("/{id}", getCarById(newCars, usedCars)).Methods("GET")
	carRoutes.HandleFunc("/type/{type}", getCarsByType(newCars, usedCars)).Methods("GET")
	carRoutes.HandleFunc("/trending", getTrendingCars(newCars, usedCars)).Methods("GET")
	carRoutes.HandleFunc("/search", searchCars(newCars, usedCars)).Methods("GET")

	// Authenticated car routes for used cars (require buyer, seller, dealer, or admin role)
	protectedUsedCarRoutes := carRoutes.PathPrefix("/used").Subrouter()
	protectedUsedCarRoutes.Use(middleware.AuthMiddleware, middleware.RequireRole("buyer", "seller", "dealer", "admin"))
	protectedUsedCarRoutes.HandleFunc("/{brand}", addModel(newCars, usedCars, users)).Methods("POST")
	protectedUsedCarRoutes.HandleFunc("/{brand}/{id}", updateModel(newCars, usedCars, users)).Methods("PUT")
	protectedUsedCarRoutes.HandleFunc("/{brand}/{id}", deleteModel(newCars, usedCars, users)).Methods("DELETE")
	protectedUsedCarRoutes.HandleFunc("/{brand}/{id}/photos", addPhotoToUsedCar(newCars, usedCars, users)).Methods("POST")
	protectedUsedCarRoutes.HandleFunc("/{brand}/{id}/photos", removePhotoFromUsedCar(newCars, usedCars, users)).Methods("DELETE")

	// Authenticated car routes for new cars (require dealer or admin role)
	protectedNewCarRoutes := carRoutes.PathPrefix("/new").Subrouter()
	protectedNewCarRoutes.Use(middleware.AuthMiddleware, middleware.RequireRole("dealer", "admin"))
	protectedNewCarRoutes.HandleFunc("/{brand}", addNewCarModel(newCars, usedCars, users)).Methods("POST")
	protectedNewCarRoutes.HandleFunc("/{brand}/{id}", updateNewCarModel(newCars, usedCars, users)).Methods("PUT")
	protectedNewCarRoutes.HandleFunc("/{brand}/{id}", deleteNewCarModel(newCars, usedCars, users)).Methods("DELETE")
	protectedNewCarRoutes.HandleFunc("/{brand}/{id}/photo", updateNewCarPhotoLink(newCars, usedCars, users)).Methods("PUT")
}

// SaveContact handles the contact form submission.
func SaveContact(contacts *mongo.Collection) http.HandlerFunc {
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

		contact.ID = primitive.NewObjectID()
		contact.CreatedAt = time.Now()

		ctx, cancel := context.WithTimeout(context.Background(), 5*time.Second)
		defer cancel()

		_, err := contacts.InsertOne(ctx, contact)
		if err != nil {
			http.Error(w, "Failed to save contact", http.StatusInternalServerError)
			return
		}

		w.Header().Set("Content-Type", "application/json")
		w.WriteHeader(http.StatusOK)
		json.NewEncoder(w).Encode(map[string]string{"message": "Contact saved successfully"})
	}
}
