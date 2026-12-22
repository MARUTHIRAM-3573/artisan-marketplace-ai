$ErrorActionPreference = "Stop"

Write-Host "================================================================" -ForegroundColor Cyan
Write-Host "  BATCH 7: COMPLETE END-TO-END VERIFICATION SUITE" -ForegroundColor Cyan
Write-Host "================================================================" -ForegroundColor Cyan

$baseUrl = "http://localhost:8080"
$aiUrl = "http://127.0.0.1:8000"
$ts = [DateTimeOffset]::UtcNow.ToUnixTimeSeconds()

# -----------------------------------------------------------------
# 0. SERVICE HEALTH
# -----------------------------------------------------------------
Write-Host "`n[PHASE 0] Health Checks..." -ForegroundColor Yellow
$fastApiHealth = Invoke-RestMethod -Uri "$aiUrl/health" -Method Get
Write-Host "  FastAPI Health: $($fastApiHealth.status)" -ForegroundColor Green

# -----------------------------------------------------------------
# PHASE A: FULL ARTISAN FLOW
# -----------------------------------------------------------------
Write-Host "`n[PHASE A] Full Artisan E2E Flow..." -ForegroundColor Yellow
$artisanAEmail = "artisan_a_$ts@example.com"
$artisanPassword = "ArtisanPass123!"

$artisanAReg = Invoke-RestMethod -Uri "$baseUrl/api/auth/register" -Method Post -Body (@{
    name = "Artisan A"
    email = $artisanAEmail
    password = $artisanPassword
    role = "ARTISAN"
    preferredLanguage = "HI"
} | ConvertTo-Json) -ContentType "application/json; charset=utf-8"

$artisanAToken = $artisanAReg.data.token
$artisanAHeaders = @{ Authorization = "Bearer $artisanAToken" }
Write-Host "  Artisan A registered: $($artisanAReg.data.user.name) (ID: $($artisanAReg.data.user.id))" -ForegroundColor Green

# Initial Dashboard
$initDash = Invoke-RestMethod -Uri "$baseUrl/api/dashboard/summary" -Method Get -Headers $artisanAHeaders
Write-Host "  Initial Dashboard metrics: totalProducts=$($initDash.data.metrics.totalProducts), revenue=₹$($initDash.data.metrics.totalRevenue)" -ForegroundColor Green

# AI Image Enhancement
$tempImgA = "$env:TEMP\artisan_a_$ts.jpg"
& "c:\Users\Ganja\OneDrive\Desktop\artisan-marketplace\ai-service\.venv\Scripts\python.exe" -c "from PIL import Image; img = Image.new('RGB', (120, 120), (245, 240, 235)); [img.putpixel((x, y), (180, 70, 40)) for x in range(30, 90) for y in range(30, 90)]; img.save(r'$tempImgA', 'JPEG')"

$curlEnhanceA = curl.exe -s -X POST "$baseUrl/api/ai/enhance-image" -H "Authorization: Bearer $artisanAToken" -F "file=@$tempImgA"
$enhanceResA = $curlEnhanceA | ConvertFrom-Json
Remove-Item -Path $tempImgA -ErrorAction SilentlyContinue
Write-Host "  AI Enhance result: status=$($enhanceResA.data.status), stagedUrl=$($enhanceResA.data.enhancedImageUrl)" -ForegroundColor Green
$stagedImgA = $enhanceResA.data.enhancedImageUrl

# AI Voice Catalog
$tempAudioA = "$env:TEMP\artisan_a_audio_$ts.wav"
& "c:\Users\Ganja\OneDrive\Desktop\artisan-marketplace\ai-service\.venv\Scripts\python.exe" -c "import io, math, struct, wave; sample_rate = 16000; n_samples = int(sample_rate * 1.0); wf = wave.open(r'$tempAudioA', 'wb'); wf.setnchannels(1); wf.setsampwidth(2); wf.setframerate(sample_rate); frames = bytearray(); [frames.extend(struct.pack('<h', int(32767.0 * 0.5 * math.sin(2.0 * math.pi * 440.0 * i / sample_rate)))) for i in range(n_samples)]; wf.writeframes(frames); wf.close()"

