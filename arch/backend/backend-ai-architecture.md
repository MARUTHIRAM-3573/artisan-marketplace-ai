# Backend + AI Architecture Proposal
## AI-Driven Market Linkage and Smart Cataloging Mobile Application for Marginalized Artisans

**Scope of this document:** Backend (Spring Boot + PostgreSQL) and AI service (FastAPI) architecture only. The React Native/Expo frontend is treated as **fixed, finalized, and out of scope for redesign** — this document defines what the backend must expose so the existing frontend's mock services can be swapped for real ones without any frontend architecture change.

No code, no Spring Boot classes, no FastAPI files, no migrations are produced here. This is a design document for review.

---

## 1. Executive Summary

The system is a three-tier prototype: **React Native (mobile) → Spring Boot (backend of record) → PostgreSQL (persistence)**, with a fourth tier — **FastAPI (AI service)** — reachable only from Spring Boot, never from the mobile app. Spring Boot is the single gateway: it owns authentication, business data, orchestration of AI calls, and the API contracts the frontend already expects from its mock services.

The backend is organized **domain-first** (auth, users, products, categories, marketplace, orders, dashboard, ai-integration), matching the frontend's existing service boundaries one-to-one, so each frontend mock service maps to exactly one backend domain module. AI processing (image enhancement, voice cataloging, pricing) is implemented as **synchronous, short-lived HTTP calls** from Spring Boot to FastAPI — no message queue, no async job infrastructure — because the models involved (rembg/OpenCV, Whisper on short clips, a small LLM, rule-based pricing) complete within a few seconds to at most tens of seconds, which is tolerable for a demo with a loading state, and matches the frontend's existing "await one call, get one typed result" pattern.

The database schema is a conventional relational model: `users` (with role), `products` (with lifecycle status), `product_images`, `categories`, `product_catalog_i18n` (English/Hindi content), `pricing_info`, `orders`, and `order_items`. Materials and keywords are stored as PostgreSQL `text[]` columns on `products`. Delivery address is embedded directly in `orders`. Cart remains **client-only**, as the frontend already intends; the backend's involvement begins at checkout, when a cart is submitted as a complete order.

Work is sequenced into 7 batches that each leave the system in a runnable, testable state: foundation/auth → products/publishing → buyer marketplace → cart/checkout/orders → AI service integration → mock-to-real API cutover → end-to-end testing and packaging. Each batch is independently verifiable and does not require future-batch functionality to exist.

---

## 2. System Architecture

```text
┌───────────────────────┐
│   React Native App     │   (existing, unchanged)
│  Expo Router, TS       │
│  service layer (axios) │
└───────────┬────────────┘
            │ REST/JSON + multipart, JWT bearer
            ▼
┌─────────────────────────────────────────────────────────┐
│                     Spring Boot Backend                  │
│                                                            │
│  ┌────────┐ ┌─────────┐ ┌──────────┐ ┌────────┐ ┌──────┐ │
│  │  auth  │ │products │ │marketplace│ │ orders │ │dash- │ │
│  │        │ │& categ. │ │ (buyer)   │ │        │ │board │ │
│  └────────┘ └─────────┘ └──────────┘ └────────┘ └──────┘ │
│         all of the above sit on:                          │
│  ┌──────────────────────────────────────────────────┐    │
│  │ common: security, exceptions, validation, DTOs,   │    │
│  │ API envelope, logging, config                     │    │
│  └──────────────────────────────────────────────────┘    │
│  ┌──────────────────────────────────────────────────┐    │
│  │ ai-integration module (client to FastAPI)          │    │
│  └───────────────────────┬────────────────────────────┘    │
└──────────────────────────┼────────────────────────────────┘
            │ JDBC                    │ REST/JSON + multipart
            ▼                         ▼
   ┌────────────────┐        ┌──────────────────────┐
   │  PostgreSQL      │       │   FastAPI AI Service   │
   │  (source of      │       │  - image enhancement    │
   │   truth)         │       │  - voice → catalog       │
   └────────────────┘        │  - pricing recommender   │
                              └──────────────────────┘
```

**Non-negotiable boundaries (per architectural rules):**
- The mobile app only ever calls Spring Boot.
- Spring Boot is the only client of FastAPI.
- PostgreSQL is the single source of truth for persistent data; FastAPI is stateless and holds no business data.
- No message broker, no Kubernetes, no microservice split beyond these two runtime services (Spring Boot, FastAPI).

---

## 3. Component Architecture

| Component | Responsibility | Talks to |
|---|---|---|
| **Auth module** | Registration, login, JWT issuance, password hashing | users table |
| **Users module** | Profile read/update, role storage | users table |
| **Products & Categories module** | Product CRUD (artisan-owned), lifecycle transitions, category list | products, product_images, categories, catalog_i18n, materials, keywords, pricing_info |
| **Marketplace module (buyer-facing)** | Read-only queries over **published** products: list, search, filter, detail | products (published only), categories, catalog_i18n |
| **Orders module** | Order creation from a submitted cart, order retrieval (buyer + artisan views) | orders, order_items, products |
| **Dashboard module** | Aggregated summaries for artisan home screen (counts, recent activity) | products, orders (read-only aggregation, no new tables) |
| **AI-integration module** | Adapts Spring Boot's internal contracts to FastAPI's HTTP contracts; hides FastAPI's existence from all other modules | FastAPI, temporary media storage |
| **Common/shared infrastructure** | Security config, global exception handling, validation, standard API envelope, logging, environment config | used by all modules |

Each domain module is internally layered as **Controller → Service → Repository**, but this layering is *within* the module, not a project-wide horizontal split — see Section 4 for why.

---

## 4. Spring Boot Package Structure

**Decision: domain/feature-first packages, each with its own thin Controller/Service/Repository/DTO layer; a shared `common` package for cross-cutting concerns.**

This mirrors the frontend's `features/*` structure exactly, which is the point: `features/auth` on the frontend maps to `auth` on the backend, `features/marketplace` maps to `marketplace`, etc. Rejecting a horizontal "all controllers together / all services together" layout for the same reason the frontend rejected a pure layered structure — with 7-8 domains, a horizontal split would scatter each feature's logic across parallel folders that must be navigated together, whereas a vertical/domain split keeps "everything about orders" in one place. Rejecting a full Clean Architecture (use-cases, ports/adapters, domain entities separate from persistence entities) for the same reason as the frontend proposal: it multiplies files for CRUD-shaped operations that don't need that indirection in a prototype.

