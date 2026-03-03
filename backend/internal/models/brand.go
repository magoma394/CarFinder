package models

// BrandDocument represents a brand document in the MongoDB collection.
type BrandDocument struct {
	Models []interface{} `bson:"models"`
}