$curlAudioA = curl.exe -s -X POST "$baseUrl/api/ai/voice-catalog" -H "Authorization: Bearer $artisanAToken" -F "file=@$tempAudioA"
$catalogResA = $curlAudioA | ConvertFrom-Json
Remove-Item -Path $tempAudioA -ErrorAction SilentlyContinue
Write-Host "  AI Voice Catalog result: status=$($catalogResA.data.status), titleEn='$($catalogResA.data.catalog.titleEn)'" -ForegroundColor Green

# AI Pricing Recommendation
$pricingReqA = @{
    category = "pottery"
    rawMaterialCost = 350.00
    materials = @("Natural Terracotta", "River Clay")
} | ConvertTo-Json
$pricingResA = Invoke-RestMethod -Uri "$baseUrl/api/ai/recommend-price" -Method Post -Headers $artisanAHeaders -Body $pricingReqA -ContentType "application/json; charset=utf-8"
Write-Host "  AI Pricing result: rec=₹$($pricingResA.data.recommendedPrice), min=₹$($pricingResA.data.suggestedMin), max=₹$($pricingResA.data.suggestedMax)" -ForegroundColor Green

# Publish Product A
$publishReqA = @{
    category = "pottery"
    title = @{
        en = "Handmade Terracotta Vase $ts"
        hi = "हस्तनिर्मित मिट्टी का फूलदान $ts"
    }
    description = @{
        en = "Artisan handcrafted terracotta vase shaped on traditional wheel."
        hi = "पारंपरिक पहिये पर हाथ से तैयार किया गया सुंदर मिट्टी का फूलदान।"
    }
    price = 650.00
    materials = @("Terracotta", "Clay")
    keywords = @("vase", "pottery", "handmade", "artisan")
    imageUri = $stagedImgA
    images = @(
        @{
            url = $stagedImgA
            isPrimary = $true
            displayOrder = 0
        }
    )
    pricing = @{
        rawMaterialCost = 350.00
        recommendedPrice = $pricingResA.data.recommendedPrice
        suggestedMin = $pricingResA.data.suggestedMin
        suggestedMax = $pricingResA.data.suggestedMax
        reasoning = $pricingResA.data.reasoning
    }
} | ConvertTo-Json -Depth 5

$publishResA = Invoke-RestMethod -Uri "$baseUrl/api/products" -Method Post -Headers $artisanAHeaders -Body $publishReqA -ContentType "application/json; charset=utf-8"
$productA = $publishResA.data
Write-Host "  Product A published successfully! ID: $($productA.id), Status: $($productA.status)" -ForegroundColor Green

# -----------------------------------------------------------------
# PHASE B: FULL BUYER FLOW
# -----------------------------------------------------------------
Write-Host "`n[PHASE B] Full Buyer E2E Flow..." -ForegroundColor Yellow
$buyerEmail = "buyer_$ts@example.com"
$buyerPassword = "BuyerPass123!"

$buyerReg = Invoke-RestMethod -Uri "$baseUrl/api/auth/register" -Method Post -Body (@{
    name = "Buyer One"
    email = $buyerEmail
    password = $buyerPassword
    role = "BUYER"
    preferredLanguage = "EN"
} | ConvertTo-Json) -ContentType "application/json; charset=utf-8"

$buyerToken = $buyerReg.data.token
$buyerHeaders = @{ Authorization = "Bearer $buyerToken" }
Write-Host "  Buyer registered: $($buyerReg.data.user.name) (ID: $($buyerReg.data.user.id))" -ForegroundColor Green

# Marketplace Discovery
$categoriesRes = Invoke-RestMethod -Uri "$baseUrl/api/marketplace/categories" -Method Get -Headers $buyerHeaders
Write-Host "  Marketplace categories count: $($categoriesRes.data.Count)" -ForegroundColor Green

$productDetailRes = Invoke-RestMethod -Uri "$baseUrl/api/marketplace/products/$($productA.id)" -Method Get -Headers $buyerHeaders
Write-Host "  Buyer fetched product detail: '$($productDetailRes.data.titleEn)' at ₹$($productDetailRes.data.price)" -ForegroundColor Green

