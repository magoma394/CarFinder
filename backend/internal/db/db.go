package db

import (
	"backend/internal/models"
	"context"
	"encoding/json"
	"fmt"
	"log"
	"net/http"
	"time"

	"go.mongodb.org/mongo-driver/bson"
	"go.mongodb.org/mongo-driver/bson/primitive"
	"go.mongodb.org/mongo-driver/mongo"
	"go.mongodb.org/mongo-driver/mongo/options"
	"golang.org/x/crypto/bcrypt"
)

// InitDB initializes the MongoDB connection and returns the client and collections.
func InitDB() (*mongo.Client, *mongo.Collection, *mongo.Collection, *mongo.Collection, *mongo.Collection, *mongo.Collection, error) {
	log.Println("Initializing database connection...")

	const connectionString = "mongodb+srv://MoazAwad:5KdEaPfrEVyM8n1v@car-project.3w08f21.mongodb.net/Car-Project?retryWrites=true&w=majority&appName=Car-Project"
	clientOptions := options.Client().ApplyURI(connectionString)

	ctx, cancel := context.WithTimeout(context.Background(), 10*time.Second)
	defer cancel()

	client, err := mongo.Connect(ctx, clientOptions)
	if err != nil {
		return nil, nil, nil, nil, nil, nil, fmt.Errorf("failed to connect to MongoDB Atlas: %w", err)
	}

	err = client.Ping(ctx, nil)
	if err != nil {
		return nil, nil, nil, nil, nil, nil, fmt.Errorf("failed to ping MongoDB Atlas: %w", err)
	}

	log.Println("Successfully connected to MongoDB Atlas!")

	// Initialize collections
	database := client.Database("Car-Project")
	newCarsCollection := database.Collection("newCars")
	usedCarsCollection := database.Collection("usedCars")
	usersCollection := database.Collection("users")
	tokensCollection := database.Collection("password_reset_tokens")
	contactsCollection := database.Collection("contacts")

	// Create unique index on email for users collection
	indexModel := mongo.IndexModel{
		Keys:    bson.D{{Key: "email", Value: 1}},
		Options: options.Index().SetUnique(true),
	}
	_, err = usersCollection.Indexes().CreateOne(ctx, indexModel)
	if err != nil {
		return nil, nil, nil, nil, nil, nil, fmt.Errorf("failed to create index on users.email: %w", err)
	}

	// Create index on token for password_reset_tokens collection
	tokenIndex := mongo.IndexModel{
		Keys:    bson.D{{Key: "token", Value: 1}},
		Options: options.Index().SetUnique(true),
	}
	_, err = tokensCollection.Indexes().CreateOne(ctx, tokenIndex)
	if err != nil {
		return nil, nil, nil, nil, nil, nil, fmt.Errorf("failed to create index on password_reset_tokens.token: %w", err)
	}

	// Create unique indexes for car IDs in newCars and usedCars collections
	newCarIndex := mongo.IndexModel{
		Keys:    bson.D{{Key: "BMW.models.id", Value: 1}, {Key: "Nissan.models.id", Value: 1}},
		Options: options.Index().SetUnique(true).SetSparse(true),
	}
	_, err = newCarsCollection.Indexes().CreateOne(ctx, newCarIndex)
	if err != nil {
		return nil, nil, nil, nil, nil, nil, fmt.Errorf("failed to create index on newCars models.id: %w", err)
	}

	usedCarIndex := mongo.IndexModel{
		Keys:    bson.D{{Key: "BMW.models.id", Value: 1}, {Key: "Nissan.models.id", Value: 1}},
		Options: options.Index().SetUnique(true).SetSparse(true),
	}
	_, err = usedCarsCollection.Indexes().CreateOne(ctx, usedCarIndex)
	if err != nil {
		return nil, nil, nil, nil, nil, nil, fmt.Errorf("failed to create index on usedCars models.id: %w", err)
	}

	// Insert default admin user if not exists
	adminEmail := "admin@carproject.com"
	var existingUser bson.M
	err = usersCollection.FindOne(ctx, bson.M{"email": adminEmail}).Decode(&existingUser)
	if err == mongo.ErrNoDocuments {
		hashedPassword, err := bcrypt.GenerateFromPassword([]byte("AdminPassword123!"), bcrypt.DefaultCost)
		if err != nil {
			return nil, nil, nil, nil, nil, nil, fmt.Errorf("failed to hash admin password: %w", err)
		}

		adminUser := bson.M{
			"email":      adminEmail,
			"password":   string(hashedPassword),
			"role":       "admin",
			"first_name": "Admin",
			"last_name":  "User",
			"verified":   true,
			"created_at": time.Now(),
			"updated_at": time.Now(),
		}
		_, err = usersCollection.InsertOne(ctx, adminUser)
		if err != nil {
			return nil, nil, nil, nil, nil, nil, fmt.Errorf("failed to insert admin user: %w", err)
		}
		log.Println("Admin user created successfully")
	} else if err != nil {
		return nil, nil, nil, nil, nil, nil, fmt.Errorf("failed to check for admin user: %w", err)
	} else {
		log.Println("Admin user already exists")
	}

	log.Printf("Collections initialized: newCars, usedCars, users, password_reset_tokens, contacts")
	return client, newCarsCollection, usedCarsCollection, usersCollection, tokensCollection, contactsCollection, nil
}

func SaveContact(contacts *mongo.Collection) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		var contact models.Contact
		if err := json.NewDecoder(r.Body).Decode(&contact); err != nil {
			http.Error(w, "Invalid request body", http.StatusBadRequest)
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

		w.WriteHeader(http.StatusOK)
		json.NewEncoder(w).Encode(map[string]string{"message": "Contact saved successfully"})
	}
}
