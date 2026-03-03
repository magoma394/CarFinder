package models

import "time"

// User represents a unified user model for all roles.
type User struct {
	ID            string         `json:"id" bson:"_id,omitempty"`
	Email         string         `json:"email" bson:"email"`
	Password      string         `json:"password,omitempty" bson:"password"`
	Role          string         `json:"role" bson:"role"` // buyer, seller, dealer, admin
	FirstName     string         `json:"first_name" bson:"first_name"`
	LastName      string         `json:"last_name" bson:"last_name"`
	Phone         string         `json:"phone,omitempty" bson:"phone,omitempty"`
	Verified      bool           `json:"verified" bson:"verified"`
	CreatedAt     time.Time      `json:"created_at" bson:"created_at"`
	UpdatedAt     time.Time      `json:"updated_at" bson:"updated_at"`
	BuyerDetails  *BuyerDetails  `json:"buyer_details,omitempty" bson:"buyer_details,omitempty"`
	SellerDetails *SellerDetails `json:"seller_details,omitempty" bson:"seller_details,omitempty"`
	DealerDetails *DealerDetails `json:"dealer_details,omitempty" bson:"dealer_details,omitempty"`
}

// BuyerDetails contains additional details for Buyer users.
type BuyerDetails struct {
	Address string `json:"address,omitempty" bson:"address,omitempty"`
}

// SellerDetails contains additional details for Seller users.
type SellerDetails struct {
	CarCount int `json:"car_count" bson:"car_count"` // Tracks number of cars listed
}

// DealerDetails contains additional details for Dealer users.
type DealerDetails struct {
	CompanyName     string `json:"company_name" bson:"company_name"`
	LogoURL         string `json:"logo_url" bson:"logo_url"`
	Address         string `json:"address" bson:"address"`
	BusinessLicense string `json:"business_license" bson:"business_license"`
}

// PasswordResetToken represents a password reset token.
type PasswordResetToken struct {
	UserID    string    `bson:"user_id"`
	Token     string    `bson:"token"`
	ExpiresAt time.Time `bson:"expires_at"`
}
