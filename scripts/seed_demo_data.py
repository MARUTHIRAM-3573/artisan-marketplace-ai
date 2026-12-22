#!/usr/bin/env python3
"""
Artisan Marketplace - Demo Data Seeding Tool
Seeds standard demo users and authentic artisan products across diverse categories.
"""

import sys
import io
import httpx
from PIL import Image

BASE_URL = sys.argv[1] if len(sys.argv) > 1 else "http://localhost:8080"

print("================================================================")
print(f"  SEEDING ARTISAN MARKETPLACE DEMO DATA -> {BASE_URL}")
print("================================================================")

client = httpx.Client(base_url=BASE_URL, timeout=30.0)

# 1. Artisan Authentication
artisan_email = "artisan.demo@artisanmarket.com"
artisan_password = "DemoPassword123!"

try:
    res = client.post("/api/auth/login", json={"email": artisan_email, "password": artisan_password})
    res.raise_for_status()
    artisan_token = res.json()["data"]["token"]
    print("  [OK] Existing Demo Artisan logged in successfully.")
except Exception:
    print("  [*] Registering new Demo Artisan...")
    res = client.post(
        "/api/auth/register",
        json={
            "name": "Ramesh Kumar (Master Potter)",
            "email": artisan_email,
            "password": artisan_password,
            "role": "ARTISAN",
            "preferredLanguage": "HI",
        },
    )
    res.raise_for_status()
    artisan_token = res.json()["data"]["token"]
    print("  [OK] Demo Artisan registered successfully.")

artisan_headers = {"Authorization": f"Bearer {artisan_token}"}

# 2. Buyer Authentication
buyer_email = "buyer.demo@artisanmarket.com"
buyer_password = "DemoPassword123!"

try:
    res = client.post("/api/auth/login", json={"email": buyer_email, "password": buyer_password})
    res.raise_for_status()
    print("  [OK] Existing Demo Buyer verified.")
except Exception:
    print("  [*] Registering new Demo Buyer...")
    res = client.post(
        "/api/auth/register",
        json={
            "name": "Priya Sharma",
            "email": buyer_email,
            "password": buyer_password,
            "role": "BUYER",
            "preferredLanguage": "EN",
        },
    )
    res.raise_for_status()
    print("  [OK] Demo Buyer registered successfully.")

# 3. Check Existing Artisan Products
res = client.get("/api/products/mine", headers=artisan_headers)
existing_products = res.json().get("data", [])
print(f"  [*] Current products for Demo Artisan: {len(existing_products)}")

if len(existing_products) >= 4:
    print("  [OK] Demo products already exist. Skipping duplicate seeding.")
    print("================================================================")
    print("  DEMO DATA SEEDING COMPLETE!")
    print("================================================================")
    sys.exit(0)

# 4. Generate & Enhance Staged Image via AI Service
print("  [*] Uploading and enhancing sample image...")
img = Image.new("RGB", (120, 120), (240, 230, 220))
for x in range(25, 95):
    for y in range(25, 95):
        img.putpixel((x, y), (190, 80, 50))
buf = io.BytesIO()
img.save(buf, format="JPEG")
buf.seek(0)

files = {"file": ("demo_pot.jpg", buf, "image/jpeg")}
enhance_res = client.post("/api/ai/enhance-image", headers=artisan_headers, files=files)
enhance_res.raise_for_status()
staged_url = enhance_res.json()["data"]["enhancedImageUrl"]
print(f"  [OK] Image enhanced: {staged_url}")

# 5. Define Demo Products
demo_products = [
    {
        "category": "pottery",
        "title": {
            "en": "Blue Glazed Terracotta Pot",
            "hi": "नीली नक्काशीदार मिट्टी का गमला",
        },
        "description": {
            "en": "Handcrafted on a traditional potter's wheel using organic river clay and fired with natural indigo mineral glazes.",
            "hi": "प्राकृतिक नदी की मिट्टी से चाक पर हस्तनिर्मित और प्राकृतिक नील खनिज शीशे से पकाया गया गमला।",
        },
        "price": 750.00,
        "materials": ["Terracotta Clay", "Mineral Glaze"],
        "keywords": ["pottery", "planter", "terracotta", "blue-glaze", "handmade"],
    },
    {
        "category": "textiles",
        "title": {
            "en": "Handwoven Chanderi Silk Saree",
            "hi": "हथकरघा चंदेरी सिल्क साड़ी",
        },
        "description": {
            "en": "Lightweight pure silk and cotton weave adorned with traditional gold zari bootis, woven by generational artisans.",
            "hi": "पारंपरिक सुनहरी जरी बूटियों से सजी शुद्ध रेशम और सूती की बुनाई वाली प्रामाणिक हथकरघा साड़ी।",
        },
        "price": 2450.00,
        "materials": ["Pure Silk", "Fine Cotton", "Zari Thread"],
        "keywords": ["textiles", "saree", "chanderi", "silk", "handloom"],
    },
    {
        "category": "metalcraft",
        "title": {
            "en": "Dhokra Brass Bull Figurine",
            "hi": "ढोकरा पीतल नंदी बैल मूर्ति",
        },
        "description": {
            "en": "Cast using the ancient lost-wax technique dating back 4,000 years, depicting rustic tribal motifs.",
            "hi": "4,000 साल पुरानी लुप्त-मोम ढलाई तकनीक से हस्तनिर्मित पीतल की पारंपरिक जनजातीय बैल मूर्ति।",
        },
        "price": 1100.00,
        "materials": ["Recycled Brass", "Natural Wax"],
        "keywords": ["metalcraft", "dhokra", "brass", "sculpture", "tribal-art"],
    },
    {
        "category": "woodwork",
        "title": {
            "en": "Carved Sheesham Wood Spice Box",
            "hi": "नक्काशीदार शीशम की लकड़ी का मसाला डिब्बा",
        },
        "description": {
            "en": "Solid rosewood spice container with 7 compartments and glass lid, hand-carved with floral fretwork.",
            "hi": "फूलों की बारीक नक्काशी और कांच के ढक्कन वाला ठोस शीशम की लकड़ी का 7 खानों वाला मसाला डिब्बा।",
        },
        "price": 890.00,
        "materials": ["Sheesham Wood", "Natural Beeswax Polish", "Brass Latch"],
        "keywords": ["woodwork", "spice-box", "sheesham", "kitchen", "carved"],
    },
]

for prod in demo_products:
    payload = {
        "category": prod["category"],
        "title": prod["title"],
        "description": prod["description"],
        "price": prod["price"],
        "materials": prod["materials"],
        "keywords": prod["keywords"],
        "imageUri": staged_url,
        "images": [{"url": staged_url, "isPrimary": True, "displayOrder": 0}],
        "pricing": {
            "rawMaterialCost": round(prod["price"] * 0.45, 2),
            "recommendedPrice": prod["price"],
            "suggestedMin": round(prod["price"] * 0.85, 2),
            "suggestedMax": round(prod["price"] * 1.25, 2),
            "reasoning": "Fair artisan markup based on material cost and intricate handcrafting hours.",
        },
    }
    publish_res = client.post("/api/products", headers=artisan_headers, json=payload)
    publish_res.raise_for_status()
    prod_data = publish_res.json()["data"]
    print(f"  [OK] Published: '{prod['title']['en']}' (Rs. {prod['price']}) -> ID: {prod_data['id']}")

print("\n================================================================")
print("  DEMO DATA SEEDED SUCCESSFULLY!")
print("================================================================")
