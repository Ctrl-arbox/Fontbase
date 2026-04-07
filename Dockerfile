# Build stage
FROM golang:1.24-alpine AS builder

WORKDIR /app

# Install dependencies (none currently except stdlib, but good for future)
COPY go.mod go.sum ./
RUN go mod download

# Copy source code
COPY . .

# Build the application
# We use CGO_ENABLED=0 for a fully static binary (no libc needed)
RUN CGO_ENABLED=0 go build -o fontbase ./cmd/serve

# Runtime stage
FROM alpine:latest

WORKDIR /app

# Copy the compiled binary
COPY --from=builder /app/fontbase .

# Create the fonts directory (volume mount target)
RUN mkdir /data

# Default environment configuration
ENV PORT=8080
ENV DIR=/data

EXPOSE 8080

# Volume for font storage and metadata persistence
VOLUME ["/data"]

# Run the application
ENTRYPOINT ["./fontbase"]
