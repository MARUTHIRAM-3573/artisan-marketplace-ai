# Frontend Architecture — Approved v1.0

## 1. Status

**Status:** Approved for implementation  
**Project:** AI-Driven Market Linkage and Smart Cataloging Mobile Application for Marginalized Artisans  
**Frontend:** React Native + Expo + TypeScript + Expo Router  
**Target:** Educational prototype, Android-first, installable APK  
**Source of truth:** This document and the files in `arch/frontend/`

This document is the reviewed and corrected version of the Claude frontend architecture proposal.

---

## 2. Architecture Goals

Priorities:

1. Correctness
2. Simplicity
3. Maintainability
4. Clear separation of concerns
5. Easy implementation by an AI coding agent
6. Incremental, runnable development

Do not introduce enterprise architecture, unnecessary abstractions, or dependencies without a concrete requirement.

---

## 3. High-Level Architecture

```text
React Native / Expo Mobile App
            |
            v
      Expo Router
            |
     Role-aware UI
       /       \
    Buyer     Artisan
       \       /
        Features
            |
   Shared UI + State
            |
      API Service Layer
            |
          REST
            |
      Spring Boot API
            |
          REST
            |
      FastAPI AI Service
```

The frontend never communicates directly with AI models.

The frontend communicates only with the Spring Boot backend.

---

## 4. Architectural Style

### Feature-first architecture with a small shared core

Use domain/feature-oriented folders.

Each feature owns its:

- Components
- Hooks
- API/service functions
- Types where feature-specific
- Screen composition logic

Shared code contains only genuinely reusable concerns.

Do not use Clean Architecture, hexagonal architecture, micro-frontends, or unnecessary repository/use-case layers for this prototype.

---

## 5. Project Structure

```text
project-root/
├── arch/
│   └── frontend/
│       ├── frontend-requirements.md
│       ├── frontend-architecture.md
│       ├── frontend-completion-board.md
│       └── README.md
│
├── mobile/
│   ├── app/                         # Expo Router routes only
│   │   ├── (auth)/
│   │   │   ├── login.tsx
│   │   │   ├── register.tsx
│   │   │   └── _layout.tsx
│   │   │
│   │   ├── (buyer)/
│   │   │   ├── _layout.tsx
│   │   │   ├── home/
│   │   │   ├── categories/
│   │   │   ├── product/
│   │   │   ├── cart/
│   │   │   ├── checkout/
│   │   │   ├── orders/
│   │   │   └── profile/
│   │   │
│   │   ├── (artisan)/
│   │   │   ├── _layout.tsx
│   │   │   ├── dashboard/
│   │   │   ├── marketplace/
│   │   │   ├── create/
│   │   │   ├── products/
│   │   │   ├── orders/
│   │   │   └── profile/
│   │   │
│   │   ├── _layout.tsx
│   │   └── index.tsx
│   │
│   ├── features/
│   │   ├── auth/
│   │   ├── marketplace/
│   │   ├── product-create/
│   │   ├── my-products/
│   │   ├── cart/
│   │   ├── checkout/
│   │   ├── orders/
│   │   └── profile/
│   │
│   ├── components/
│   │   ├── ui/
│   │   ├── feedback/
│   │   ├── product/
│   │   └── layout/
│   │
│   ├── services/
│   │   ├── api/
│   │   │   ├── client.ts
│   │   │   ├── endpoints.ts
│   │   │   └── errors.ts
│   │   └── storage/
│   │       └── secureStorage.ts
│   │
│   ├── state/
│   │   ├── auth/
│   │   └── cart/
│   │
│   ├── hooks/
│   ├── types/
│   ├── constants/
│   ├── utils/
│   └── assets/
│
└── README.md
```

### Important rule

`app/` contains route files and routing configuration.

Actual screen/application logic belongs in `features/`.

---

## 6. Navigation

Use Expo Router with role-aware navigation.

### Buyer primary navigation

```text
Home | Categories | Cart | Orders | Profile
```

### Artisan primary navigation

```text
Dashboard | Marketplace | Create Product | Orders | Profile
```

The Create Product action must be visually prominent because it is the core artisan workflow. It may be implemented as an emphasized tab/action rather than a visually ordinary tab.

