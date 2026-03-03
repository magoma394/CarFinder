package middleware

import (
	"log"
	"net/http"
)

// EnableCORS is a middleware that adds CORS headers to responses.
func EnableCORS(next http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		log.Printf("Received %s request for %s", r.Method, r.URL.Path)
		
		// Allow specific origins instead of wildcard for better security in production
		w.Header().Set("Access-Control-Allow-Origin", "*")
		
		// Add more headers that might be needed
		w.Header().Set("Access-Control-Allow-Methods", "GET, POST, PUT, DELETE, OPTIONS")
		w.Header().Set("Access-Control-Allow-Headers", "Content-Type, Authorization, Accept, X-Requested-With")
		w.Header().Set("Access-Control-Allow-Credentials", "true")
		w.Header().Set("Access-Control-Max-Age", "3600") // Cache preflight for 1 hour

		// Handle preflight OPTIONS requests
		if r.Method == "OPTIONS" {
			log.Println("Handling OPTIONS preflight request")
			w.WriteHeader(http.StatusOK)
			return
		}
		
		next.ServeHTTP(w, r)
	})
}
