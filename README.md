# Artisan Marketplace AI

**AI-Driven Market Linkage and Smart Cataloging Platform for Marginalized Artisans**

Artisan Marketplace AI is a full-stack mobile, backend, and AI prototype built to help rural and marginalized artisans create marketplace-ready product listings with minimal friction. Artisans can photograph a craft, describe it by voice, receive a bilingual (English/Hindi) catalog draft and a transparent fair-price suggestion, and publish directly to a buyer-facing marketplace.

---

## Table of Contents

1. [Problem Statement](#problem-statement)
2. [Project Objectives](#project-objectives)
3. [Main Features](#main-features)
4. [Technology Stack](#technology-stack)
5. [System Architecture](#system-architecture)
6. [Component Responsibilities](#component-responsibilities)
7. [Repository Structure](#repository-structure)
8. [Prerequisites](#prerequisites)
9. [Environment Configuration](#environment-configuration)
10. [Local Setup Instructions](#local-setup-instructions)
11. [Docker Compose Setup](#docker-compose-setup)
12. [API Reference](#api-reference)
13. [Testing](#testing)
14. [Demo Data & Verification Scripts](#demo-data--verification-scripts)
15. [Documentation](#documentation)
16. [Known Limitations](#known-limitations)

---

## Problem Statement

Many skilled rural and traditional artisans struggle to reach wider digital markets due to:
- **Cataloging barriers**: Writing compelling, bilingual product titles, descriptions, and search tags is difficult for artisans with limited digital literacy or English fluency.
- **Photography limitations**: Home-captured photos often have distracting backgrounds and inconsistent lighting compared to studio e-commerce listings.
- **Pricing uncertainty**: Artisans frequently underprice handcrafted goods without a clear breakdown of raw material costs, craft category multipliers, and fair retail ranges.
- **Fragmented market linkage**: Lack of a simple mobile-first platform that connects artisan inventory directly with buyers.

## Project Objectives

- Enable artisans to turn a raw product photo and a short voice description into a structured, bilingual (`en`/`hi`) listing.
- Provide transparent, deterministic fair-price recommendations with min/max ranges.
- Enforce clear role separation (`ARTISAN` and `BUYER`) with stateless JWT authentication and ownership checks.
- Deliver a clean buyer discovery, cart, checkout (simulated payment), and order-tracking experience.
- Maintain strict architectural boundaries: the mobile app talks only to Spring Boot, Spring Boot is the sole client of FastAPI, and PostgreSQL is the single source of truth.

## Main Features

### Artisan Workflow
- **Authentication & Profile**: Register/login as `ARTISAN` with JWT session persistence (`expo-secure-store`) and language preference (`en`/`hi`).
- **AI Image Studio**: Capture or pick a product photo and enhance it via background removal (`rembg`), contrast normalization, and studio centering (`POST /api/ai/enhance-image`).
- **Voice Cataloger**: Record a voice note using `expo-audio` and transcribe/generate bilingual (`en`/`hi`) title, description, category, materials, and keywords (`POST /api/ai/voice-catalog`).
- **Dynamic Pricing Assistant**: Enter raw material cost, category, materials, and keywords to receive a recommended fair price and range (`POST /api/ai/recommend-price`).
- **Review & Publish**: Inspect, edit, and publish listings directly to the marketplace (`POST /api/products`).
- **Inventory & Orders**: Manage own products (`PATCH /api/products/{id}`, unpublish/republish via `PATCH /api/products/{id}/status`), view artisan-scoped order items (`GET /api/orders/artisan`), and track dashboard summary metrics (`GET /api/dashboard/summary`).

### Buyer Workflow
- **Marketplace Discovery**: Browse and search published products across English/Hindi titles and descriptions with category filtering and pagination (`GET /api/marketplace/products`).
- **Categories**: Explore the 5 seeded bilingual craft categories (`textiles`, `pottery`, `woodwork`, `metalcraft`, `jewelry`).
- **Product Details**: View full bilingual details, images, pricing, materials, keywords, and artisan name (`GET /api/marketplace/products/{id}`).
- **Client-Side Cart & Checkout**: Manage cart items locally (persisted via AsyncStorage) and place multi-artisan orders with authoritative server-side pricing (`POST /api/orders`) and simulated payment (`SIMULATED_PAID` / `COD`).
- **Order History**: View placed orders and item-level details (`GET /api/orders/mine`, `GET /api/orders/{id}`).

---

## Technology Stack

| Layer | Technologies |
|---|---|
| **Mobile App** | React Native `0.86.3`, Expo `~57.0.21`, Expo Router `~57.0.20`, TypeScript `~6.0.3`, `expo-audio`, `expo-image-picker`, `expo-secure-store`, AsyncStorage |
| **Backend API** | Java 21, Spring Boot `3.3.4`, Spring Web, Spring Data JPA, Spring Security, Bean Validation, `jjwt` `0.12.6`, Maven Wrapper (`mvnw` / `mvnw.cmd`) |
| **Database** | PostgreSQL (Docker image `postgres:16-alpine`; also verified locally on PostgreSQL 18), Flyway migrations (`V1`–`V4`), H2 (tests only) |
| **AI Service** | Python 3.11, FastAPI, Uvicorn, Pydantic, Pillow, OpenCV (`opencv-python-headless`), `rembg`, ONNX Runtime, PyTorch, `openai-whisper`, `imageio-ffmpeg` |
| **Testing** | JUnit 5, Mockito, Spring Boot Test, Spring Security Test, H2, Pytest, `httpx`, Jest (`jest-expo`), `@testing-library/react-native` |
| **Containerization** | Docker, Docker Compose (`postgres`, `ai-service`, `backend`) |

---

## System Architecture

```text
+---------------------------+
|    React Native / Expo    |
|  (mobile/, Expo Router)   |
+-------------+-------------+
              | REST/JSON + multipart (JWT Bearer)
              v
+-----------------------------------------------------------+
|                Spring Boot Backend (backend/)             |
|   auth | users | categories | products | marketplace      |
|   orders | dashboard | ai-integration | common/security   |
+---------------+---------------------------+---------------+
                | JDBC (Flyway + JPA)       | REST/JSON + multipart
                v                           v
      +-------------------+       +------------------------+
      |    PostgreSQL     |       |   FastAPI AI Service   |
      | (source of truth) |       |      (ai-service/)     |
      +-------------------+       | - /enhance-image       |
                                  | - /transcribe-catalog  |
                                  | - /recommend-price     |
                                  | - /health              |
                                  +------------------------+
```

**Architectural boundaries:**
- The mobile app communicates **only** with the Spring Boot backend (`EXPO_PUBLIC_API_BASE_URL`).
- Spring Boot is the **only** client of the FastAPI AI service (`FASTAPI_BASE_URL` / `APP_AI_SERVICE_URL`).
- PostgreSQL persists all business data. FastAPI is stateless and stores no business records.
- Processed and staged product images are stored on the local filesystem (`/media/**`) and served publicly by Spring Boot without JWT.
- Cart state lives client-side until checkout, when Spring Boot creates the order and calculates authoritative totals.

---

## Component Responsibilities

| Directory | Service / Role | Responsibilities |
|---|---|---|
| `mobile/` | Expo Mobile App | Artisan creation wizard (Image Studio, Voice Cataloger, Dynamic Pricing, Review & Publish), artisan dashboard/orders/inventory, buyer marketplace, cart, checkout, order history |
| `backend/` | Spring Boot API (`:8080`) | Authentication & JWT, role-based access control, bilingual categories, product publishing & lifecycle, buyer marketplace queries, multi-artisan order creation & scoping, dashboard aggregations, FastAPI orchestration, static `/media/**` serving |
| `ai-service/` | FastAPI AI Service (`:8000`) | Background removal & studio image enhancement (`rembg` + OpenCV/Pillow), Whisper audio transcription & structured bilingual catalog generation, deterministic rule-based fair-price recommendations |
| `backend/src/main/resources/db/migration/` | Flyway Migrations | Versioned schema migrations: `V1__create_users_table.sql`, `V2__create_categories_table.sql`, `V3__create_products_tables.sql`, `V4__create_orders_tables.sql` |
| `scripts/` | Utility & Automation Scripts | Start/stop/logs/health/validation PowerShell scripts (`dev-start.ps1`, `dev-stop.ps1`, `dev-logs.ps1`, `check-health.ps1`, `validate-all.ps1`), end-to-end verification (`batch7_e2e_verification.ps1`), and demo data seeding (`seed_demo_data.ps1`, `seed_demo_data.py`) |
| `arch/` | Architecture Docs | Backend/AI & frontend design proposals, requirements, completion boards, and finalization report |

---

## Repository Structure

```text
artisan-marketplace-ai/
├── ai-service/                 # Python FastAPI AI microservice
│   ├── app/
│   │   ├── image_enhancement/  # rembg / OpenCV / Pillow studio enhancer
│   │   ├── pricing/            # Rule-based fair price recommender
│   │   ├── voice_catalog/      # Whisper transcriber & bilingual catalog generator
│   │   ├── config.py
│   │   ├── main.py
│   │   └── schemas.py
│   ├── tests/                  # Pytest suite (health, image, pricing, voice)
│   ├── Dockerfile
│   └── requirements.txt
├── arch/                       # Architecture specs, requirements & completion boards
│   ├── backend/
│   └── frontend/
├── backend/                    # Java 21 / Spring Boot 3.3.4 REST API
│   ├── src/main/java/com/artisanmarket/
│   │   ├── ai/                 # FastApiClient, AiController, AI services & DTOs
│   │   ├── auth/               # Registration, login, current user
│   │   ├── categories/         # Bilingual craft categories
│   │   ├── common/             # Security, JWT, exceptions, ApiResponse, WebMvcConfig
│   │   ├── dashboard/          # Artisan dashboard summary aggregation
│   │   ├── marketplace/        # Public/buyer read-only product & category queries
│   │   ├── orders/             # Checkout, buyer & artisan-scoped orders
│   │   ├── products/           # Artisan product publishing, edit, status toggle
│   │   ├── storage/            # LocalMediaStorageService
│   │   └── users/              # User entity, roles, profile read/update
│   ├── src/main/resources/
│   │   ├── db/migration/       # Flyway SQL migrations (V1-V4)
│   │   └── application.yml
│   ├── src/test/               # JUnit 5, Mockito & Spring Boot integration tests
│   ├── Dockerfile
│   ├── mvnw / mvnw.cmd
│   └── pom.xml
├── mobile/                     # React Native / Expo Router TypeScript app
│   ├── app/                    # File-based routes: (auth), (artisan), (buyer)
│   ├── assets/                 # App icons & adaptive icons
│   ├── components/             # Reusable UI, feedback, layout & product components
│   ├── constants/              # API base URL config & theme tokens
│   ├── features/               # Feature modules & Jest test suites
│   ├── services/               # Axios/HTTP client, endpoints, errors & storage
│   ├── state/                  # AuthContext & CartContext
│   ├── types/                  # Shared TypeScript domain contracts
│   ├── .env.example
│   ├── app.json
│   ├── jest.setup.ts
│   ├── package.json
│   └── tsconfig.json
├── scripts/                    # Demo data seeding & E2E verification scripts
├── .env.example                # Root environment variable template
├── .gitignore
├── docker-compose.yml          # Multi-container orchestration (postgres, ai-service, backend)
└── README.md
```

---

## Prerequisites

- **Git**
- **Java 21 LTS** (for Spring Boot backend)
- **Maven 3.9+** (or use the bundled `backend/mvnw` / `backend/mvnw.cmd`)
- **PostgreSQL 14+** (or run via Docker Compose)
- **Python 3.11** (with `ffmpeg` recommended for audio processing)
- **Node.js & npm** (for Expo mobile app)
- **Docker & Docker Compose** (optional, for containerized backend/AI/DB stack)
- **Expo Go** or Android Emulator (for running the mobile app)

---

## Environment Configuration

Copy the root template and fill in your local values (never commit `.env`):

```bash
cp .env.example .env
```

Key root variables (`.env.example`):

| Variable | Description | Default / Example |
|---|---|---|
| `POSTGRES_DB` | PostgreSQL database name | `artisanmarket` |
| `POSTGRES_USER` | PostgreSQL username | `postgres` |
| `POSTGRES_PASSWORD` | PostgreSQL password | `CHANGE_ME_STRONG_DB_PASSWORD` |
| `POSTGRES_PORT` | Host port for PostgreSQL | `5432` |
| `BACKEND_PORT` | Host port for Spring Boot API | `8080` |
| `JWT_SECRET` | HMAC signing secret (minimum 256 bits) | Generate with `openssl rand -hex 64` |
| `JWT_EXPIRATION_MS` | JWT validity duration (ms) | `86400000` (24 hours) |
| `AI_SERVICE_PORT` | Host port for FastAPI AI service | `8000` |
| `EXPO_PUBLIC_API_BASE_URL` | Backend base URL used by Expo mobile app | `http://localhost:8080` |

When running Spring Boot directly outside Docker Compose, it also reads:
- `SERVER_PORT` (default `8080`)
- `DB_URL` (default `jdbc:postgresql://localhost:5432/artisanmarket`)
- `DB_USERNAME` (default `postgres`)
- `DB_PASSWORD` (default `postgres` — override with your local PostgreSQL password)
- `FASTAPI_BASE_URL` (default `http://localhost:8000`)
- `MEDIA_STORAGE_PATH` (default `./media`)
- `MEDIA_BASE_URL` (default `/media`)

For FastAPI (`ai-service/app/config.py`):
- `HOST` (default `0.0.0.0`)
- `PORT` (default `8000`)
- `WHISPER_MODEL` (default `base`)
- `MAX_IMAGE_SIZE_MB` (default `15`)
- `MAX_AUDIO_SIZE_MB` (default `25`)

For Mobile (`mobile/.env`):
```bash
cp mobile/.env.example mobile/.env
```
- Android Emulator: `EXPO_PUBLIC_API_BASE_URL=http://10.0.2.2:8080`
- Physical Android device (same LAN): `EXPO_PUBLIC_API_BASE_URL=http://<YOUR_LAN_IP>:8080`

---

## Local Setup Instructions

### 1. Database Setup & Flyway Migrations

Create a PostgreSQL database named `artisanmarket`:

```sql
CREATE DATABASE artisanmarket;
```

Flyway runs automatically when Spring Boot starts (`spring.flyway.enabled: true`) and applies:
1. `V1__create_users_table.sql` — `users` table (`ARTISAN` / `BUYER` roles, UUID PK, unique email)
2. `V2__create_categories_table.sql` — `categories` table + 5 seeded bilingual categories
3. `V3__create_products_tables.sql` — `products`, `product_images`, `product_catalog_i18n`, `pricing_info`
4. `V4__create_orders_tables.sql` — `orders`, `order_items`

Hibernate runs with `ddl-auto: validate` to verify the schema against entity mappings on startup.

### 2. Start the AI Service (FastAPI)

```bash
cd ai-service
python -m venv .venv

# Windows (PowerShell)
.\.venv\Scripts\Activate.ps1
# macOS / Linux
source .venv/bin/activate

pip install -r requirements.txt
uvicorn app.main:app --host 0.0.0.0 --port 8000
```

Verify liveness at `http://localhost:8000/health` (returns `{"status": "ok"}`).

### 3. Start the Backend API (Spring Boot)

```bash
cd backend

# Set local credentials as needed (PowerShell example)
$env:DB_URL="jdbc:postgresql://localhost:5432/artisanmarket"
$env:DB_USERNAME="postgres"
$env:DB_PASSWORD="<YOUR_LOCAL_DB_PASSWORD>"
$env:JWT_SECRET="<YOUR_SECURE_256_BIT_SECRET>"
$env:FASTAPI_BASE_URL="http://localhost:8000"

# Run with Maven wrapper
.\mvnw.cmd spring-boot:run   # Windows
./mvnw spring-boot:run       # macOS / Linux
```

### 4. Start the Mobile Application (Expo)

```bash
cd mobile
npm install
cp .env.example .env         # Update EXPO_PUBLIC_API_BASE_URL for your device/emulator
npm start
```

Available scripts in `mobile/package.json`:
- `npm start` — Start Expo dev server
- `npm run android` — Run Android native build (`expo run:android`)
- `npm run ios` — Run iOS native build (`expo run:ios`)
- `npm run web` — Start web dev server (`expo start --web`)
- `npm run typecheck` — Run `tsc --noEmit`
- `npm test` — Run `jest --runInBand`

---

## Docker Compose Setup

`docker-compose.yml` defines three services: `postgres` (`postgres:16-alpine`), `ai-service` (built from `./ai-service/Dockerfile`), and `backend` (built from `./backend/Dockerfile`), plus persistent named volumes `artisan_postgres_data` and `artisan_media_data`.

```bash
# 1. Create and configure .env with strong values for POSTGRES_PASSWORD and JWT_SECRET
cp .env.example .env

# 2. Build and start the stack
docker compose up --build -d

# 3. Check container status
docker compose ps

# 4. Stop services
docker compose down
```

*Note: Docker Compose builds and runs the database, AI service, and backend. Run the Expo mobile client locally on your machine pointing to `http://<HOST_IP>:8080`.*

---

## API Reference

### Spring Boot Backend (`http://localhost:8080`)

Controllers expose routes under both `/api/...` and non-prefixed aliases (e.g., `/api/auth` and `/auth`). Standard responses use `ApiResponse<T>` (`{ "data": ... }`) and errors use `ApiError`.

#### Health & Readiness (Public)
| Method | Endpoint | Auth | Description |
|---|---|---|---|
| `GET` | `/api/health` (alias `/health`) | Public | Service liveness check (used by Docker healthchecks) |
| `GET` | `/api/health/db` (alias `/health/db`) | Public | Database connectivity check (`200` when valid, `503` when down) |

#### Auth & Users
| Method | Endpoint | Description |
|---|---|---|
| `POST` | `/api/auth/register` | Register a new `ARTISAN` or `BUYER` account |
| `POST` | `/api/auth/login` | Authenticate and receive a JWT bearer token |
| `GET` | `/api/auth/me` | Get current authenticated user |
| `GET` | `/api/users/me` | Get current user profile |
| `PATCH` | `/api/users/me` | Update current user profile (name, preferred language) |

#### Categories & Marketplace
| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/api/categories` | List craft categories with bilingual metadata |
| `GET` | `/api/marketplace/categories` | List categories for buyer marketplace |
| `GET` | `/api/marketplace/products` | Browse/search/filter published products (paginated) |
| `GET` | `/api/marketplace/products/{id}` | Retrieve published product details |

#### Artisan Products & Dashboard (`ARTISAN` role)
| Method | Endpoint | Description |
|---|---|---|
| `POST` | `/api/products` | Publish a new product listing |
| `GET` | `/api/products/mine` | List products owned by the authenticated artisan |
| `GET` | `/api/products/{id}` | Get artisan-owned product detail |
| `PATCH` | `/api/products/{id}` | Edit artisan-owned product |
| `PATCH` | `/api/products/{id}/status` | Toggle product status (`PUBLISHED` / `UNPUBLISHED`) |
| `GET` | `/api/dashboard/summary` | Retrieve artisan dashboard metrics |

#### AI Orchestration (`ARTISAN` role, proxied to FastAPI)
| Method | Endpoint | Content-Type | Description |
|---|---|---|---|
| `POST` | `/api/ai/enhance-image` | `multipart/form-data` | Enhance product photo and return staged `/media/**` URL |
| `POST` | `/api/ai/voice-catalog` | `multipart/form-data` | Transcribe voice note and return bilingual catalog draft |
| `POST` | `/api/ai/recommend-price` | `application/json` | Calculate fair-price recommendation and min/max range |

#### Orders
| Method | Endpoint | Role | Description |
|---|---|---|---|
| `POST` | `/api/orders` | `BUYER` | Place order from submitted cart items (simulated payment) |
| `GET` | `/api/orders/mine` | `BUYER` | List buyer's placed orders |
| `GET` | `/api/orders/{id}` | `BUYER` | View own order details |
| `GET` | `/api/orders/artisan` | `ARTISAN` | List orders scoped strictly to artisan's items |
| `GET` | `/api/orders/artisan/{id}` | `ARTISAN` | View artisan-scoped order details |

#### Media
| Method | Endpoint | Auth | Description |
|---|---|---|---|
| `GET` | `/media/**` | Public | Serve staged and published product images |

### FastAPI AI Service (`http://localhost:8000`, internal only)

| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/health` | Service liveness check |
| `POST` | `/enhance-image` | Background removal, contrast normalization, studio centering |
| `POST` | `/transcribe-catalog` | Whisper transcription + structured bilingual catalog generation |
| `POST` | `/recommend-price` | Deterministic rule-based price recommendation |

---

## Testing

### Backend (JUnit 5 + Mockito + Spring Boot Test + H2)
```bash
cd backend
.\mvnw.cmd test    # Windows
./mvnw test        # macOS / Linux
```

### AI Service (Pytest)
```bash
cd ai-service
.\.venv\Scripts\pytest   # Windows
pytest                   # macOS / Linux (with venv active)
```

### Mobile App (TypeScript + Jest)
```bash
cd mobile
npm run typecheck
npm test
```

> Historical Batch 7 verification recorded in [`arch/backend/backend-completion-board.md`](arch/backend/backend-completion-board.md) and [`arch/frontend/frontend-finalization-report.md`](arch/frontend/frontend-finalization-report.md) reported 100 backend tests, 15 FastAPI tests, and 115 frontend tests passing. Re-run the commands above in your environment to verify current results.

---

## Automation Scripts (`scripts/`)

All scripts are Windows PowerShell compatible and avoid destructive operations (never delete Docker volumes or database data):

| Script | Purpose |
|---|---|
| `.\scripts\dev-start.ps1` | Validates `docker-compose.yml` and starts `postgres`, `ai-service`, and `backend` via Docker Compose |
| `.\scripts\dev-stop.ps1` | Safely runs `docker compose down` without removing persistent volumes |
| `.\scripts\dev-logs.ps1 [-Service backend\|ai-service\|postgres] [-Follow]` | Displays or streams container logs |
| `.\scripts\check-health.ps1` | Checks PostgreSQL (`:5432`), AI service (`/health`), Backend (`/api/health`, `/api/health/db`), and optional `psql` check when `PGPASSWORD` is set |
| `.\scripts\validate-all.ps1` | Runs Docker Compose config check, Backend Maven tests, Mobile `typecheck` + Jest, and AI Service Pytest (with permitted CPython fallback) |
| `.\scripts\seed_demo_data.ps1` / `seed_demo_data.py` | Seeds demo artisan and buyer accounts along with sample artisan products against a running backend (`http://localhost:8080` by default) |
| `.\scripts\batch7_e2e_verification.ps1` | End-to-end verification script covering artisan, buyer, multi-artisan order isolation, error recovery, and RBAC regression checks against live PostgreSQL, Spring Boot, and FastAPI instances |

## Troubleshooting

- **PostgreSQL password authentication failure / missing database:** Ensure the PostgreSQL service is running, verify the `artisanmarket` database exists (`CREATE DATABASE artisanmarket;`), and export `DB_PASSWORD` (and `DB_URL`/`DB_USERNAME` if non-default) before running Spring Boot locally. Do not hardcode personal passwords into `application.yml`.
- **Mobile app cannot reach backend on a physical Android phone:** `http://10.0.2.2:8080` only works inside the Android Emulator. For a physical phone on the same Wi-Fi network, set `EXPO_PUBLIC_API_BASE_URL=http://<YOUR_LAN_IP>:8080` in `mobile/.env` (ignored by Git) and restart Expo. Allow port `8080` through your firewall if needed.
- **Windows Application Control blocks `ai-service/.venv/Scripts/python.exe`:** Run tests via `.\scripts\validate-all.ps1`, which automatically falls back to a permitted CPython 3.11 interpreter (e.g., `uv`-managed `cpython-3.11`) with `PYTHONPATH` set to `ai-service;ai-service\.venv\Lib\site-packages`.
- **Docker Compose fails to connect to Docker Engine:** Start Docker Desktop first, then re-run `.\scripts\dev-start.ps1`.

---

## Documentation

- [`arch/backend/backend-ai-architecture.md`](arch/backend/backend-ai-architecture.md) — Backend & AI architecture design
- [`arch/backend/backend-completion-board.md`](arch/backend/backend-completion-board.md) — Backend/AI implementation tracker (Batches 1–7)
- [`arch/frontend/frontend-architecture.md`](arch/frontend/frontend-architecture.md) — Mobile frontend architecture
- [`arch/frontend/frontend-requirements.md`](arch/frontend/frontend-requirements.md) — Frontend functional requirements
- [`arch/frontend/frontend-completion-board.md`](arch/frontend/frontend-completion-board.md) — Frontend implementation tracker
- [`arch/frontend/frontend-finalization-report.md`](arch/frontend/frontend-finalization-report.md) — Frontend finalization report
- [`backend/README.md`](backend/README.md) — Historical Batch 1 backend notes
- [`mobile/README.md`](mobile/README.md) — Mobile quick-start notes

---

## Known Limitations & Current Status

**Current status:** Backend (`103` Maven tests), Mobile (`typecheck` + `115` Jest tests), AI service (`15` Pytest tests via CPython 3.11), and Docker Compose config validation all pass. Live PostgreSQL/Flyway, live uvicorn startup (beyond unit/TestClient tests), and full Docker Compose container runtime require local database credentials (`DB_PASSWORD`), model warm-up time, and a running Docker Desktop engine respectively.

- **Prototype scope**: Payments are simulated (`SIMULATED_PAID` / `COD`) with no real payment gateway integration.
- **Synchronous AI processing**: Image enhancement and Whisper voice transcription run synchronously over HTTP; large files or cold model loads can take tens of seconds.
- **Voice catalog generation**: Transcription uses Whisper (`base` model by default), and structured bilingual catalog generation uses deterministic template/rule logic inside `ai-service/app/voice_catalog/catalog_generator.py`.
- **Pricing model**: Dynamic pricing uses deterministic craft/material/category rules rather than a trained ML market model.
- **Media storage**: Product images are stored on the local filesystem (`/media`) rather than cloud object storage (S3/GCS).
- **Cleartext HTTP in dev**: `mobile/app.json` enables `usesCleartextTraffic: true` on Android for local development against `http://` backends; configure HTTPS before any production deployment.
- **Docker backend healthcheck:** Configured to probe `GET /api/health` (fixed from the previous `/media/healthcheck-probe` placeholder).
- **AI category mapping:** `ai-service` supports a 6th category (`painting`) in its rule-based catalog generator/pricing tables, while Flyway currently seeds 5 database categories (`textiles`, `pottery`, `woodwork`, `metalcraft`, `jewelry`). Publishing a product with category `painting` is currently rejected with HTTP 400 until a future migration adds it.
- **No screenshots checked in:** UI screenshots/demo videos are not currently stored in the repository.