Use:

- Tabs for major destinations
- Stacks for drill-down screens
- Modal presentation only for short interrupting interactions such as confirmations or payment selection

### Authentication

```text
Unauthenticated
    -> Login/Register

Authenticated Buyer
    -> Buyer shell

Authenticated Artisan
    -> Artisan shell
```

Authentication and role protection must be enforced centrally.

Do not duplicate route guards inside every screen.

---

## 7. Core Screens

### MUST HAVE

#### Authentication
- Login
- Register

#### Buyer
- Home
- Categories
- Category Product List
- Product Details
- Cart
- Checkout
- Checkout Success
- Orders
- Order Details
- Profile

#### Artisan
- Dashboard
- Create Product — Image
- Create Product — Voice Catalog
- Create Product — Pricing
- Create Product — Review
- My Products
- Product Details/Edit
- Orders
- Order Details
- Profile

### SHOULD HAVE

- Dedicated search results screen if needed
- Artisan marketplace browsing
- Empty states within existing screens
- Edit-product mode using the same product creation workflow

### FUTURE

- Wishlist
- Reviews/ratings
- Push notifications
- Real payment gateway
- Advanced analytics
- Buyer/artisan chat
- Offline synchronization
- Advanced recommendation engine

---

## 8. Artisan Product Creation Workflow

The core workflow is:

```text
Image
  ↓
Voice Catalog
  ↓
Pricing
  ↓
Review
  ↓
Publish
```

Use a `ProductDraftContext` scoped only to the create-product route subtree.

Do not place the draft in global application state.

Do not pass the entire draft through navigation parameters.

### Draft data

The draft may contain:

- Local image URI
- Enhanced image URI/URL
- Voice recording information
- Recognized text
- English catalog
- Hindi catalog
- Category
- Materials
- Keywords
- Raw material cost
- Pricing recommendation
- Final price

---

## 9. AI Integration

Frontend flow:

```text
Mobile App
   |
   | image/audio/text/cost
   v
Spring Boot
   |
   v
FastAPI AI Service
   |
   v
Structured result
```

The frontend must support:

### Image

```text
Select/Capture
→ Upload
→ Processing
→ Enhanced result
→ Accept / Retry
```

### Voice Catalog

```text
Record
→ Upload
→ Speech processing
→ Catalog generation
→ English/Hindi result
→ Edit
```

### Pricing

```text
Raw material cost
→ Pricing request
→ Recommendation
→ Accept / Modify
```

The UI should not expose AI implementation details.

---

## 10. AI Processing State

All AI features should use a common frontend state model:

```text
idle
loading
success
error
```

The API/service layer may internally handle either:

- Synchronous backend responses
- Asynchronous job + polling

The UI must not know which strategy the backend uses.

Polling, if required, belongs inside the service layer.

---

## 11. State Management

Do not use Redux or Zustand initially.

### Local state

Use `useState` / `useReducer` for:

- Form fields
- Toggles
- Local UI state
- Temporary screen state

### Global state

Use React Context for:

- Authentication
- Cart

### Feature-scoped state

Use Context for:

- Product creation draft

### Server data

Keep server data inside feature hooks/services.

Do not put every API response into global state.

A server-state library such as TanStack Query may be introduced later only if manual fetching becomes a real problem.

---

## 12. API Service Layer

Use one HTTP client.

Recommended structure:

```text
services/
├── api/
│   ├── client.ts
│   ├── endpoints.ts
│   └── errors.ts
└── storage/
    └── secureStorage.ts
```

Each feature owns its API functions:

```text
features/auth/services/authApi.ts
features/marketplace/services/marketplaceApi.ts
features/product-create/services/productCreateApi.ts
features/my-products/services/myProductsApi.ts
features/checkout/services/checkoutApi.ts
features/orders/services/ordersApi.ts
```

Screens must not make raw HTTP calls.

---

## 13. Authentication Token Rule

The API client must NOT directly consume React hooks or React Context.

Use a dedicated token abstraction.

Conceptually:

```text
AuthContext
    |
    v
Authentication/token abstraction
    |
    +---- SecureStore
    |
    v
API client
```