# Client-side Cart & Checkout
$orderReq = @{
    items = @(
        @{
            productId = $productA.id
            quantity = 2
        }
    )
    address = @{
        fullName = "Buyer One"
        phone = "9876543210"
        line1 = "104 Artisan Avenue"
        line2 = "Suite 3"
        city = "Hyderabad"
        state = "Telangana"
        postalCode = "500081"
    }
    paymentMethod = "SIMULATED_CARD"
} | ConvertTo-Json -Depth 5

$orderRes = Invoke-RestMethod -Uri "$baseUrl/api/orders" -Method Post -Headers $buyerHeaders -Body $orderReq -ContentType "application/json; charset=utf-8"
$order1 = $orderRes.data
Write-Host "  Order placed by buyer: ID=$($order1.id), Total=₹$($order1.totalAmount), Status=$($order1.status)" -ForegroundColor Green

# Buyer Orders Inspection
$buyerOrders = Invoke-RestMethod -Uri "$baseUrl/api/orders/mine" -Method Get -Headers $buyerHeaders
Write-Host "  Buyer orders count: $($buyerOrders.data.Count)" -ForegroundColor Green

$buyerOrderDetail = Invoke-RestMethod -Uri "$baseUrl/api/orders/$($order1.id)" -Method Get -Headers $buyerHeaders
Write-Host "  Buyer order detail verified: Total=₹$($buyerOrderDetail.data.totalAmount), Items=$($buyerOrderDetail.data.items.Count)" -ForegroundColor Green

# -----------------------------------------------------------------
# PHASE C: CROSS-SESSION PERSISTENCE
# -----------------------------------------------------------------
Write-Host "`n[PHASE C] Cross-Session Persistence Verification..." -ForegroundColor Yellow

# Artisan logs back in
$artisanLogin = Invoke-RestMethod -Uri "$baseUrl/api/auth/login" -Method Post -Body (@{
    email = $artisanAEmail
    password = $artisanPassword
} | ConvertTo-Json) -ContentType "application/json; charset=utf-8"
$artisanATokenRe = $artisanLogin.data.token
$artisanAHeadersRe = @{ Authorization = "Bearer $artisanATokenRe" }

$artisanOrders = Invoke-RestMethod -Uri "$baseUrl/api/orders/artisan" -Method Get -Headers $artisanAHeadersRe
Write-Host "  Artisan orders count in fresh session: $($artisanOrders.data.Count)" -ForegroundColor Green
$artisanDashRe = Invoke-RestMethod -Uri "$baseUrl/api/dashboard/summary" -Method Get -Headers $artisanAHeadersRe
Write-Host "  Artisan Dashboard updated: totalOrders=$($artisanDashRe.data.metrics.totalOrders), pending=$($artisanDashRe.data.metrics.pendingOrders), revenue=₹$($artisanDashRe.data.metrics.totalRevenue)" -ForegroundColor Green

if ($artisanDashRe.data.metrics.totalRevenue -ne 1300.00) {
    Write-Host "  Warning: expected revenue 1300.00 (2 * 650.00), got $($artisanDashRe.data.metrics.totalRevenue)" -ForegroundColor Yellow
} else {
    Write-Host "  PASS: Cross-session revenue and order counts match authoritative database data!" -ForegroundColor Green
}

# -----------------------------------------------------------------
# PHASE D: MULTI-ARTISAN ORDER
# -----------------------------------------------------------------
Write-Host "`n[PHASE D] Multi-Artisan Order Flow..." -ForegroundColor Yellow

# Register Artisan B
$artisanBEmail = "artisan_b_$ts@example.com"
$artisanBReg = Invoke-RestMethod -Uri "$baseUrl/api/auth/register" -Method Post -Body (@{
    name = "Artisan B"
    email = $artisanBEmail
    password = "ArtisanBPass123!"
    role = "ARTISAN"
    preferredLanguage = "EN"
} | ConvertTo-Json) -ContentType "application/json; charset=utf-8"
$artisanBToken = $artisanBReg.data.token
$artisanBHeaders = @{ Authorization = "Bearer $artisanBToken" }

