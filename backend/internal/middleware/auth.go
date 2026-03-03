package middleware

import (
	"context"
	"log"
	"net/http"
	"strings"

	"backend/internal/utils"

	"github.com/golang-jwt/jwt/v5"
)

// AuthMiddleware verifies JWT tokens and adds user info to the context.
func AuthMiddleware(next http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		authHeader := r.Header.Get("Authorization")
		if authHeader == "" {
			utils.SendErrorResponse(w, http.StatusUnauthorized, "Missing Authorization header", nil)
			return
		}

		if !strings.HasPrefix(authHeader, "Bearer ") {
			utils.SendErrorResponse(w, http.StatusUnauthorized, "Invalid Authorization header format", nil)
			return
		}

		tokenStr := strings.TrimPrefix(authHeader, "Bearer ")
		claims := &jwt.MapClaims{}
		token, err := jwt.ParseWithClaims(tokenStr, claims, func(token *jwt.Token) (interface{}, error) {
			return []byte("iamsecret"), nil
		})

		if err != nil || !token.Valid {
			utils.SendErrorResponse(w, http.StatusUnauthorized, "Invalid or expired token", err)
			return
		}

		userID, ok := (*claims)["user_id"].(string)
		if !ok {
			utils.SendErrorResponse(w, http.StatusUnauthorized, "Invalid token claims", nil)
			return
		}
		role, ok := (*claims)["role"].(string)
		if !ok {
			utils.SendErrorResponse(w, http.StatusUnauthorized, "Invalid token claims", nil)
			return
		}

		ctx := context.WithValue(r.Context(), "user_id", userID)
		ctx = context.WithValue(ctx, "role", role)
		log.Printf("Authenticated user: %s, role: %s", userID, role)
		next.ServeHTTP(w, r.WithContext(ctx))
	})
}

// RequireRole restricts access to specific roles.
func RequireRole(roles ...string) func(http.Handler) http.Handler {
	return func(next http.Handler) http.Handler {
		return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
			role, ok := r.Context().Value("role").(string)
			if !ok {
				utils.SendErrorResponse(w, http.StatusUnauthorized, "Role not found in context", nil)
				return
			}

			for _, allowedRole := range roles {
				if role == allowedRole {
					next.ServeHTTP(w, r)
					return
				}
			}

			utils.SendErrorResponse(w, http.StatusForbidden, "Insufficient permissions", nil)
		})
	}
}