`AuthContext` manages authentication state.

`secureStorage.ts` manages persistent credential storage.

`client.ts` manages HTTP.

This prevents React state from being incorrectly coupled to the non-React API layer.

---

## 14. TypeScript Types

Use canonical shared domain types.

```text
types/
├── api.ts
├── user.ts
├── product.ts
├── ai.ts
├── cart.ts
└── order.ts
```

Important types include:

- User
- Artisan
- Buyer
- Product
- ProductDraft
- ProductCatalog
- LocalizedText
- ImageProcessingResult
- VoiceCatalogResult
- PricingRecommendation
- CartItem
- Cart
- Order
- OrderItem
- OrderStatus
- API error/result types

Do not duplicate domain models in individual features.

---

## 15. Localization Model

English and Hindi catalog data should use a consistent representation.

Example:

```text
LocalizedText {
    en: string
    hi: string
}
```

Use this for bilingual product fields where appropriate.

The frontend must allow the artisan/buyer to switch between English and Hindi content.

---

## 16. Cart

For the prototype:

- Cart is managed with `CartContext`
- Cart persists using AsyncStorage
- Cart is cleared on logout
- Cart subtotal is derived from items
- No server-side cart is required initially

Cart item data is a snapshot at add-to-cart time.

Checkout must allow the backend to revalidate prices before creating the order.

---

## 17. Checkout

Basic flow:

```text
Cart
 ↓
Address
 ↓
Contact
 ↓
Order Summary
 ↓
Payment Selection
 ↓
Confirm Order
 ↓
Order Created
 ↓
Success
```

Payment may be simulated for the prototype.

No production payment gateway is required.

---

## 18. Orders

Buyer:

```text
Orders
 → Order Details
```

Artisan:

```text
Orders
 → Order Details
```

The backend determines authorization and data visibility.

The frontend only displays the information returned for the current user.

---

## 19. Shared Components

Use a small custom UI kit.

### UI

- Button
- Input
- Card
- Badge
- Modal
- Screen

### Feedback

- LoadingState
- ErrorState
- EmptyState

### Product

- ProductCard
- ProductImage

### Layout

- ScreenContainer
- SectionHeader
- Navigation/tab icon components

Do not create a shared component merely because two lines of JSX look similar.

Promote components to shared only when reuse is real and the component is domain-agnostic.

---

## 20. Feature Components

Examples:

```text
product-create/
├── CameraCapture
├── BeforeAfterCompare
├── VoiceRecorder
├── CatalogFieldsForm
├── PricingCard
└── ReviewSummary
```

Other features own their domain-specific components.

---

## 21. Storage

Use:

- `expo-secure-store` for authentication credentials/tokens
- AsyncStorage for non-sensitive prototype persistence such as cart data

Do not use SQLite/Realm/WatermelonDB unless a future requirement actually needs them.

---

## 22. Environment Configuration

Never hardcode the backend URL.

Use:

```text
EXPO_PUBLIC_API_BASE_URL
```

Example development values:

```text
Android emulator:
http://10.0.2.2:<PORT>

Physical Android device:
http://<DEVELOPMENT-MACHINE-LAN-IP>:<PORT>
```

Keep actual values in `.env`.

Commit `.env.example`, not secrets.

---

## 23. Loading, Error and Empty States

Use a consistent state model.

```text
loading -> LoadingState
error   -> ErrorState
empty   -> EmptyState
success -> Content
```

Technical errors must be normalized in `services/api/errors.ts`.

Screens should receive simple user-facing messages.

---

## 24. Image and Audio Handling

### Images

Before upload, the frontend may resize/compress large images when required to improve reliability on slower connections.

Do not add image processing complexity unless it materially improves the prototype.

### Audio

Recording length and format must be compatible with the backend contract.

The exact Expo media package/version must be selected during project initialization based on the current Expo SDK.

Do not assume an outdated package name from an architecture document.

---

## 25. Testing

Keep testing practical.

### Required

- Shared UI component tests
- High-value screen tests
- API/service tests
- Authentication/role navigation test
- Critical manual end-to-end walkthroughs

### Critical flows