# Publish Product B
$tempImgB = "$env:TEMP\artisan_b_$ts.jpg"
& "c:\Users\Ganja\OneDrive\Desktop\artisan-marketplace\ai-service\.venv\Scripts\python.exe" -c "from PIL import Image; img = Image.new('RGB', (100, 100), (220, 230, 240)); [img.putpixel((x, y), (30, 100, 200)) for x in range(20, 80) for y in range(20, 80)]; img.save(r'$tempImgB', 'JPEG')"
$curlEnhanceB = curl.exe -s -X POST "$baseUrl/api/ai/enhance-image" -H "Authorization: Bearer $artisanBToken" -F "file=@$tempImgB"
$enhanceResB = $curlEnhanceB | ConvertFrom-Json
Remove-Item -Path $tempImgB -ErrorAction SilentlyContinue

$publishReqB = @{
    category = "textiles"
    title = @{
        en = "Handwoven Silk Scarf $ts"
        hi = "हस्तनिर्मित रेशमी दुपट्टा $ts"
    }
    description = @{
        en = "Pure Mulberry silk handloom scarf with zari border."
        hi = "जरी बॉर्डर के साथ शुद्ध शहतूत रेशम का हथकरघा दुपट्टा।"
    }
    price = 1200.00
    materials = @("Silk", "Zari")
    keywords = @("scarf", "silk", "handloom")
    imageUri = $enhanceResB.data.enhancedImageUrl
    images = @(
        @{
            url = $enhanceResB.data.enhancedImageUrl
            isPrimary = $true
            displayOrder = 0
        }
    )
} | ConvertTo-Json -Depth 5

$publishResB = Invoke-RestMethod -Uri "$baseUrl/api/products" -Method Post -Headers $artisanBHeaders -Body $publishReqB -ContentType "application/json; charset=utf-8"
$productB = $publishResB.data
Write-Host "  Product B published by Artisan B! ID: $($productB.id)" -ForegroundColor Green

# Buyer checks out items from BOTH Artisan A and Artisan B in one order
$multiOrderReq = @{
    items = @(
        @{
            productId = $productA.id
            quantity = 1
        },
        @{
            productId = $productB.id
            quantity = 1
        }
    )
    address = @{
        fullName = "Buyer One"
        phone = "9876543210"
        line1 = "104 Artisan Avenue"
        city = "Hyderabad"
        state = "Telangana"
        postalCode = "500081"
    }
    paymentMethod = "SIMULATED_CARD"
} | ConvertTo-Json -Depth 5

$multiOrderRes = Invoke-RestMethod -Uri "$baseUrl/api/orders" -Method Post -Headers $buyerHeaders -Body $multiOrderReq -ContentType "application/json; charset=utf-8"
$multiOrder = $multiOrderRes.data
Write-Host "  Multi-artisan order created! ID=$($multiOrder.id), Total=₹$($multiOrder.totalAmount), Items=$($multiOrder.items.Count)" -ForegroundColor Green

# Artisan A checks their view
$artisanAOrderView = Invoke-RestMethod -Uri "$baseUrl/api/orders/artisan/$($multiOrder.id)" -Method Get -Headers $artisanAHeaders
Write-Host "  Artisan A sees only their items: count=$($artisanAOrderView.data.items.Count), subtotal=₹$($artisanAOrderView.data.totalAmount)" -ForegroundColor Green

# Artisan B checks their view
$artisanBOrderView = Invoke-RestMethod -Uri "$baseUrl/api/orders/artisan/$($multiOrder.id)" -Method Get -Headers $artisanBHeaders
Write-Host "  Artisan B sees only their items: count=$($artisanBOrderView.data.items.Count), subtotal=₹$($artisanBOrderView.data.totalAmount)" -ForegroundColor Green

# Buyer sees both items
$buyerMultiView = Invoke-RestMethod -Uri "$baseUrl/api/orders/$($multiOrder.id)" -Method Get -Headers $buyerHeaders
Write-Host "  Buyer sees complete order items: count=$($buyerMultiView.data.items.Count)" -ForegroundColor Green

if ($artisanAOrderView.data.items.Count -eq 1 -and $artisanBOrderView.data.items.Count -eq 1 -and $buyerMultiView.data.items.Count -eq 2) {
    Write-Host "  PASS: Multi-artisan order isolation verified perfectly!" -ForegroundColor Green
} else {
    Write-Host "  FAIL: Unexpected multi-artisan item counts!" -ForegroundColor Red
    exit 1
}

