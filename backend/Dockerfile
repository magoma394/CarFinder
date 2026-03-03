# Start from the Go base image
FROM golang:1.22-alpine AS build

# Set the working directory
WORKDIR /app

# Copy go.mod and go.sum files
COPY go.mod go.sum ./

# Download dependencies
RUN go mod download

# Copy the rest of the code
COPY . .

# Build the application
RUN CGO_ENABLED=0 GOOS=linux go build -o server ./cmd/server

# Start a new stage from a smaller base image
FROM alpine:latest

# Add necessary packages
RUN apk --no-cache add ca-certificates

# Set the working directory
WORKDIR /root/

# Copy the binary from the build stage
COPY --from=build /app/server .

# Expose the port the application runs on
EXPOSE 8080

# Command to run the application
CMD ["./server"]