1. Artisan:
   Login → Create Product → Image → Voice → Pricing → Review → Publish

2. Buyer:
   Browse → Product → Cart → Checkout → Order

Automated E2E testing is optional and must not block prototype completion.

---

## 26. Implementation Strategy

Implement incrementally.

### Increment 1 — Foundation
- Expo project
- TypeScript
- Expo Router
- Basic UI kit
- Configuration

### Increment 2 — Authentication
- Login
- Register
- Secure token storage
- Auth context
- Route protection
- Role redirect

### Increment 3 — Navigation Shell
- Buyer tabs
- Artisan tabs
- Stack routes
- Prominent Create Product action

### Increment 4 — Buyer Marketplace
- Home
- Categories
- Search
- Product listing
- Product details

### Increment 5 — Cart + Checkout
- Cart
- Persistence
- Checkout
- Simulated payment
- Order creation
- Success

### Increment 6 — Orders
- Buyer orders
- Artisan orders
- Order details

### Increment 7 — Artisan Dashboard
- Dashboard
- My Products
- Profile

### Increment 8 — AI Image
- Camera/gallery
- Upload
- Enhancement
- Before/after
- Accept/retry

### Increment 9 — AI Catalog
- Voice recording
- Upload
- Speech/catalog result
- English/Hindi
- Editing

### Increment 10 — AI Pricing
- Raw material cost
- Pricing request
- Recommendation
- Accept/modify

### Increment 11 — Review + Publish
- Final review
- Editing
- Publish
- Marketplace visibility

### Increment 12 — Testing + Polish
- Critical tests
- Accessibility
- Error states
- UX polish
- Android APK demonstration

Each increment must leave the application runnable.

---

## 27. Architecture Rules for Codex

Codex must:

1. Read `arch/frontend/` before implementation.
2. Treat these documents as the frontend source of truth.
3. Follow the existing folder responsibilities.
4. Avoid inventing new architecture without justification.
5. Avoid adding dependencies unless necessary.
6. Keep `app/` route files thin.
7. Keep API calls inside feature service files.
8. Keep global state limited to approved concerns.
9. Keep ProductDraft state scoped to the product creation workflow.
10. Never connect the frontend directly to AI services/models.
11. Keep the application runnable after each increment.
12. Update `frontend-completion-board.md` after completing a meaningful task.
13. If a requirement is ambiguous or conflicts with the architecture, stop and report the issue instead of silently redesigning the system.

---

## 28. Explicit Non-Goals

Do not implement initially:

- MFA
- OTP
- Production payment gateway
- Advanced delivery tracking
- Wishlist
- Reviews/ratings
- Buyer/artisan chat
- Push notifications
- Offline sync
- Advanced analytics
- Advanced recommendations
- Custom AI model training
- Real-time market scraping
- Play Store/App Store deployment

---

## 29. Approved Architecture Decisions

| Area | Decision |
|---|---|
| Framework | React Native + Expo |
| Language | TypeScript |
| Navigation | Expo Router |
| Architecture | Feature-first |
| State | Local state + Context |
| Global state | Auth + Cart |
| Product draft | Scoped Context |
| HTTP | Single API client |
| Backend | Spring Boot |
| AI boundary | Spring Boot → FastAPI |
| Auth storage | Expo SecureStore |
| Cart storage | AsyncStorage |
| UI | Small custom UI kit |
| Forms | Simple controlled forms initially |
| Server state | Local feature state initially |
| Testing | Targeted tests + critical E2E walkthrough |
| Deployment target | Android APK prototype |

---

## 30. Final Definition of Done

Frontend prototype is complete when both critical journeys work:

### Artisan

```text
Login
→ Dashboard
→ Create Product
→ Capture/select image
→ AI enhancement
→ Voice description
→ AI catalog
→ English/Hindi
→ Edit
→ Price recommendation
→ Review
→ Publish
→ Product visible in Marketplace
```

### Buyer

```text
Login
→ Home
→ Search/category
→ Product details
→ Add to Cart
→ Cart
→ Checkout
→ Confirm
→ Order Success
→ Orders
```

The application must be installable as an Android APK for demonstration.