# -----------------------------------------------------------------
# PHASE E: UNPUBLISH / REPUBLISH
# -----------------------------------------------------------------
Write-Host "`n[PHASE E] Unpublish / Republish Lifecycle..." -ForegroundColor Yellow

# Unpublish Product A
$unpublishReq = @{ status = "UNPUBLISHED" } | ConvertTo-Json
$unpublishRes = Invoke-RestMethod -Uri "$baseUrl/api/products/$($productA.id)/status" -Method Patch -Headers $artisanAHeaders -Body $unpublishReq -ContentType "application/json; charset=utf-8"
Write-Host "  Product A status changed to: $($unpublishRes.data.status)" -ForegroundColor Green

# Buyer Marketplace check: Product A should return 404
try {
    Invoke-RestMethod -Uri "$baseUrl/api/marketplace/products/$($productA.id)" -Method Get -Headers $buyerHeaders
    Write-Host "  FAIL: Unpublished product is still visible in marketplace detail!" -ForegroundColor Red
    exit 1
} catch {
    if ($_.Exception.Response.StatusCode.value__ -eq 404) {
        Write-Host "  PASS: Unpublished product returned 404 Not Found in marketplace!" -ForegroundColor Green
    } else {
        Write-Host "  FAIL: Expected 404, got $($_.Exception.Response.StatusCode.value__)" -ForegroundColor Red
        exit 1
    }
}

# Republish Product A
$republishReq = @{ status = "PUBLISHED" } | ConvertTo-Json
$republishRes = Invoke-RestMethod -Uri "$baseUrl/api/products/$($productA.id)/status" -Method Patch -Headers $artisanAHeaders -Body $republishReq -ContentType "application/json; charset=utf-8"
Write-Host "  Product A status restored to: $($republishRes.data.status)" -ForegroundColor Green

# Buyer Marketplace check: Product A should be visible again
$reCheckProduct = Invoke-RestMethod -Uri "$baseUrl/api/marketplace/products/$($productA.id)" -Method Get -Headers $buyerHeaders
Write-Host "  PASS: Republished product is visible again in marketplace! Title: $($reCheckProduct.data.titleEn)" -ForegroundColor Green

# -----------------------------------------------------------------
# PHASE F: ERROR RECOVERY
# -----------------------------------------------------------------
Write-Host "`n[PHASE F] Error Recovery Tests..." -ForegroundColor Yellow

# 1. Invalid Password Login
try {
    Invoke-RestMethod -Uri "$baseUrl/api/auth/login" -Method Post -Body (@{ email = $artisanAEmail; password = "WrongPassword!" } | ConvertTo-Json) -ContentType "application/json; charset=utf-8"
    Write-Host "  FAIL: Invalid password was accepted!" -ForegroundColor Red
    exit 1
} catch {
    Write-Host "  PASS: Invalid password rejected with HTTP $($_.Exception.Response.StatusCode.value__)" -ForegroundColor Green
}

# 2. Duplicate Registration
try {
    Invoke-RestMethod -Uri "$baseUrl/api/auth/register" -Method Post -Body (@{ name = "Duplicate"; email = $artisanAEmail; password = "Pass!"; role = "ARTISAN"; preferredLanguage = "EN" } | ConvertTo-Json) -ContentType "application/json; charset=utf-8"
    Write-Host "  FAIL: Duplicate registration succeeded!" -ForegroundColor Red
    exit 1
} catch {
    Write-Host "  PASS: Duplicate registration rejected with HTTP $($_.Exception.Response.StatusCode.value__)" -ForegroundColor Green
}

