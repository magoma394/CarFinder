package models

// NewCarModel represents a new car in the database.
type NewCarModel struct {
	ID             string            `json:"id" bson:"id"`
	Name           string            `json:"name" bson:"name"`
	Brand          string            `json:"brand" bson:"brand"`
	Type           string            `json:"type" bson:"type"`
	Trending       bool              `json:"trending" bson:"trending"`
	OfficialPrice  string            `json:"official_price" bson:"official_price"`
	Condition      string            `json:"condition" bson:"condition"`
	Review         string            `json:"review" bson:"review"`
	Engine         string            `json:"engine" bson:"engine"`
	Horsepower     string            `json:"horsepower" bson:"horsepower"`
	Transmission   string            `json:"transmission" bson:"transmission"`
	FuelEfficiency string            `json:"fuel_efficiency" bson:"fuel_efficiency"`
	PhotoLink      string            `json:"photo_link" bson:"photo_link"`
	Year           int               `json:"year" bson:"year"`
	Dimensions     map[string]string `json:"dimensions" bson:"dimensions"`
	SafetyFeatures []string          `json:"safety_features" bson:"safety_features"`
	Technology     []string          `json:"technology" bson:"technology"`
	PriceChanges   map[string]string `json:"price_changes" bson:"price_changes"`
}

// UsedCarModel represents a used car in the database.
type UsedCarModel struct {
	ID           string   `json:"id" bson:"id"`
	Name         string   `json:"name" bson:"name"`
	Brand        string   `json:"brand" bson:"brand"`
	BodyType     string   `json:"body_type" bson:"body_type"`
	Variant      string   `json:"variant" bson:"variant"`
	Year         int      `json:"year" bson:"year"`
	KM           int      `json:"km" bson:"km"`
	Transmission string   `json:"transmission" bson:"transmission"`
	City         string   `json:"city" bson:"city"`
	Color        string   `json:"color" bson:"color"`
	Fuel         string   `json:"fuel" bson:"fuel"`
	Engine       string   `json:"engine" bson:"engine"`
	Horsepower   string   `json:"horsepower" bson:"horsepower"`
	Price        string   `json:"price" bson:"price"`
	ConditionEn  string   `json:"condition_en" bson:"condition_en"`
	ConditionAr  string   `json:"condition_ar" bson:"condition_ar"`
	Condition    string   `json:"condition" bson:"condition"`
	GoodPrice    bool     `json:"good_price" bson:"good_price"`
	Features     []string `json:"features" bson:"features"`
	Photos       []string `json:"photos" bson:"photos"`
}

// Car represents a unified car model for API responses.
type Car struct {
	ID             string            `json:"id"`
	Name           string            `json:"name"`
	Brand          string            `json:"brand"`
	Type           string            `json:"type,omitempty"`
	BodyType       string            `json:"body_type,omitempty"`
	Year           int               `json:"year"`
	Price          string            `json:"price,omitempty"`
	OfficialPrice  string            `json:"official_price,omitempty"`
	PhotoLink      string            `json:"photo_link,omitempty"`
	Photos         []string          `json:"photos,omitempty"`
	Condition      string            `json:"condition,omitempty"`
	Trending       bool              `json:"trending,omitempty"`
	KM             int               `json:"km,omitempty"`
	Variant        string            `json:"variant,omitempty"`
	City           string            `json:"city,omitempty"`
	Color          string            `json:"color,omitempty"`
	Engine         string            `json:"engine,omitempty"`
	Horsepower     string            `json:"horsepower,omitempty"`
	Transmission   string            `json:"transmission,omitempty"`
	FuelEfficiency string            `json:"fuel_efficiency,omitempty"`
	Dimensions     map[string]string `json:"dimensions,omitempty"`
	SafetyFeatures []string          `json:"safety_features,omitempty"`
	Technology     []string          `json:"technology,omitempty"`
	PriceChanges   map[string]string `json:"price_changes,omitempty"`
}
