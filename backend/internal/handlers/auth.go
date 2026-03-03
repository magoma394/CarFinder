package handlers

import (
	"bytes"
	"context"
	"crypto/rand"
	"encoding/hex"
	"encoding/json"
	"io"
	"log"
	"net/http"
	"time"

	"backend/internal/models"
	"backend/internal/utils"

	"github.com/golang-jwt/jwt/v5"
	"go.mongodb.org/mongo-driver/bson"
	"go.mongodb.org/mongo-driver/bson/primitive"
	"go.mongodb.org/mongo-driver/mongo"
	"golang.org/x/crypto/bcrypt"
)

// Register handles user registration for Buyer, Seller, and Dealer.
func Register(users *mongo.Collection) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		var user models.User

		// Read the raw request body for debugging
		body, readErr := io.ReadAll(r.Body)
		if readErr != nil {
			utils.SendErrorResponse(w, http.StatusBadRequest, "Failed to read request body", readErr)
			return
		}
		// Log the raw incoming request body
		log.Printf("Registration request body: %s", string(body))

		// Reset the request body so it can be read again
		r.Body = io.NopCloser(bytes.NewBuffer(body))

		if err := json.NewDecoder(r.Body).Decode(&user); err != nil {
			log.Printf("Failed to decode user JSON: %v", err)
			utils.SendErrorResponse(w, http.StatusBadRequest, "Invalid request body", err)
			return
		}

		// Log the decoded user
		log.Printf("Received registration: email=%s, role=%s, firstName=%s, lastName=%s",
			user.Email, user.Role, user.FirstName, user.LastName)

		if user.Email == "" || user.Password == "" || user.Role == "" {
			log.Printf("Missing required fields: email=%s, password=%v, role=%s",
				user.Email, user.Password != "", user.Role)
			utils.SendErrorResponse(w, http.StatusBadRequest, "Email, password, and role are required", nil)
			return
		}

		if user.Role != "buyer" && user.Role != "seller" && user.Role != "dealer" {
			utils.SendErrorResponse(w, http.StatusBadRequest, "Invalid role", nil)
			return
		}

		// Validate role-specific details
		if user.Role == "dealer" && (user.DealerDetails == nil || user.DealerDetails.CompanyName == "") {
			utils.SendErrorResponse(w, http.StatusBadRequest, "Dealer requires company name", nil)
			return
		}

		hashedPassword, err := bcrypt.GenerateFromPassword([]byte(user.Password), bcrypt.DefaultCost)
		if err != nil {
			utils.SendErrorResponse(w, http.StatusInternalServerError, "Error hashing password", err)
			return
		}

		user.Password = string(hashedPassword)
		user.Verified = false
		user.CreatedAt = time.Now()
		user.UpdatedAt = time.Now()
		if user.Role == "seller" && user.SellerDetails == nil {
			user.SellerDetails = &models.SellerDetails{CarCount: 0}
		}

		ctx, cancel := context.WithTimeout(context.Background(), 5*time.Second)
		defer cancel()

		result, err := users.InsertOne(ctx, user)
		if err != nil {
			if mongo.IsDuplicateKeyError(err) {
				utils.SendErrorResponse(w, http.StatusBadRequest, "Email already exists", err)
			} else {
				utils.SendErrorResponse(w, http.StatusInternalServerError, "Error creating user", err)
			}
			return
		}

		user.ID = result.InsertedID.(primitive.ObjectID).Hex()
		user.Password = "" // Don't return password
		log.Printf("Registered user: %s, role: %s", user.Email, user.Role)
		w.Header().Set("Content-Type", "application/json")
		w.WriteHeader(http.StatusCreated)
		json.NewEncoder(w).Encode(user)
	}
}