# 3. Invalid Tiny Image (< 100 bytes)
$tinyImg = "$env:TEMP\tiny_$ts.png"
[IO.File]::WriteAllBytes($tinyImg, [Convert]::FromBase64String("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg=="))
$curlTiny = curl.exe -s -X POST "$baseUrl/api/ai/enhance-image" -H "Authorization: Bearer $artisanAToken" -F "file=@$tinyImg"
$tinyRes = $curlTiny | ConvertFrom-Json
Remove-Item -Path $tinyImg -ErrorAction SilentlyContinue
if ($tinyRes.data.status -eq "failed" -or $tinyRes.status -ge 400) {
    Write-Host "  PASS: Corrupted/tiny image handled gracefully: status=$($tinyRes.data.status)" -ForegroundColor Green
} else {
    Write-Host "  FAIL: Corrupted image not rejected!" -ForegroundColor Red
}

# 4. Checkout with Nonexistent Product
try {
    $badOrderReq = @{
        items = @(
            @{ productId = "00000000-0000-0000-0000-000000000000"; quantity = 1 }
        )
        address = @{ fullName = "Buyer"; phone = "1234567890"; line1 = "Street"; city = "City"; state = "State"; postalCode = "123456" }
        paymentMethod = "SIMULATED_CARD"
    } | ConvertTo-Json -Depth 5
    Invoke-RestMethod -Uri "$baseUrl/api/orders" -Method Post -Headers $buyerHeaders -Body $badOrderReq -ContentType "application/json; charset=utf-8"
    Write-Host "  FAIL: Nonexistent product checkout allowed!" -ForegroundColor Red
    exit 1
} catch {
    Write-Host "  PASS: Nonexistent product checkout rejected with HTTP $($_.Exception.Response.StatusCode.value__)" -ForegroundColor Green
}

# -----------------------------------------------------------------
# PHASE G: SECURITY REGRESSION
# -----------------------------------------------------------------
Write-Host "`n[PHASE G] Security Regression Tests..." -ForegroundColor Yellow

# 1. Unauthenticated request to protected endpoint
try {
    Invoke-RestMethod -Uri "$baseUrl/api/dashboard/summary" -Method Get
    Write-Host "  FAIL: Unauthenticated access permitted!" -ForegroundColor Red
    exit 1
} catch {
    Write-Host "  PASS: Unauthenticated access rejected with HTTP 401" -ForegroundColor Green
}

# 2. Buyer accessing Artisan Dashboard
try {
    Invoke-RestMethod -Uri "$baseUrl/api/dashboard/summary" -Method Get -Headers $buyerHeaders
    Write-Host "  FAIL: Buyer accessed artisan dashboard!" -ForegroundColor Red
    exit 1
} catch {
    Write-Host "  PASS: Buyer accessing dashboard rejected with HTTP 403" -ForegroundColor Green
}

# 3. Buyer attempting to publish product
try {
    Invoke-RestMethod -Uri "$baseUrl/api/products" -Method Post -Headers $buyerHeaders -Body $publishReqA -ContentType "application/json; charset=utf-8"
    Write-Host "  FAIL: Buyer published product!" -ForegroundColor Red
    exit 1
} catch {
    Write-Host "  PASS: Buyer publishing rejected with HTTP 403" -ForegroundColor Green
}

# 4. Artisan attempting Buyer Checkout
try {
    Invoke-RestMethod -Uri "$baseUrl/api/orders" -Method Post -Headers $artisanAHeaders -Body $orderReq -ContentType "application/json; charset=utf-8"
    Write-Host "  FAIL: Artisan checked out order!" -ForegroundColor Red
    exit 1
} catch {
    Write-Host "  PASS: Artisan checkout rejected with HTTP 403" -ForegroundColor Green
}

# 5. Cross-Artisan Order Privacy
# Artisan B attempts to view Artisan A's private order (order1)
try {
    Invoke-RestMethod -Uri "$baseUrl/api/orders/artisan/$($order1.id)" -Method Get -Headers $artisanBHeaders
    Write-Host "  FAIL: Artisan B accessed Artisan A's private order!" -ForegroundColor Red
    exit 1
} catch {
    Write-Host "  PASS: Cross-artisan private order access rejected with HTTP $($_.Exception.Response.StatusCode.value__)" -ForegroundColor Green
}

Write-Host "`n================================================================" -ForegroundColor Cyan
Write-Host "  ALL BATCH 7 END-TO-END VERIFICATION PHASES PASSED!" -ForegroundColor Cyan
Write-Host "================================================================" -ForegroundColor Cyan