```text
com.artisanmarket
├── ArtisanMarketApplication.java
│
├── common/
│   ├── security/            # JWT filter, SecurityConfig, PasswordEncoder bean
│   ├── exception/            # GlobalExceptionHandler, ApiException hierarchy
│   ├── response/             # ApiResponse<T> envelope, ApiError shape
│   ├── validation/            # shared validators/annotations (e.g., file size/type)
│   ├── config/                 # CORS, Jackson, multipart, FastAPI client config
│   └── util/                   # small shared helpers (pagination, mapping helpers)
│
├── auth/
│   ├── controller/  AuthController
│   ├── service/     AuthService
│   ├── dto/          LoginRequest, RegisterRequest, AuthResponse
│   └── (no separate repository — uses users.repository)
│
├── users/
│   ├── model/        User, Role (enum)
│   ├── repository/    UserRepository
│   ├── service/       UserService
│   ├── controller/    UserController (profile get/update)
│   └── dto/            UserResponse, UpdateProfileRequest
│
├── categories/
│   ├── model/        Category
│   ├── repository/    CategoryRepository
│   ├── service/       CategoryService
│   ├── controller/    CategoryController
│   └── dto/            CategoryResponse
│
├── products/
│   ├── model/        Product, ProductImage, ProductCatalogI18n, Material, Keyword, PricingInfo, ProductStatus (enum)
│   ├── repository/    ProductRepository, ProductImageRepository, ...
│   ├── service/       ProductService (owns lifecycle transitions + ownership checks)
│   ├── controller/    ArtisanProductController  (create/update/publish/unpublish — artisan-only, ownership-checked)
│   └── dto/            ProductDraftRequest, ProductResponse, PublishRequest, ...
│
├── marketplace/
│   ├── service/       MarketplaceQueryService (read-only, published-only queries)
│   ├── controller/    MarketplaceController   (buyer-facing: list/search/filter/detail)
│   └── dto/            ProductSummaryResponse, ProductDetailResponse
│
├── orders/
│   ├── model/        Order, OrderItem, OrderStatus (enum), Address
│   ├── repository/    OrderRepository, OrderItemRepository, AddressRepository
│   ├── service/       OrderService (creation, ownership-scoped retrieval)
│   ├── controller/    OrderController (buyer: create/list/detail; artisan: list/detail scoped to own products)
│   └── dto/            CreateOrderRequest, OrderResponse, OrderItemResponse
│
├── dashboard/
│   ├── service/       ArtisanDashboardService (aggregation only, no new persistence)
│   ├── controller/    DashboardController
│   └── dto/            DashboardSummaryResponse
│
└── ai/
    ├── client/          FastApiClient (WebClient/RestTemplate wrapper)
    ├── service/          ImageEnhancementService, VoiceCatalogService, PricingService
    ├── controller/       AiController (thin — receives multipart/JSON from frontend, delegates to service)
    └── dto/               ImageEnhancementResult, VoiceCatalogResult, PricingRecommendationResult
                            (these DTOs are the CONTRACT the frontend consumes — internal FastAPI
                             request/response shapes are mapped to/from these inside ai/client)
```

**Cross-cutting infrastructure, defined once in `common/`:**
- **Exception handling:** a `GlobalExceptionHandler` (`@RestControllerAdvice`) maps all thrown exceptions (validation, not-found, forbidden, AI-service failure, generic) to a single `ApiError` shape. No controller writes its own try/catch for HTTP-level error formatting.
- **Validation:** Bean Validation (`@Valid` + annotations) on all request DTOs; a couple of custom validators for file upload constraints (max size, allowed MIME types for images/audio).
- **Security:** Spring Security with a stateless JWT filter; method-level `@PreAuthorize` (or manual checks in services) for role and ownership checks.
- **Configuration:** all environment-dependent values (DB URL, JWT secret, FastAPI base URL, media storage path) come from `application.yml` + environment variables — never hardcoded (Section 14).
- **API response/error conventions:** every endpoint returns `ApiResponse<T>` on success (`{ data: T }`) and `ApiError` on failure (`{ message, code, status }`) — deliberately matching the shape the frontend's `types/api.ts` already expects (`ApiResponse<T>`, `ApiError`) from the frontend architecture document.
- **Logging:** structured logs (request id, user id where available, endpoint, outcome) at INFO for business events (product published, order created) and WARN/ERROR for failures; AI-service call latency logged for demo/debugging visibility.
- **Testing structure:** mirrors the package structure — `src/test/java/com/artisanmarket/<domain>/...` with unit tests per service and `@SpringBootTest`/`@WebMvcTest` per controller (see Section 15).

---

## 5. PostgreSQL Data Model (ER / Schema)

### 5.1 Entity list and purpose

| Table | Purpose |
|---|---|
| `users` | All accounts (artisans and buyers), with role |
| `categories` | Fixed/managed list of product categories |
| `products` | Core product record, owned by an artisan, with lifecycle status |
| `product_images` | One-to-many images per product (original + enhanced references) |
| `product_catalog_i18n` | Localized (English/Hindi) title, description, per product |
| `products.materials` (`text[]`) | AI-generated/artisan-edited materials associated with a product |
| `products.keywords` (`text[]`) | AI-generated/artisan-edited keywords/tags associated with a product |
| `pricing_info` | Pricing inputs and AI recommendation snapshot for a product |
| `orders` | A buyer's placed order |
| `order_items` | Line items within an order, snapshotting product/price at purchase time |
| `orders` address columns | Delivery address captured as an immutable snapshot on the order; no reusable address-book table |

**Deliberately excluded tables:** no `carts`/`cart_items` (cart is client-only per requirements), no `payments` transaction table beyond a simple status/method field on `orders` (simulated payment, no real gateway), no `reviews`/`ratings` (not in scope), no `notifications` table.

### 5.2 Table definitions

**`users`**
- PK: `id` (UUID or bigserial)
- Fields: `name`, `email` (unique, indexed), `password_hash`, `role` (`ARTISAN` | `BUYER`, enum/check constraint), `preferred_language` (nullable), `created_at`
- Constraints: unique `email`; `role` not null
- Index: unique index on `email` (also serves login lookups)

**`categories`**
- PK: `id`
- Fields: `name` (unique), `slug` (unique, for stable frontend keys), `created_at`
- Small, mostly static table — seeded via migration, not user-editable in this prototype

**`products`**
- PK: `id`
- FK: `artisan_id → users.id` (not null)
- FK: `category_id → categories.id` (nullable until artisan sets it in the catalog step)
- Fields: `status` (`PUBLISHED` | `UNPUBLISHED`, enum/check constraint), `final_price`, `created_at`, `updated_at`, `published_at`
- Constraints: `status` not null, default `DRAFT`
- Indexes: index on `(status)` (marketplace queries filter heavily on `PUBLISHED`); index on `artisan_id` (my-products queries)

**`product_images`**
- PK: `id`
- FK: `product_id → products.id` (cascade delete)
- Fields: `image_type` (`ORIGINAL` | `ENHANCED`), `url`, `display_order`, `created_at`
- Constraint: at least conceptually one `ENHANCED` image should exist before publish (enforced in service logic, not a DB constraint)

**`product_catalog_i18n`**
- PK: `id` (or composite `(product_id, language)`)
- FK: `product_id → products.id` (cascade delete)
- Fields: `language` (`en` | `hi`), `title`, `description`
- Constraint: unique `(product_id, language)` — exactly one row per language per product
- This table directly implements the frontend's `LocalizedText` type (`{ en, hi }`) without duplicating title/description columns per language on `products` itself, which keeps `products` lean and makes adding a third language later a data change, not a schema change.

**`products.materials` (`text[]`)**
- PK: composite `(product_id, material)` or surrogate `id`
- FK: `product_id → products.id` (cascade delete)
- Fields: `material` (text)
- *(Alternative considered: a normalized `materials` lookup table with a join table. Rejected for this prototype — materials are free-text, AI-generated, artisan-editable tags with no need for a shared master list. A simple `(product_id, material)` table is sufficient and avoids overengineering.)*

**`products.keywords` (`text[]`)** — same free-text/AI-generated rationale as materials.

**`pricing_info`**
- PK: `product_id` (1:1 with `products`, or composite if history is desired — see below)
- FK: `product_id → products.id` (cascade delete)
- Fields: `raw_material_cost`, `suggested_min`, `suggested_max`, `recommended_price`, `reasoning` (text), `created_at`
- Kept as a **single current snapshot per product** (not a history table) for prototype simplicity; if the artisan re-requests pricing, this row is overwritten. `products.final_price` is the artisan's ultimately chosen price (which may equal or differ from `recommended_price`).

