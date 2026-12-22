# Frontend Requirements — Approved v1.0

## Purpose

Build a cross-platform mobile application that helps marginalized artisans digitally market handmade products through AI-assisted image enhancement, multilingual cataloging, and price recommendation, while providing buyers with a basic e-commerce marketplace.

## Users

### Artisan
- Register/login
- Dashboard
- Create products
- Capture/select photos
- AI image enhancement
- Voice product description
- AI catalog generation
- English + Hindi content
- Edit AI output
- Price recommendation
- Review and publish
- Manage products
- View relevant orders

### Buyer
- Register/login
- Browse marketplace
- Search
- Categories
- Product details
- Cart
- Checkout
- Orders
- Profile

## Authentication

Required:
- Login
- Registration
- Logout
- Basic validation
- Role selection/role-aware account handling

Not required:
- MFA
- OTP

## Core Artisan Workflow

```text
Create Product
→ Image
→ Voice Catalog
→ Pricing
→ Review
→ Publish
```

### AI Image Studio
Must support:
- Camera
- Gallery
- Preview
- Upload
- Processing state
- Enhanced result
- Before/after
- Accept
- Retry

### Multilingual Cataloger
Must support:
- Voice recording
- Stop/replay/delete
- Submit
- Recognized text
- Generated title
- Description
- Category
- Materials
- Keywords/tags
- English
- Hindi
- Editing before publish

### Dynamic Pricing
Must support:
- Raw material cost
- Recommendation request
- Suggested range
- Recommended price
- Basic reasoning
- Accept/modify

Do not claim real-time market pricing unless the backend actually provides it.

### Review/Publish
Must display:
- Image
- Title
- Description
- Category
- Materials
- Keywords
- English/Hindi
- Price

The artisan can edit before publishing.

## Marketplace

Must support:
- Product listing
- Product image
- Product name
- Price
- Category
- Search
- Category browsing
- Basic filtering
- Product details

Use familiar modern e-commerce interaction patterns without copying Amazon/Flipkart UI.

## Cart

Must support:
- Add product
- View cart
- Quantity changes
- Remove item
- Subtotal
- Checkout

## Checkout

Must support:
- Delivery address
- Contact information
- Order summary
- Total
- Payment selection
- Confirm order

Payment may be simulated for the prototype.

## Orders

Buyer:
- Order history
- Order details
- Basic status

Artisan:
- Orders related to their products
- Order details

## Navigation

Use familiar e-commerce navigation.

Buyer:
- Home
- Categories
- Cart
- Orders
- Profile

Artisan:
- Dashboard
- Marketplace
- Create Product
- Orders
- Profile

Create Product must be visually prominent.

## UX / Accessibility

- Minimalist UI
- Clear visual hierarchy
- Readable typography
- Adequate contrast
- Large touch targets
- Clear actions
- Simple language
- Clear loading/error/success states
- Suitable for users with limited digital literacy

## Technical Constraints

- React Native
- Expo
- TypeScript
- Expo Router
- AI accessed only through Spring Boot backend
- Do not directly call AI models from mobile app
- Avoid unnecessary dependencies
- Avoid production enterprise architecture

## Prototype Scope

Must produce:
- Working mobile application
- Working navigation
- Artisan AI workflow
- Marketplace
- Cart
- Checkout
- Orders
- Backend integration
- AI integration
- Installable Android APK

Out of scope:
- MFA/OTP
- Production payment gateway
- Advanced delivery tracking
- Wishlist
- Reviews/ratings
- Chat
- Push notifications
- Offline synchronization
- Advanced analytics
- Advanced recommendations
- Custom AI model training
- Real-time market scraping
- Play Store/App Store deployment
