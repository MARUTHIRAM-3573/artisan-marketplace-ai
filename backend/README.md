# Artisan Marketplace — Spring Boot Backend (Batch 1)

This is the Spring Boot backend service for the **Artisan Marketplace** educational prototype.

## Prerequisites

- **Java Development Kit (JDK)**: Java 21 LTS (`java -version`)
- **PostgreSQL**: Version 14+ (tested on PostgreSQL 18)
- **Maven**: 3.9+ (or use the included Maven wrapper `mvnw` / `mvnw.cmd`)

---

## Environment Variables & Configuration

The application reads configuration from environment variables with sensible defaults:

| Variable | Description | Default |
|---|---|---|
| `SERVER_PORT` | HTTP port for the Spring Boot server | `8080` |
| `DB_URL` | PostgreSQL JDBC connection URL | `jdbc:postgresql://localhost:5432/artisanmarket` |
| `DB_USERNAME` | PostgreSQL database user | `postgres` |
| `DB_PASSWORD` | PostgreSQL database password | `postgres` |
| `JWT_SECRET` | HMAC-SHA256 secret key (minimum 256 bits) | `artisan-marketplace-super-secret-jwt-key-...` |
| `JWT_EXPIRATION_MS` | Token validity duration in milliseconds | `86400000` (24 hours) |

---

## Database Setup & Flyway Migrations

Database migrations are managed automatically by **Flyway** on application startup.

### Setting Up Local PostgreSQL
1. Ensure PostgreSQL is running on your system.
2. Create the target database:
   ```sql
   CREATE DATABASE artisanmarket;
   ```
3. Start the application. Flyway will automatically apply migrations located in `src/main/resources/db/migration`:
   - `V1__create_users_table.sql`: Creates `users` table with UUID primary key, unique email index, and role check constraint (`ARTISAN`, `BUYER`).
   - `V2__create_categories_table.sql`: Creates `categories` table and seeds the 5 initial categories (`textiles`, `pottery`, `woodwork`, `metalcraft`, `jewelry`).

---

## How to Build and Run

### Run Tests
```bash
# Windows
.\mvnw.cmd test

# Linux / macOS
./mvnw test
```

### Run Locally (Development)
```bash
# Set your local database credentials if different from defaults:
export DB_URL="jdbc:postgresql://localhost:5432/artisanmarket"
export DB_USERNAME="postgres"
export DB_PASSWORD="your_password"

# Launch Spring Boot
./mvnw spring-boot:run
```

### Package & Run Executable JAR
```bash
./mvnw package -DskipTests
java -jar target/artisan-marketplace-backend-1.0.0-SNAPSHOT.jar
```

---

## Implemented API Endpoints (Batch 1 Only)

All endpoints return a standardized `ApiResponse<T>` (`{ "data": T }`) on success and `ApiError` (`{ "message": "...", "code": "...", "status": 4xx/5xx }`) on failure.

### Authentication & Users
- **`POST /api/auth/register`** (or `/auth/register`)
  - **Auth**: Public
  - **Body**: `{ "name": "Sunita Devi", "email": "sunita@artisan.in", "password": "password123", "role": "ARTISAN" }`
  - **Response** (201): `{ "data": { "user": { "id": "...", "name": "...", "email": "...", "role": "artisan", "preferredLanguage": "en", "createdAt": "..." }, "token": "...", "accessToken": "..." } }`

- **`POST /api/auth/login`** (or `/auth/login`)
  - **Auth**: Public
  - **Body**: `{ "email": "sunita@artisan.in", "password": "password123" }`
  - **Response** (200): `{ "data": { "user": { ... }, "token": "...", "accessToken": "..." } }`

- **`GET /api/auth/me`** or **`GET /api/users/me`**
  - **Auth**: Authenticated (`Authorization: Bearer <jwt>`)
  - **Response** (200): `{ "data": { "id": "...", "name": "...", "email": "...", "role": "artisan", "preferredLanguage": "en", "createdAt": "..." } }`

- **`PATCH /api/users/me`**
  - **Auth**: Authenticated (`Authorization: Bearer <jwt>`)
  - **Body**: `{ "name": "Sunita Master", "preferredLanguage": "hi" }`
  - **Response** (200): `{ "data": { ... } }`

### Categories
- **`GET /api/categories`** (or `/categories`)
  - **Auth**: Authenticated (`Authorization: Bearer <jwt>`)
  - **Response** (200):
    ```json
    {
      "data": [
        {
          "id": "textiles",
          "slug": "textiles",
          "name": { "en": "Textiles", "hi": "वस्त्र व हथकरघा" },
          "description": { "en": "Handloom sarees...", "hi": "हथकरघा साड़ियां..." },
          "icon": "🧵"
        },
        ...
      ]
    }
    ```

---

## Scope Boundary Notice
The following domains belong to later batches and are **not** implemented in Batch 1:
- Products, product drafts, and artisan publishing (Batch 2)
- Buyer marketplace and catalog browsing (Batch 3)
- Orders, checkout, and simulated payment (Batch 4)
- AI integration: image enhancement, voice transcription, pricing assistant (Batch 5)
- Frontend cutover from mock to real REST endpoints (Batch 6)
