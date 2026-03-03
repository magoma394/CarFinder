package utils

import (
	"strconv"
	"strings"
)

// MatchesSearchCriteria checks if a car matches the search criteria.
func MatchesSearchCriteria(name, brand, carType, query, typeFilter string) bool {
	if query != "" {
		query = strings.ToLower(query)
		if !(strings.Contains(strings.ToLower(name), query) ||
			strings.Contains(strings.ToLower(brand), query)) {
			return false
		}
	}

	if typeFilter != "" && !strings.EqualFold(carType, typeFilter) {
		return false
	}

	return true
}

// ParsePriceValue extracts numeric value from a price string.
func ParsePriceValue(priceStr string) int {
	numericStr := ""
	for _, char := range priceStr {
		if char >= '0' && char <= '9' {
			numericStr += string(char)
		}
	}

	if numericStr == "" {
		return 0
	}

	price, err := strconv.Atoi(numericStr)
	if err != nil {
		return 0
	}
	return price
}
