package utils

import (
	"encoding/json"
	"log"
	"net/http"
)

// SendErrorResponse sends a standardized error response.
func SendErrorResponse(w http.ResponseWriter, statusCode int, message string, err error) {
	if err != nil {
		log.Printf("Error: %s, Details: %v", message, err)
	} else {
		log.Printf("Error: %s", message)
	}

	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(statusCode)
	response := map[string]string{"error": message}
	if err := json.NewEncoder(w).Encode(response); err != nil {
		log.Printf("Error encoding error response: %v", err)
	}
}