// Login handles user login and returns a JWT token and user role.
func Login(users *mongo.Collection) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		var creds struct {
			Email    string `json:"email"`
			Password string `json:"password"`
		}
		if err := json.NewDecoder(r.Body).Decode(&creds); err != nil {
			utils.SendErrorResponse(w, http.StatusBadRequest, "Invalid request body", err)
			return
		}

		ctx, cancel := context.WithTimeout(context.Background(), 5*time.Second)
		defer cancel()

		var user models.User
		err := users.FindOne(ctx, bson.M{"email": creds.Email}).Decode(&user)
		if err == mongo.ErrNoDocuments {
			utils.SendErrorResponse(w, http.StatusUnauthorized, "Invalid email or password", nil)
			return
		} else if err != nil {
			utils.SendErrorResponse(w, http.StatusInternalServerError, "Error fetching user", err)
			return
		}

		if err := bcrypt.CompareHashAndPassword([]byte(user.Password), []byte(creds.Password)); err != nil {
			utils.SendErrorResponse(w, http.StatusUnauthorized, "Invalid email or password", nil)
			return
		}

		token := jwt.NewWithClaims(jwt.SigningMethodHS256, jwt.MapClaims{
			"user_id": user.ID,
			"role":    user.Role,
			"exp":     time.Now().Add(24 * time.Hour).Unix(),
		})
		tokenString, err := token.SignedString([]byte("iamsecret"))
		if err != nil {
			utils.SendErrorResponse(w, http.StatusInternalServerError, "Error generating token", err)
			return
		}

		log.Printf("User logged in: %s, role: %s", user.Email, user.Role)
		w.Header().Set("Content-Type", "application/json")
		json.NewEncoder(w).Encode(map[string]interface{}{
			"token": tokenString,
			"user": map[string]interface{}{
				"id":    user.ID,
				"email": user.Email,
				"role":  user.Role,
			},
		})
	}
}

// RequestPasswordReset generates a password reset token.
func RequestPasswordReset(users, tokens *mongo.Collection) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		var req struct {
			Email string `json:"email"`
		}
		if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
			utils.SendErrorResponse(w, http.StatusBadRequest, "Invalid request body", err)
			return
		}

		ctx, cancel := context.WithTimeout(context.Background(), 5*time.Second)
		defer cancel()

		var user models.User
		err := users.FindOne(ctx, bson.M{"email": req.Email}).Decode(&user)
		if err == mongo.ErrNoDocuments {
			utils.SendErrorResponse(w, http.StatusNotFound, "User not found", nil)
			return
		} else if err != nil {
			utils.SendErrorResponse(w, http.StatusInternalServerError, "Error fetching user", err)
			return
		}

		tokenBytes := make([]byte, 32)
		if _, err := rand.Read(tokenBytes); err != nil {
			utils.SendErrorResponse(w, http.StatusInternalServerError, "Error generating token", err)
			return
		}
		token := hex.EncodeToString(tokenBytes)

		resetToken := models.PasswordResetToken{
			UserID:    user.ID,
			Token:     token,
			ExpiresAt: time.Now().Add(1 * time.Hour),
		}

		_, err = tokens.InsertOne(ctx, resetToken)
		if err != nil {
			utils.SendErrorResponse(w, http.StatusInternalServerError, "Error saving reset token", err)
			return
		}

		log.Printf("Password reset requested for user: %s", user.Email)
		// In production, send email with reset link (e.g., http://localhost:8080/api/auth/reset-password?token=<token>)
		w.WriteHeader(http.StatusOK)
		json.NewEncoder(w).Encode(map[string]string{"message": "Password reset token generated", "token": token})
	}
}

// ResetPassword handles password reset with a token.
func ResetPassword(users, tokens *mongo.Collection) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		var req struct {
			Token       string `json:"token"`
			NewPassword string `json:"new_password"`
		}
		if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
			utils.SendErrorResponse(w, http.StatusBadRequest, "Invalid request body", err)
			return
		}

		// Validate new password
		if len(req.NewPassword) < 8 {
			utils.SendErrorResponse(w, http.StatusBadRequest, "New password must be at least 8 characters long", nil)
			return
		}

		ctx, cancel := context.WithTimeout(context.Background(), 5*time.Second)
		defer cancel()

		var resetToken models.PasswordResetToken
		err := tokens.FindOne(ctx, bson.M{"token": req.Token}).Decode(&resetToken)
		if err == mongo.ErrNoDocuments {
			utils.SendErrorResponse(w, http.StatusBadRequest, "Invalid or expired token", nil)
			return
		} else if err != nil {
			utils.SendErrorResponse(w, http.StatusInternalServerError, "Error fetching token", err)
			return
		}

		if resetToken.ExpiresAt.Before(time.Now()) {
			utils.SendErrorResponse(w, http.StatusBadRequest, "Token has expired", nil)
			return
		}

		// Convert UserID to ObjectID
		objID, err := primitive.ObjectIDFromHex(resetToken.UserID)
		if err != nil {
			utils.SendErrorResponse(w, http.StatusBadRequest, "Invalid user ID format", err)
			return
		}

		hashedPassword, err := bcrypt.GenerateFromPassword([]byte(req.NewPassword), bcrypt.DefaultCost)
		if err != nil {
			utils.SendErrorResponse(w, http.StatusInternalServerError, "Error hashing password", err)
			return
		}

		_, err = users.UpdateOne(ctx, bson.M{"_id": objID}, bson.M{
			"$set": bson.M{"password": string(hashedPassword), "updated_at": time.Now()},
		})
		if err != nil {
			utils.SendErrorResponse(w, http.StatusInternalServerError, "Error updating password", err)
			return
		}

		_, err = tokens.DeleteOne(ctx, bson.M{"token": req.Token})
		if err != nil {
			log.Printf("Error deleting reset token: %v", err)
		}

		log.Printf("Password reset for user ID: %s", resetToken.UserID)
		w.WriteHeader(http.StatusOK)
		json.NewEncoder(w).Encode(map[string]string{"message": "Password reset successfully"})
	}
}

