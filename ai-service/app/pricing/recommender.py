import math
from typing import List, Tuple
from app.schemas import PricingResponse


# Category labor and craftsmanship benchmarks (in INR and markup multiplier)
CATEGORY_FACTORS = {
    "textiles": {"markup": 1.45, "base_labor": 400.0, "name": "Textiles & Weaving"},
    "pottery": {"markup": 1.35, "base_labor": 250.0, "name": "Pottery & Terracotta"},
    "woodwork": {"markup": 1.50, "base_labor": 450.0, "name": "Woodcraft & Carving"},
    "metalcraft": {"markup": 1.60, "base_labor": 550.0, "name": "Metalcraft & Bell Metal"},
    "jewelry": {"markup": 1.65, "base_labor": 600.0, "name": "Tribal & Beaded Jewelry"},
    "painting": {"markup": 1.50, "base_labor": 500.0, "name": "Traditional Painting & Folk Art"},
}

PREMIUM_MATERIALS = {"silk", "brass", "copper", "silver", "bronze", "sheesham", "teak", "bell metal", "terracotta"}
COMPLEXITY_KEYWORDS = {"handwoven", "carved", "handcrafted", "embroidered", "dhokra", "inlaid", "filigree", "chanderi"}


def calculate_recommended_price(
    raw_material_cost: float,
    category: str,
    materials: List[str],
    keywords: List[str],
) -> PricingResponse:
    """
    Deterministic rule-based price recommender based on:
    recommended_price = (raw_material_cost * material_markup) + artisan_labor + craft_bonus
    """
    if raw_material_cost <= 0:
        return PricingResponse(
            status="failed",
            error="raw_material_cost must be greater than zero",
        )

    cat_key = category.strip().lower()
    cat_cfg = CATEGORY_FACTORS.get(cat_key, {"markup": 1.40, "base_labor": 350.0, "name": category.title()})

    markup_factor = cat_cfg["markup"]
    base_labor = cat_cfg["base_labor"]

    # Check for premium materials
    mat_lower = [m.lower().strip() for m in materials]
    premium_count = sum(1 for m in mat_lower if any(pm in m for pm in PREMIUM_MATERIALS))
    if premium_count > 0:
        markup_factor += min(0.15, premium_count * 0.05)

    # Check for craftsmanship complexity in keywords
    kw_lower = [k.lower().strip() for k in keywords]
    complexity_hits = sum(1 for k in kw_lower if any(ck in k for ck in COMPLEXITY_KEYWORDS))
    complexity_bonus = min(300.0, complexity_hits * 75.0)

    # Calculate components
    material_share = raw_material_cost * markup_factor
    total_labor = base_labor + complexity_bonus
    raw_recommended = material_share + total_labor

    # Round to clean retail increments (nearest 10 or 50)
    recommended_price = float(int(math.ceil(raw_recommended / 10.0) * 10))
    suggested_min = float(int(math.floor((recommended_price * 0.85) / 10.0) * 10))
    suggested_max = float(int(math.ceil((recommended_price * 1.25) / 10.0) * 10))

    reasoning = (
        f"Calculated for {cat_cfg['name']} with material markup factor of {markup_factor:.2f}x "
        f"(₹{raw_material_cost:.0f} raw materials → ₹{material_share:.0f}), "
        f"plus estimated artisan labor of ₹{base_labor:.0f}"
        + (f" and intricate craftsmanship adjustment of +₹{complexity_bonus:.0f}" if complexity_bonus > 0 else "")
        + f". Gives a fair artisan return between ₹{suggested_min:.0f} and ₹{suggested_max:.0f}."
    )

    return PricingResponse(
        status="done",
        suggested_min=suggested_min,
        suggested_max=suggested_max,
        recommended_price=recommended_price,
        reasoning=reasoning,
    )