**`orders`**
- PK: `id`
- FK: `buyer_id → users.id`
- Address fields are embedded directly on `orders`; there is no `address_id` foreign key.
- Fields: `status` (`PLACED` | `CONFIRMED` | `SHIPPED` | `DELIVERED` | `CANCELLED`), `total_amount`, `payment_method` (`COD` | `SIMULATED_CARD`), `payment_status` (`SIMULATED_PAID` | `PENDING`), `created_at`
- Index: `buyer_id` (buyer's order list)

**`order_items`**
- PK: `id`
- FK: `order_id → orders.id` (cascade delete)
- FK: `product_id → products.id` (no cascade — product may later be unpublished/archived, order history must remain intact)
- Fields: `artisan_id` (denormalized copy of the product's artisan at purchase time, for efficient artisan-order queries even if the product is later modified), `title_snapshot`, `unit_price_snapshot`, `quantity`
- Rationale for snapshotting title/price: matches the frontend's `CartItem` model, which already snapshots at add-time (Section L of the frontend architecture) rather than referencing live product data — order history should never silently change because a product was edited later.
- Index: `artisan_id` (artisan order queries — "orders containing my products")

**Embedded order address**
- PK: `id`
- FK: `order_id → orders.id` (or embed directly into `orders` as columns — see below)
- Fields: `full_name`, `phone`, `line1`, `line2` (nullable), `city`, `state`, `postal_code`
- Store `full_name`, `phone`, `line1`, `line2`, `city`, `state`, and `postal_code` directly on `orders` as the immutable checkout snapshot. No reusable address table is required for this prototype.

### 5.3 Relationships summary

```text
users (1) ──< (many) products              [artisan_id]
categories (1) ──< (many) products          [category_id]
products (1) ──< (many) product_images
products (1) ──< (many) product_catalog_i18n   (max 2 rows: en, hi)
products (1) ── materials `text[]`
products (1) ── keywords `text[]`
products (1) ── (1) pricing_info
users (1) ──< (many) orders                 [buyer_id]
orders (1) ──< (many) order_items
products (1) ──< (many) order_items          [product_id, historical reference]
orders (1) ── embedded delivery address
```

---

## 6. Authentication Architecture

- **Password hashing:** BCrypt (Spring Security's `PasswordEncoder`), industry-standard default, no custom hashing.
- **Token strategy:** JWT, stateless. On login, `AuthService` issues a signed JWT containing `sub` (user id), `role`, and a reasonable expiry (e.g., 24h — fine for a demo, avoids constant re-login without needing refresh-token infrastructure).
- **No MFA, no OTP, no refresh-token rotation** — explicitly out of scope, matches frontend (Section M of the frontend document) and requirements.
- **Authorization:** a `JwtAuthenticationFilter` populates the Spring Security context from the bearer token on every request. Role-based access (`ARTISAN` vs `BUYER`) is enforced via `@PreAuthorize("hasRole('ARTISAN')")` on artisan-only endpoints (product creation/publishing, artisan dashboard, artisan orders) and `hasRole('BUYER')` on buyer-only endpoints (cart-to-order checkout, buyer order history). Marketplace read endpoints are open to any authenticated user (or even unauthenticated browsing, if the product decision allows guest browsing — flagged as an open question).
- **Ownership checks:** beyond role, services must verify the acting user owns the resource — e.g., `ProductService.update()` checks `product.artisanId == currentUserId` before allowing edits; `OrderService.getArtisanOrders()` only returns order items where `order_items.artisan_id == currentUserId`. This is enforced in the service layer, not just the controller, so it can't be bypassed by calling services directly (e.g., from future internal jobs).
- **Registration:** captures role at signup (`ARTISAN` or `BUYER`) — matches the frontend's registration form (Section M of frontend doc). No email verification step (out of scope for a prototype).

---

## 7. Product Lifecycle

**Status enum:** `PUBLISHED ↔ UNPUBLISHED`. There is no stored `DRAFT`, `IN_REVIEW`, or `ARCHIVED` state. The frontend wizard keeps the draft client-side until Publish.

```text
DRAFT        — created when the artisan starts the wizard (Image step); persisted incrementally
               as the artisan progresses (optional — see below), or held client-side until Publish
IN_REVIEW    — NOT USED as a persisted state; Review is a frontend-only wizard step and the product is created directly as PUBLISHED on Publish.
               reaches the Review screen; mainly useful if the backend wants a clear "complete
               but not yet published" marker
PUBLISHED    — visible in the Marketplace module's queries; publish sets published_at
UNPUBLISHED  — artisan-initiated removal from Marketplace visibility; product and its data remain
               intact and can be republished
```

**Key design decision — when does the product get created server-side?**

Two options, evaluated:
1. **Create-as-you-go:** the backend creates a `DRAFT` product row as soon as the artisan starts the Image step (first AI call), and each subsequent step (`PATCH`es) updates that same row.
2. **Create-at-review:** the wizard's intermediate state stays entirely client-side (matching the frontend's `ProductDraftContext`, Section K of the frontend doc), and the backend only creates the product row once, at Review → Publish, with the full payload.

**Recommendation: Option 2 (create-at-review).** It matches the frontend's existing wizard state model exactly (draft lives in `ProductDraftContext`, nothing is sent to the backend until Publish), requires no persisted draft product rows cluttering the database with abandoned wizards, and keeps the AI endpoints (image enhancement, voice catalog, pricing) **stateless from the product's perspective** — they take input, return a result, and don't need to know a product id yet. The product is created directly in `PUBLISHED` status via a single "publish" call carrying the complete assembled payload (images, catalog, materials, keywords, price). `IN_REVIEW` as a distinct *stored* status becomes unnecessary under this model — the "review" step is purely a client-side UI state before that single Publish call.

This directly resolves the requirement's stated problem: **Artisan Publish → Spring Boot → PostgreSQL → the row that the Marketplace module's queries read is the same row**, because both write and read paths hit the same `products` table, filtered by `status = 'PUBLISHED'`.

**Unpublish/republish:** a simple `PATCH /products/{id}/status` (artisan-only, ownership-checked) toggles `PUBLISHED ↔ UNPUBLISHED`.

---

## 8. Marketplace Architecture

The Marketplace module is **strictly read-only** and queries only `products` where `status = 'PUBLISHED'`, joined with `product_catalog_i18n`, `categories`, and the primary `product_images` entry.

- **List/browse:** paginated query, optionally filtered by `category_id`, sorted by `published_at desc` (simple "recent first" — no ranking/recommendation system, per non-goals).
- **Search:** basic case-insensitive `ILIKE` match against the English and Hindi title/description columns (or a Postgres full-text search `tsvector` column later if search quality becomes a demo concern — flagged as an optional enhancement, not required initially).
- **Category browse:** filter by `category_id`, same list query with a fixed filter.
- **Product detail:** single product fetch, including both language rows, all images, materials, keywords, and `final_price`.

This module **never** writes to `products` — all writes happen through the `products`/artisan module. This separation matches the frontend's own split between `features/marketplace` (buyer, read) and `features/product-create` + `features/my-products` (artisan, write), and prevents the "two separate mock datasets" problem described in the requirements: there is exactly one `products` table, and Marketplace is simply a filtered view over it.

---

## 9. Order Architecture

**Cart stays client-only** — no server-side cart table, per explicit instruction and matching the frontend's `CartContext` (local + AsyncStorage mirror, per Section L of the frontend document). The backend's involvement begins at checkout.

**Flow:**
```text
Buyer finishes shopping (client-side cart)
  → Checkout screen submits CreateOrderRequest:
      { items: [{ productId, quantity }], address, paymentMethod }
  → OrderService:
      1. Validates each productId exists and is PUBLISHED
      2. Re-reads current price/title from `products`/`product_catalog_i18n`
         server-side (never trusts client-sent price) → snapshots into order_items
      3. Groups items by their product's artisan_id for order_items.artisan_id
      4. Computes total_amount server-side
      5. Persists Order + OrderItems + Address in one transaction
      6. Sets payment_status = SIMULATED_PAID (or PENDING if COD) — no real gateway call
  ← OrderResponse { orderId, items, total, status, createdAt }
```

**Multi-artisan orders:** a single order may contain products from multiple artisans. This is handled by **not** splitting the order into per-artisan orders (kept simple, one order per checkout — matches the buyer's mental model of "one order") but by tagging each `order_item` with its own `artisan_id`. Artisan-facing queries (`GET /orders` for an artisan) simply select `order_items WHERE artisan_id = current_user` joined back to their parent `orders`, so an artisan sees only the line items relevant to them, even from an order that also contains another artisan's products. This is the simplest model that satisfies "artisans should see orders related to their products" without inventing a sub-order/order-splitting concept, which would be overengineering for a prototype.

**Order status:** a single status field (`PLACED → CONFIRMED → SHIPPED → DELIVERED`, or `CANCELLED`) is sufficient; per-artisan-scoped status is a future enhancement (non-goal now — see Section 22).

---

## 10. AI Architecture

### 10.1 Boundary and call pattern

**Decision: synchronous request/response between Spring Boot and FastAPI, no queue, no async job store.** Justification: image enhancement (rembg + OpenCV/Pillow) and Whisper transcription on short voice clips typically complete in single-digit to low tens of seconds; a small LLM catalog step and rule-based pricing are fast. A demo can tolerate a loading spinner for that duration. Introducing a job-queue/polling infrastructure (Celery/Redis, or a Spring `@Async` + status-polling endpoint) would add real complexity — connection pooling, job state tables, timeout/retry semantics — for a latency problem that, at this scale, a plain HTTP timeout handles adequately.

**How the frontend stays independent of this decision:** the frontend's AI hooks (Section J of the frontend document) already call one service function and `await` a typed result with a `status: 'done' | 'failed'` field. Spring Boot's AI endpoints (`AiController`) preserve that exact contract: the frontend sends the request and gets back a finished result in one HTTP round trip. If a future need arose to make FastAPI processing asynchronous, that would only change the *inside* of Spring Boot's `ai/service/*` classes (they'd poll FastAPI internally, or the whole call could later be swapped for job-based), never the contract exposed to the frontend. This isolation is the entire reason the `ai-integration` module exists as its own package rather than controllers calling FastAPI directly inline.

### 10.2 FastAPI endpoints (contracts)

| Endpoint | Method | Purpose | Request | Response |
|---|---|---|---|---|
| `/enhance-image` | POST | Background removal, lighting correction, e-commerce formatting | multipart image file | `{ status, enhanced_image (binary or base64), error? }` |
| `/transcribe-catalog` | POST | Whisper transcription + LLM-based catalog generation | multipart audio file | `{ status, recognized_text, catalog: { title_en, title_hi, description_en, description_hi, category, materials[], keywords[] }, error? }` |
| `/recommend-price` | POST | Rule-based pricing suggestion | JSON: `{ raw_material_cost, category, materials[], keywords[] }` | `{ status, suggested_min, suggested_max, recommended_price, reasoning, error? }` |
| `/health` | GET | Liveness check for Spring Boot startup/monitoring | — | `{ status: "ok" }` |

**Validation (FastAPI side):** file type/size checks (image: jpg/png, reasonable max size; audio: common formats, max duration/size) using Pydantic models + FastAPI's file validation; malformed/oversized input returns a 4xx with a machine-readable error code, not a 500.

**Error handling:** every endpoint returns a consistent shape even on failure (`status: "failed", error: "<short code/message>"`) rather than relying purely on HTTP status codes, so Spring Boot's mapping logic is uniform across all three endpoints.

**Timeouts:** Spring Boot's HTTP client to FastAPI sets an explicit timeout per call type (e.g., 30s for image enhancement, 45s for transcription+catalog, 10s for pricing) — long enough for real processing, short enough that a hung FastAPI process doesn't hang the mobile request indefinitely. A timeout is mapped to the same `ImageProcessingResult`-style `{status: 'failed', error: 'processing_timeout'}` shape the frontend already knows how to render as an `ErrorState` with Retry.

### 10.3 How Spring Boot calls FastAPI

- `ai/client/FastApiClient` wraps a `WebClient` (or `RestTemplate`) configured with the FastAPI base URL (from environment config) and per-call timeouts.
- `ai/service/ImageEnhancementService` (etc.) receives the multipart upload from `AiController`, optionally persists the **original** image to media storage first (Section 11), forwards the file to FastAPI, receives the enhanced result, persists the **enhanced** image to media storage, and returns the Spring Boot-shaped DTO (`ImageEnhancementResult`) to the controller — the frontend never sees FastAPI's raw response shape.
- This adapter layer is exactly what allows AI implementations to be swapped later (e.g., replacing rule-based pricing with a scikit-learn model, or changing rembg to a different background-removal library) without touching Spring Boot's controller contracts or the frontend at all — only the FastAPI internals and, at most, the `ai/client` mapping change.

### 10.4 Model/library choices (as specified, no deviation)

- **Image enhancement:** `rembg` (background removal) + OpenCV/Pillow (lighting correction, resizing/cropping to a consistent e-commerce aspect ratio).
- **Voice transcription:** Whisper (a small/base model is sufficient for a prototype; exact model size is an implementation detail, not an architecture decision).
- **Catalog generation:** a small LLM (e.g., a lightweight open-weights model or an API-based small model) prompted to produce structured JSON (title/description in English, then translated/generated for Hindi, category, materials, keywords) from the transcribed text.
- **Pricing:** deterministic rule-based calculation initially (e.g., `recommended_price = raw_material_cost × material_markup_factor + labor_estimate`, with `suggested_min/max` as a band around it, and `reasoning` as a templated explanation string). scikit-learn is explicitly optional and only justified later if a real training dataset and clear improvement case exist — not needed for the prototype's Definition of Done.

---

## 11. Media/Image Storage Architecture

**Decision: local filesystem storage on the Spring Boot server, served via a static file-serving endpoint, referenced by URL in the database.** This is the simplest option that satisfies "realistic enough for a demo" without introducing cloud storage credentials/costs.

- Uploaded/enhanced images are first stored in a temporary/staging area because no product id exists before Publish. Each temporary asset receives a server-generated opaque asset id. On `POST /products`, Spring Boot creates the product in the same logical publish operation, moves/copies the selected assets into `./media/products/{productId}/`, and stores only the permanent URLs in `product_images`. Temporary assets are cleaned up after successful publish and may be garbage-collected after an expiry window if a publish never occurs.
- Spring Boot exposes permanent files via a simple static resource handler (e.g., `/media/**`). `product_images.url` stores the resulting permanent path (`/media/products/{id}/enhanced.jpg`), which the frontend consumes as an image URL. Temporary/staging asset URLs are internal to the upload/AI workflow and are not treated as permanent product URLs.
- **Alternative considered and rejected for now:** S3-compatible object storage (AWS S3, MinIO). This would be the natural next step if the project moved beyond prototype (durability, horizontal scaling, CDN), but it adds credential/config overhead not justified by the current scope. The storage access is abstracted behind a small `MediaStorageService` interface in `common/` specifically so that swapping to S3/MinIO later only requires a new implementation of that interface, not changes to product/AI service logic.
- **Audio files** from the voice-catalog step are only needed transiently (sent to FastAPI for transcription) — they do not need to be persisted long-term unless there's a product decision to keep them for reprocessing/audit (flagged as an open question).

---

## 12. API Contract Inventory

All endpoints return `ApiResponse<T>` on success, `ApiError` on failure. Base path assumed: `/api`.

### Auth
| Method | Path | Auth | Role | Request | Response |
|---|---|---|---|---|---|
| POST | `/auth/register` | none | — | `{name, email, password, role}` | `{user, token}` |
| POST | `/auth/login` | none | — | `{email, password}` | `{user, token}` |

### Users
| Method | Path | Auth | Role | Request | Response |
|---|---|---|---|---|---|
| GET | `/users/me` | JWT | any | — | `UserResponse` |
| PATCH | `/users/me` | JWT | any | `{name?, preferredLanguage?}` | `UserResponse` |

### Categories
| Method | Path | Auth | Role | Request | Response |
|---|---|---|---|---|---|
| GET | `/categories` | JWT | any | — | `CategoryResponse[]` |

### Products (artisan-owned write path)
| Method | Path | Auth | Role | Request | Response | Notes |
|---|---|---|---|---|---|---|
| POST | `/products` | JWT | ARTISAN | full assembled product payload (images, catalog, materials, keywords, price) | `ProductResponse` (status=PUBLISHED) | the single "Publish" call, per Section 7 |
| GET | `/products/mine` | JWT | ARTISAN | query: page/size | `ProductResponse[]` | "My Products" list |
| GET | `/products/{id}` | JWT | ARTISAN (own) | — | `ProductResponse` | manage/edit view |
| PATCH | `/products/{id}` | JWT | ARTISAN (own) | partial update fields | `ProductResponse` | edit an existing product |
| PATCH | `/products/{id}/status` | JWT | ARTISAN (own) | `{status: 'PUBLISHED'\|'UNPUBLISHED'}` | `ProductResponse` | unpublish/republish |

### Marketplace (buyer-facing read path)
| Method | Path | Auth | Role | Request | Response |
|---|---|---|---|---|---|
| GET | `/marketplace/products` | JWT | any | query: page, size, categoryId?, q? | `ProductSummaryResponse[]` (paginated) |
| GET | `/marketplace/products/{id}` | JWT | any | — | `ProductDetailResponse` |
| GET | `/marketplace/categories` | JWT | any | — | `CategoryResponse[]` (same data as `/categories`, exposed under marketplace for frontend service-boundary symmetry — see mapping table Section 23) |

### Orders
| Method | Path | Auth | Role | Request | Response |
|---|---|---|---|---|---|
| POST | `/orders` | JWT | BUYER | `CreateOrderRequest {items[], address, paymentMethod}` | `OrderResponse` |
| GET | `/orders/mine` | JWT | BUYER | query: page/size | `OrderResponse[]` |
| GET | `/orders/{id}` | JWT | BUYER (own) | — | `OrderResponse` |
| GET | `/orders/artisan` | JWT | ARTISAN | query: page/size | `OrderResponse[]` (scoped to own order_items) |
| GET | `/orders/artisan/{id}` | JWT | ARTISAN (owns ≥1 item) | — | `OrderResponse` (scoped view) |

### Dashboard
| Method | Path | Auth | Role | Request | Response |
|---|---|---|---|---|---|
| GET | `/dashboard/summary` | JWT | ARTISAN | — | `DashboardSummaryResponse {productCount, publishedCount, recentOrders[]}` |

### AI
| Method | Path | Auth | Role | Request | Response |
|---|---|---|---|---|---|
| POST | `/ai/enhance-image` | JWT | ARTISAN | multipart image | `ImageEnhancementResult {status, enhancedImageUrl?, error?}` |
| POST | `/ai/voice-catalog` | JWT | ARTISAN | multipart audio | `VoiceCatalogResult {status, recognizedText?, catalog?, error?}` |
| POST | `/ai/recommend-price` | JWT | ARTISAN | `{rawMaterialCost, category, materials[], keywords[]}` | `PricingRecommendationResult {status, suggestedRange?, recommendedPrice?, reasoning?, error?}` |

**Important errors (applies broadly):** `401` unauthenticated, `403` wrong role/not owner, `404` resource not found, `400` validation failure, `422` AI-service semantic failure (e.g., no audio detected), `502`/`504` mapped from FastAPI unreachable/timeout — all rendered to the frontend as the same `ApiError` shape.

---

## 13. Security Architecture

- **Password hashing:** BCrypt via Spring Security.
- **JWT:** signed (HS256 is sufficient for a prototype single-backend deployment), short-ish expiry (e.g., 24h), secret from environment config, never committed.
- **Authorization:** role checks (`ARTISAN`/`BUYER`) at the controller/method level; ownership checks in the service layer for anything scoped to "my products"/"my orders."
- **Protected endpoints:** everything except `/auth/register`, `/auth/login`, and `/health` requires a valid JWT.
- **Input validation:** Bean Validation annotations on all request DTOs (`@NotBlank`, `@Email`, `@Positive` for prices/costs, size limits on strings); explicit file-type/size validation for image/audio uploads before forwarding to FastAPI or writing to storage.
- **Safe error responses:** the global exception handler never leaks stack traces, SQL error text, or internal exception messages to the client — only the mapped `ApiError.message` (a short, safe string) and `code`. Detailed errors go to server logs only.
- **No password leakage:** `password_hash` is never included in any DTO; `UserResponse` explicitly excludes it (not just relies on ignoring a field — the DTO simply has no such field).
- **CORS:** configured narrowly for the mobile app's needs (Expo dev client origins in development; not a concern for a packaged APK, which doesn't enforce browser CORS, but kept configurable).

---

## 14. Configuration / Environment Design

| Variable | Purpose | Notes |
|---|---|---|
| `DB_URL` | PostgreSQL JDBC URL | e.g. `jdbc:postgresql://localhost:5432/artisanmarket` |
| `DB_USERNAME` / `DB_PASSWORD` | DB credentials | never in source; via env or a local `.env`/`application-local.yml` gitignored |
| `JWT_SECRET` | Signing key for JWT | env-only, sufficiently long random value |
| `JWT_EXPIRATION_MS` | Token lifetime | configurable, sane default |
| `SERVER_PORT` | Spring Boot port | default 8080 |
| `FASTAPI_BASE_URL` | AI service base URL | e.g. `http://localhost:8000` locally, service DNS name in deployment |
| `AI_REQUEST_TIMEOUT_MS_*` | Per-endpoint timeouts | one value per AI call type (image/voice/pricing) |
| `MEDIA_STORAGE_PATH` | Local filesystem root for images | e.g. `./media` |
| `MEDIA_BASE_URL` | Public-facing base URL for serving media | used to build `product_images.url` |

All values are read via Spring's standard `application.yml` + environment-variable override mechanism (`${DB_URL}` placeholders); `.env.example`-equivalent (`application-example.yml` or a documented `.env.example`) is committed, real values are not. FastAPI similarly reads its own configuration (model paths, upload limits) from environment variables, documented separately in the `ai-service/` folder.

---

## 15. Testing Architecture

| Layer | Tool | What's tested |
|---|---|---|
| Unit tests | JUnit 5 + Mockito | Service-layer logic per domain: lifecycle transitions, ownership checks, order total calculation, pricing DTO mapping |
| Controller/API tests | `@WebMvcTest` + MockMvc (or `@SpringBootTest` with a test DB) | Request validation, auth/role enforcement, response shape correctness per endpoint |
| Repository tests | `@DataJpaTest` (against an in-memory or Testcontainers Postgres) | Non-trivial queries only (marketplace filtering/search, artisan-scoped order lookup) — not exhaustive CRUD |
| Integration tests | `@SpringBootTest` (full context) | End-to-end within Spring Boot: register → login → create product → appears in marketplace; checkout → order persisted |
| Security tests | MockMvc with different roles/tokens | Verify a buyer cannot access artisan-only endpoints and vice versa; verify ownership checks reject cross-user access |
| AI service tests (FastAPI) | `pytest` + FastAPI `TestClient` | Endpoint contract tests with sample fixture files (a small test image, a short test audio clip); validation edge cases (oversized file, wrong type) |
| End-to-end tests | Manual walkthrough (primary) + optional Postman/Newman collection hitting a running stack | The two critical flows already defined in the frontend document's testing section: artisan create→publish, buyer browse→order |

Kept realistic for a prototype: not every repository method or DTO getter needs a test; effort concentrates on business rules (lifecycle, ownership, pricing math, order totals) and the security boundary, since those are where prototype bugs are most likely to embarrass a demo.

---

## 16. Deployment Architecture

**Target:** local/demo deployment, not production cloud infrastructure.

- **Local development:** PostgreSQL via Docker Compose (single container), Spring Boot run via Maven/Gradle locally, FastAPI run via `uvicorn` locally, all three reachable via `localhost` with distinct ports. The Android emulator reaches Spring Boot via `10.0.2.2:<port>` (matching the frontend document's Section N); a physical device uses the host machine's LAN IP.
- **Demo deployment (recommended):** a single Docker Compose stack (Spring Boot container + PostgreSQL container + FastAPI container) run on one machine (a laptop, or a modest cloud VM) for the demonstration. This satisfies "Android APK + Spring Boot + PostgreSQL + FastAPI" without needing Kubernetes, managed database services, or multi-region concerns — explicitly excluded by the architectural rules.
- **APK:** built via `eas build` (Expo) or a local Gradle build, pointing its `EXPO_PUBLIC_API_BASE_URL` at the demo machine's/VM's reachable address. No Play Store submission needed.
- **Database migrations:** applied with Flyway as part of Spring Boot startup, so `docker compose up` results in a fully migrated schema with no manual SQL steps.

---

## 17–19. Seven-Batch Implementation Plan, Dependencies, and Definition of Done

Each batch below lists Goal, Scope, Components, DB changes, REST APIs, DTOs, Auth requirements, Service boundaries, Dependencies on previous batches, What must NOT be implemented yet, Tests, DoD, Frontend integration points, and Risks.

### BATCH 1 — Spring Boot Foundation + PostgreSQL + Authentication

- **Goal:** stand up a runnable Spring Boot app with a real database and working auth, replacing nothing in the frontend yet but proving the backend skeleton works.
- **Scope:** project scaffold, `common/` infrastructure, `users`, `auth` modules, database connectivity + migrations for `users` and `categories` (categories seeded now since many later batches reference them).
- **Components:** `common/*`, `users/*`, `auth/*`.
- **DB changes:** create `users`, `categories` (seeded with a fixed starter list).
- **REST APIs:** `POST /auth/register`, `POST /auth/login`, `GET /users/me`, `PATCH /users/me`, `GET /categories`.
- **DTOs:** `RegisterRequest`, `LoginRequest`, `AuthResponse`, `UserResponse`, `UpdateProfileRequest`, `CategoryResponse`.
- **Auth requirements:** register/login open; `/users/me` requires JWT.
- **Service boundaries:** `auth` depends on `users` (for persistence), nothing else exists yet to depend on.
- **Dependencies on previous batches:** none (first batch).
- **Must NOT implement yet:** products, orders, AI, marketplace — even stub endpoints for these should not exist yet.
- **Tests:** unit (password hashing, JWT issuance/validation), controller (register/login success + failure cases, `/users/me` auth enforcement), security test (invalid/missing token rejected).
- **Definition of Done:** a fresh `docker compose up` + migration run results in a working register→login→`/users/me` flow, verified by an automated test and a manual Postman call; JWT correctly rejects tampered/expired tokens.
- **Frontend integration points:** none yet — frontend continues using its mock `authApi`. This batch is backend-only verification.
- **Risks:** JWT secret management discipline from day one (avoid the temptation to hardcode "just for now"); category seed data must match what the frontend UI expects as options (coordinate the fixed list).

### BATCH 2 — Products + Categories + Artisan Publishing

- **Goal:** implement the artisan-owned product model and the single "publish" endpoint that is the backbone of the lifecycle design in Section 7.
- **Scope:** `products` module (model, repository, service, controller, DTOs) covering create-on-publish, my-products list/detail, update, publish/unpublish status toggle.
- **Components:** `products/*` (depends on `users` for `artisan_id`, `categories` for `category_id`).
- **DB changes:** create `products`, `product_images`, `product_catalog_i18n`, `pricing_info`; materials and keywords are columns on `products` (`text[]`).
- **REST APIs:** `POST /products`, `GET /products/mine`, `GET /products/{id}`, `PATCH /products/{id}`, `PATCH /products/{id}/status`.
- **DTOs:** `ProductDraftRequest` (the full publish payload), `ProductResponse`, `ProductUpdateRequest`, `ProductStatusUpdateRequest`.
- **Auth requirements:** all endpoints JWT + `ARTISAN` role; ownership check on update/status/detail-by-id.
- **Service boundaries:** `products` is the only module that writes to the `products` table family; no other module (marketplace, orders) writes here.
- **Dependencies on previous batches:** Batch 1 (`users`, `categories`, auth/JWT).
- **Must NOT implement yet:** any buyer-facing read path (that's Batch 3), AI calls (image/voice/pricing results are accepted as already-computed request fields in this batch — the artisan-facing UI in the *real* flow would come from Batch 5, but Batch 2 can be built/tested by sending realistic-looking manual payloads), orders.
- **Tests:** unit (lifecycle status transitions, ownership check logic), controller (create/update/publish happy path + forbidden-role + not-owner cases), repository (my-products query correctness).
- **Definition of Done:** an artisan can register, log in, and via API calls alone (no AI, no frontend yet) create a fully-formed published product with images/catalog/materials/keywords/price, then retrieve it via `/products/mine` and `/products/{id}`.
- **Frontend integration points:** none yet — frontend still uses mock `productCreateApi`/`myProductsApi`. This batch proves the write path independently before AI (Batch 5) or the buyer read path (Batch 3) depend on it.
- **Risks:** designing `ProductDraftRequest` to already match what the frontend's wizard will eventually assemble (image URLs, catalog fields, materials/keywords arrays, price) — get this shape right now to avoid a breaking contract change in Batch 6.

### BATCH 3 — Buyer Marketplace + Product Details

- **Goal:** implement the read-only marketplace query path over the same `products` table Batch 2 writes to, resolving the "two separate mock datasets" problem architecturally (both sides now hit the same table).
- **Scope:** `marketplace` module — list/search/filter, product detail.
- **Components:** `marketplace/*` (read-only; depends on `products`, `categories` tables but has no repository/service of its own beyond query logic — or a thin dedicated query service, per Section 4).
- **DB changes:** none new; may add an index to support search if not already present from Batch 2 planning.
- **REST APIs:** `GET /marketplace/products`, `GET /marketplace/products/{id}`, `GET /marketplace/categories`.
- **DTOs:** `ProductSummaryResponse`, `ProductDetailResponse`.
- **Auth requirements:** JWT required (any role) — or open to unauthenticated browsing, per the open question in Section 21.
- **Service boundaries:** strictly read-only; never mutates `products`.
- **Dependencies on previous batches:** Batch 2 (needs real published products to query against — can be tested using products created via Batch 2's API).
- **Must NOT implement yet:** cart/orders, AI.
- **Tests:** controller (pagination, category filter, search correctness, only `PUBLISHED` rows returned — a product left in a hypothetical non-published state must not appear), unit (query-building logic if non-trivial).
- **Definition of Done:** a product published via Batch 2's API is retrievable via Batch 3's marketplace list/detail/search/category-filter endpoints, and an unpublished product is not.
- **Frontend integration points:** none yet — still mocked. Proves the marketplace read path is correct and consistent with the publish path before Batch 6 wires the real frontend to it.
- **Risks:** search implementation quality (simple `ILIKE` vs. full-text) — flagged as acceptable for prototype, upgradeable later without contract change.

### BATCH 4 — Cart + Checkout + Orders

- **Goal:** implement order persistence from a submitted cart, per the architecture in Section 9.
- **Scope:** `orders` module — create order, buyer order list/detail, artisan order list/detail (scoped).
- **Components:** `orders/*` (depends on `products` for price/title snapshotting, `users` for buyer/artisan association).
- **DB changes:** create `orders`, `order_items`; delivery address is embedded directly in `orders`.
- **REST APIs:** `POST /orders`, `GET /orders/mine`, `GET /orders/{id}`, `GET /orders/artisan`, `GET /orders/artisan/{id}`.
- **DTOs:** `CreateOrderRequest`, `OrderResponse`, `OrderItemResponse`.
- **Auth requirements:** `POST /orders` and buyer-facing GETs require `BUYER`; artisan-facing GETs require `ARTISAN`, scoped by ownership via `order_items.artisan_id`.
- **Service boundaries:** `orders` reads from `products`/`product_catalog_i18n` (to validate and snapshot) but never writes to them.
- **Dependencies on previous batches:** Batch 2 (published products must exist to order), Batch 1 (buyer/artisan accounts).
- **Must NOT implement yet:** real payment gateway integration (payment fields remain simulated), AI.
- **Tests:** unit (total calculation, multi-artisan item grouping, price/title snapshotting logic), controller (create order happy path, invalid/unpublished product rejected, ownership-scoped retrieval for both roles), integration (full create→retrieve-as-buyer→retrieve-as-artisan flow).
- **Definition of Done:** a buyer can submit a cart referencing real published products (from Batch 2/3) and receive a persisted order; that order is visible to the buyer via `/orders/mine` and to each involved artisan via `/orders/artisan`, correctly scoped to only their own items when the order spans multiple artisans.
- **Frontend integration points:** none yet — cart itself remains entirely frontend/local as designed; only the eventual `checkoutApi.createOrder()` and `ordersApi.*` calls (wired in Batch 6) will target these endpoints.
- **Risks:** deciding embedded-address-vs-separate-table (Section 5) should be finalized before this batch starts, since it affects the `CreateOrderRequest`/`OrderResponse` shape.

### BATCH 5 — FastAPI AI Service + Spring Boot AI Integration

- **Goal:** build the FastAPI service and Spring Boot's `ai` module, per Section 10.
- **Scope:** FastAPI endpoints (`/enhance-image`, `/transcribe-catalog`, `/recommend-price`, `/health`); Spring Boot `ai/client`, `ai/service`, `ai/controller`.
- **Components:** new `ai-service/` codebase (FastAPI, separate from Spring Boot's repo/module structure — see Section "Recommended Project Folder Structure"); Spring Boot `ai/*` package.
- **DB changes:** none directly (AI results are returned to the caller; persistence of the final chosen catalog/images/price happens through Batch 2's `/products` publish call, not through the `ai` module itself).
- **REST APIs (Spring Boot, frontend-facing):** `POST /ai/enhance-image`, `POST /ai/voice-catalog`, `POST /ai/recommend-price`.
- **DTOs:** `ImageEnhancementResult`, `VoiceCatalogResult`, `PricingRecommendationResult` (Spring Boot-shaped, per Section 10.1's isolation principle).
- **Auth requirements:** JWT + `ARTISAN` role on all three Spring Boot AI endpoints.
- **Service boundaries:** `ai` module is the *only* Spring Boot code that calls FastAPI; no other module ever does.
- **Dependencies on previous batches:** Batch 1 (auth), conceptually independent of Batches 2–4 (AI results are stateless until the artisan later calls Batch 2's publish endpoint with the chosen results) — can be developed in parallel with Batches 2–4 if team capacity allows, since it has no DB dependency on `products`.
- **Must NOT implement yet:** any persistence of AI results as a `DRAFT` product row (per the Section 7 decision, this isn't needed at all).
- **Tests:** FastAPI (`pytest` contract tests per endpoint with fixture files, validation edge cases), Spring Boot (unit tests mocking `FastApiClient` responses including timeout/failure cases, controller tests verifying the frontend-facing DTO shape and role enforcement).
- **Definition of Done:** a manual/API-level flow — send a real photo to `/ai/enhance-image` and receive a plausible enhanced image URL; send a short voice clip to `/ai/voice-catalog` and receive recognized text + EN/HI catalog fields; send cost/category/materials to `/ai/recommend-price` and receive a sensible range/recommendation/reasoning — all without touching the frontend.
- **Frontend integration points:** none yet — the frontend's `useImageEnhancement`/`useVoiceCatalog`/`usePricing` hooks still call mocks. Batch 6 performs the cutover.
- **Risks:** this is the highest-latency, highest-failure-surface batch — model loading time (Whisper, LLM) on first request, GPU/CPU constraints on the demo machine, and file format mismatches between what Expo's audio recorder produces and what Whisper expects are the most likely sources of demo-day friction; mitigate with generous timeouts, format normalization on the FastAPI side, and testing on the actual demo hardware well before presentation day.

### BATCH 6 — Replace Frontend Mock APIs with Real Backend APIs

- **Goal:** cut the existing frontend service layer over from mocks to the real endpoints built in Batches 1–5, with **no frontend architecture changes** — only the internals of each `*Api.ts` service file change (per the frontend document's Section H, screens/hooks never call `client.ts` directly, so this cutover is isolated to those files).
- **Scope:** update `services/api/client.ts` base URL/env wiring, and the body of every `*Api.ts` function (`authApi`, `marketplaceApi`, `productCreateApi`, `myProductsApi`, `cartApi`(if any)/`checkoutApi`, `ordersApi`) to call real endpoints instead of returning mock data.
- **Components:** frontend `services/*` and `features/*/services/*` only — no changes to screens, components, navigation, or types (types should already match, per the deliberate DTO alignment done in Batches 1–5).
- **DB changes:** none (consuming existing schema).
- **REST APIs:** none new — this batch consumes everything already defined.
- **DTOs:** verify/align frontend `types/*` against backend DTOs field-for-field; adjust only if a genuine mismatch surfaces (should be minimal if Batches 1–5 followed this document's contracts).
- **Auth requirements:** frontend's `client.ts` interceptor now attaches a real JWT (already designed for in the frontend architecture, Section M) — no new frontend auth UI work needed.
- **Service boundaries:** unchanged from the frontend architecture document.
- **Dependencies on previous batches:** all of Batches 1–5 must be functionally complete.
- **Must NOT implement yet:** any new frontend feature; this batch is a pure integration/cutover.
- **Tests:** frontend service tests updated to hit a real (or test-instance) backend instead of mocks; the two critical E2E flows (artisan create→publish, buyer browse→order) re-run manually against the real stack.
- **Definition of Done:** the existing APK, pointed at a running Spring Boot + PostgreSQL + FastAPI stack, completes both critical flows end-to-end with zero mock services remaining in the code path.
- **Frontend integration points:** this batch *is* the integration point — every mock is replaced.
- **Risks:** subtle DTO shape mismatches (e.g., date formats, enum casing) are the most likely friction; mitigate by having Batches 1–5 test against the exact DTO shapes defined in Sections 4/12 rather than convenient shortcuts.

### BATCH 7 — End-to-End Testing + APK + Final Demonstration

- **Goal:** validate the whole system together and package it for demonstration.
- **Scope:** full-stack manual/E2E test pass across both roles and both critical flows plus edge cases (AI failure/retry, checkout failure, unpublish/republish, multi-artisan order); APK build pointed at the demo deployment; smoke test on the actual demo hardware/network.
- **Components:** all of the above, no new code beyond fixing bugs found during this pass.
- **DB changes:** none planned; a reset/seed script for demo data is useful (a handful of pre-seeded categories, and optionally a couple of demo products/accounts) — this is tooling, not schema.
- **REST APIs:** none new.
- **Tests:** the full test suites from Batches 1–6 all passing together; a scripted or checklist-driven manual walkthrough of every workflow in Sections 2–9 of the original requirements (login, dashboard, create→enhance→describe→generate→price→review→publish, discover→view→cart→checkout→order).
- **Definition of Done:** both critical flows work reliably on the packaged APK against the deployed backend/AI stack, on the actual device(s) intended for the demo, with no mock services remaining anywhere.
- **Frontend integration points:** final verification only.
- **Risks:** demo-environment network reliability (Wi-Fi at presentation venue reaching the backend); mitigate by rehearsing on the exact network/hardware setup beforehand and having a local-hotspot fallback plan.

**Batch dependency graph:**
```text
Batch 1 (foundation/auth)
   ├──> Batch 2 (products/publish)
   │        ├──> Batch 3 (marketplace read)
   │        └──> Batch 4 (orders)
   ├──> Batch 5 (AI) — parallelizable with 2–4, no DB dependency on products
   │
Batches 2,3,4,5 ──> Batch 6 (frontend cutover) ──> Batch 7 (E2E + packaging)
```

---

## 20. Architecture Decisions and Rationale

| Decision | Choice | Rationale |
|---|---|---|
| Backend structure | Domain/feature packages + shared `common/` | Mirrors frontend's feature boundaries 1:1; avoids Clean Architecture's file multiplication for CRUD-shaped work |
| Product creation timing | Create-at-publish (single write), not create-as-you-go | Matches frontend's client-side wizard state (`ProductDraftContext`); avoids abandoned-draft rows and stateful AI endpoints |
| AI call pattern | Synchronous HTTP, no queue/async job store | Processing times are within acceptable demo-loading-state bounds; queue infrastructure is unjustified complexity |
| Cart persistence | Client-only, no server cart table | Explicit requirement; backend involvement starts at checkout submission |
| Multi-artisan orders | One order row, artisan-tagged order_items, no order splitting | Simplest model satisfying "artisans see their own orders" without a sub-order concept |
| Media storage | Local filesystem + static serving | Sufficient for a demo; abstracted behind an interface so S3/MinIO is a future swap, not a rewrite |
| Materials/keywords | Simple per-product free-text tables, not normalized master-list + join | These are AI-generated, artisan-editable free text with no shared-vocabulary requirement |
| Pricing history | Single current snapshot per product, not a history table | No requirement to track price-recommendation history in this prototype |
| Migrations | Flyway, applied at startup | Standard, low-friction Spring Boot convention |

---

## 21. Risks and Mitigations

| Risk | Mitigation |
|---|---|
| AI service latency/model cold-start on first request | Warm up models at FastAPI startup, not on first request; generous but bounded timeouts; loading UI already designed on frontend |
| DTO drift between backend and frontend during parallel batch work | This document's Section 12 contracts and Section 4/5 DTOs are the fixed reference; any change must be reflected here before implementation, not discovered during Batch 6 |
| Multi-artisan order complexity underestimated | Explicitly scoped in Section 9 to "one order, tagged items" — resist scope creep toward per-artisan sub-orders |
| Local file storage not surviving container restarts/redeploys in the demo environment | Mount the media directory as a persistent volume in the Docker Compose setup |
| Search quality (simple ILIKE) feeling too weak in a live demo | Acceptable for prototype; flagged as an easy upgrade (Postgres full-text) if demo feedback requires it — not a Batch 3 blocker |
| Whisper/audio format mismatch between Expo's recorder output and FastAPI's expected input | Normalize audio format either client-side (already recording in a standard format per frontend Section F) or server-side in FastAPI before passing to Whisper; test early, not in Batch 7 |
| Scope creep back toward richer order/payment/notification features | Section 22 (non-goals) is the explicit guardrail; any addition should be checked against it first |

---

## 22. Explicit Non-Goals

- No real payment gateway integration (payment is simulated end-to-end).
- No server-side cart, cart history, or saved-for-later.
- No order splitting into per-artisan sub-orders; no per-artisan order status.
- No product reviews/ratings.
- No push notifications.
- No recommendation engine / personalization.
- No offline sync or conflict resolution.
- No MFA/OTP, no refresh-token rotation, no social login.
- No microservice decomposition beyond Spring Boot + FastAPI; no message queue; no Kubernetes.
- No custom ML model training; no scikit-learn model unless a concrete, justified case arises later.
- No cloud object storage (S3/MinIO) in the initial build — local storage only, behind a swappable interface.
- No API versioning scheme (`/v1/...`) — a single stable contract is sufficient for a prototype with one frontend consumer.

---

## 23. Mapping: Frontend Service Boundaries → Backend APIs

| Frontend service (`features/*/services/*`) | Backend module | Backend endpoints |
|---|---|---|
| `auth/services/authApi.ts` | `auth`, `users` | `/auth/register`, `/auth/login`, `/users/me` |
| `marketplace/services/marketplaceApi.ts` | `marketplace`, `categories` | `/marketplace/products`, `/marketplace/products/{id}`, `/marketplace/categories` |
| `product-create/services/productCreateApi.ts` | `ai`, `products` | `/ai/enhance-image`, `/ai/voice-catalog`, `/ai/recommend-price`, `POST /products` (publish) |
| `my-products/services/myProductsApi.ts` | `products` | `/products/mine`, `/products/{id}`, `PATCH /products/{id}`, `PATCH /products/{id}/status` |
| `cart/services/cartApi.ts` (if present at all — cart is primarily local) | — | none (client-only, per Section 9) |
| `checkout/services/checkoutApi.ts` | `orders` | `POST /orders` |
| `orders/services/ordersApi.ts` | `orders`, `dashboard` | `/orders/mine`, `/orders/{id}`, `/orders/artisan`, `/orders/artisan/{id}`, `/dashboard/summary` |
| `profile/services/*` | `users` | `/users/me` (GET/PATCH) |

Every frontend mock service has exactly one backend module/endpoint set to switch to in Batch 6 — no frontend service maps to zero backend support, and no backend module exists without a corresponding frontend consumer, per the "no unused/no unmet boundary" goal implied by the architectural rules.

---

## Recommended Project Folder Structure

```text
artisan-marketplace/
├── arch/                          # architecture docs (this document + the frontend one)
│   ├── frontend-architecture.md
│   └── backend-ai-architecture.md
│
├── mobile/                        # existing React Native/Expo app (unchanged, per instructions)
│
├── backend/                       # Spring Boot project
│   ├── src/main/java/com/artisanmarket/...   (per Section 4)
│   ├── src/main/resources/
│   │   ├── application.yml
│   │   └── db/migration/          # Flyway SQL migrations, one per batch's schema changes
│   ├── src/test/java/com/artisanmarket/...
│   └── build.gradle (or pom.xml)
│
├── ai-service/                    # FastAPI project
│   ├── app/
│   │   ├── main.py                # (not to be created yet — placeholder only)
│   │   ├── image_enhancement/
│   │   ├── voice_catalog/
│   │   └── pricing/
│   ├── tests/
│   └── requirements.txt
│
└── docker-compose.yml             # spring-boot + postgres + fastapi, for local/demo deployment
```

---

## Frozen Architecture Decisions

1. **Address storage:** embed delivery address columns directly on `orders`; no reusable address-book table.
2. **Marketplace browsing:** JWT required for marketplace reads, matching the existing auth-gated frontend.
3. **Audio retention:** discard raw audio after the FastAPI transcription/catalog request; no long-term audio persistence.
4. **Product lifecycle:** no persisted `DRAFT` or `IN_REVIEW`; Review is frontend-only and Publish creates the product directly as `PUBLISHED`.
5. **Migration tool:** Flyway.
6. **Materials/keywords:** PostgreSQL `text[]` columns on `products`.
7. **Media lifecycle:** AI uploads/results use temporary staging assets before Publish; on Publish, selected assets become permanent product-scoped media and are stored in `product_images`.

## Assumptions

- The frontend's existing DTO shapes (`types/*` from the frontend architecture document) are authoritative and this backend design has been aligned to them; any frontend type not anticipated here should be reconciled before Batch 6, not silently reinterpreted.
- A single fixed, small category list is acceptable (no artisan-managed category creation).
- One database instance is sufficient (no read replicas, no sharding).
- The demo will run on a single machine or single small VM, not a distributed environment.
- "Marginalized artisans" as a target audience implies potentially low-bandwidth conditions, which is why image compression before upload (already noted in the frontend's risk section) and generous AI timeouts are treated as first-class concerns rather than afterthoughts.

## Conflicts with the Existing Frontend Architecture

**None identified.** The backend design was deliberately built to satisfy the frontend's existing contracts (Section H's service layer, Section I's types, Section J's AI status-flag pattern, Section L's client-only cart) rather than the other way around. The one area requiring close attention during Batch 6 is field-level DTO alignment (Section 23) — not a structural conflict, but a detail-level verification task.

## What Should Be Simplified Before Implementation

- No unresolved architecture simplifications remain from the prior open-decision list. The decisions above are frozen for implementation.
- During Batch 2, verify the final `ProductDraftRequest` field names against the existing frontend types before implementing the migration/controller.
- During Batch 5, verify the temporary image asset contract end-to-end on the actual Android recording/upload behavior.