// GetProfile returns the authenticated user's profile.
func GetProfile(users *mongo.Collection) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		userID, ok := r.Context().Value("user_id").(string)
		if !ok {
			utils.SendErrorResponse(w, http.StatusUnauthorized, "User ID not found in context", nil)
			return
		}

		// Convert string userID to ObjectID
		objID, err := primitive.ObjectIDFromHex(userID)
		if err != nil {
			utils.SendErrorResponse(w, http.StatusBadRequest, "Invalid user ID format", err)
			return
		}

		ctx, cancel := context.WithTimeout(context.Background(), 5*time.Second)
		defer cancel()

		var user models.User
		err = users.FindOne(ctx, bson.M{"_id": objID}).Decode(&user)
		if err == mongo.ErrNoDocuments {
			utils.SendErrorResponse(w, http.StatusNotFound, "User not found", nil)
			return
		} else if err != nil {
			utils.SendErrorResponse(w, http.StatusInternalServerError, "Error fetching user", err)
			return
		}

		user.Password = "" // Don't return password
		log.Printf("Fetched profile for user: %s", user.Email)
		w.Header().Set("Content-Type", "application/json")
		json.NewEncoder(w).Encode(user)
	}
}

// UpdateProfile updates the authenticated user's profile.
func UpdateProfile(users *mongo.Collection) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		userID, ok := r.Context().Value("user_id").(string)
		if !ok {
			utils.SendErrorResponse(w, http.StatusUnauthorized, "User ID not found in context", nil)
			return
		}

		// Convert string userID to ObjectID
		objID, err := primitive.ObjectIDFromHex(userID)
		if err != nil {
			utils.SendErrorResponse(w, http.StatusBadRequest, "Invalid user ID format", err)
			return
		}

		var update struct {
			FirstName     string                `json:"first_name"`
			LastName      string                `json:"last_name"`
			Phone         string                `json:"phone"`
			BuyerDetails  *models.BuyerDetails  `json:"buyer_details"`
			SellerDetails *models.SellerDetails `json:"seller_details"`
			DealerDetails *models.DealerDetails `json:"dealer_details"`
		}
		if err := json.NewDecoder(r.Body).Decode(&update); err != nil {
			utils.SendErrorResponse(w, http.StatusBadRequest, "Invalid request body", err)
			return
		}

		// Basic validation
		if update.FirstName == "" && update.LastName == "" && update.Phone == "" &&
			update.BuyerDetails == nil && update.SellerDetails == nil && update.DealerDetails == nil {
			utils.SendErrorResponse(w, http.StatusBadRequest, "At least one field must be provided for update", nil)
			return
		}

		ctx, cancel := context.WithTimeout(context.Background(), 5*time.Second)
		defer cancel()

		updateBson := bson.M{
			"updated_at": time.Now(),
		}
		if update.FirstName != "" {
			updateBson["first_name"] = update.FirstName
		}
		if update.LastName != "" {
			updateBson["last_name"] = update.LastName
		}
		if update.Phone != "" {
			updateBson["phone"] = update.Phone
		}
		if update.BuyerDetails != nil {
			updateBson["buyer_details"] = update.BuyerDetails
		}
		if update.SellerDetails != nil {
			updateBson["seller_details"] = update.SellerDetails
		}
		if update.DealerDetails != nil {
			updateBson["dealer_details"] = update.DealerDetails
		}

		result, err := users.UpdateOne(ctx, bson.M{"_id": objID}, bson.M{"$set": updateBson})
		if err != nil {
			utils.SendErrorResponse(w, http.StatusInternalServerError, "Error updating profile", err)
			return
		}
		if result.ModifiedCount == 0 {
			utils.SendErrorResponse(w, http.StatusNotFound, "User not found or no changes made", nil)
			return
		}

		log.Printf("Updated profile for user ID: %s", userID)
		w.WriteHeader(http.StatusOK)
		json.NewEncoder(w).Encode(map[string]string{"message": "Profile updated successfully"})
	}
}
