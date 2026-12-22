import re
from typing import Dict, List, Tuple
from app.schemas import CatalogFields


CRAFT_CATEGORIES: Dict[str, Dict] = {
    "textiles": {
        "patterns": ["saree", "silk", "shawl", "cloth", "fabric", "cotton", "weaving", "handwoven", "chanderi", "dupatta", "stole", "khadi"],
        "default_title_en": "Handwoven Traditional Textile",
        "default_title_hi": "हथकरघा पारंपरिक वस्त्र",
        "materials": ["Pure Silk", "Organic Cotton", "Zari"],
        "keywords": ["handwoven", "heritage", "sustainable", "artisan", "traditional", "indian-craft"],
        "desc_en": "Meticulously handwoven on traditional looms by master artisans, showcasing centuries-old regional weaving techniques.",
        "desc_hi": "पारंपरिक करघों पर कुशल बुनकरों द्वारा बुना गया उत्कृष्ट वस्त्र, जो पीढ़ियों पुरानी कला को प्रदर्शित करता है।"
    },
    "pottery": {
        "patterns": ["pottery", "vase", "clay", "terracotta", "pot", "cup", "ceramic", "glazed", "earthen", "bowl"],
        "default_title_en": "Handcrafted Glazed Terracotta Pottery",
        "default_title_hi": "हस्तनिर्मित ग्लेज्ड टेराकोटा पॉटरी",
        "materials": ["Natural Clay", "Natural Glaze", "Terracotta"],
        "keywords": ["handcrafted", "terracotta", "eco-friendly", "studio-pottery", "traditional"],
        "desc_en": "Wheel-thrown and kiln-fired by skilled artisans using locally sourced natural clay and eco-friendly glazes.",
        "desc_hi": "स्थानीय मिट्टी और प्राकृतिक रंगों से चाक पर तैयार और भट्टी में पकाई गई सुंदर टेराकोटा कलाकृति।"
    },
    "woodwork": {
        "patterns": ["wood", "wooden", "box", "sheesham", "carving", "carved", "teak", "keepsake", "tray", "tableware"],
        "default_title_en": "Hand-Carved Sheesham Wood Artifact",
        "default_title_hi": "नक्काशीदार शीशम लकड़ी की हस्तकला",
        "materials": ["Sheesham Wood", "Natural Oil Polish", "Brass Inlay"],
        "keywords": ["handcarved", "solid-wood", "artisan-made", "durable", "heritage-decor"],
        "desc_en": "Hand-carved from seasoned solid hardwood with intricate motifs, finished with natural non-toxic wood polish.",
        "desc_hi": "मजबूत शीशम की लकड़ी पर बारीक नक्काशी और प्राकृतिक पॉलिश से तैयार की गई टिकाऊ और कलात्मक वस्तु।"
    },
    "metalcraft": {
        "patterns": ["brass", "bell metal", "bronze", "copper", "dhokra", "metal", "statue", "figurine", "sculpture", "cast"],
        "default_title_en": "Handcrafted Dhokra Bell Metal Figurine",
        "default_title_hi": "हस्तनिर्मित ढोकरा पीतल धातु मूर्ति",
        "materials": ["Bell Metal", "Brass", "Beeswax Mold"],
        "keywords": ["dhokra", "lost-wax-casting", "tribal-craft", "antique-finish", "collectible"],
        "desc_en": "Cast using the ancient lost-wax technique by indigenous tribal metal-smiths, presenting timeless rustic elegance.",
        "desc_hi": "प्राचीन लॉस्ट-वैक्स तकनीक से आदिवासी धातु शिल्पकारों द्वारा ढाली गई अनूठी और दुर्लभ कलाकृति।"
    },
    "jewelry": {
        "patterns": ["necklace", "earring", "bracelet", "jewelry", "jewellery", "beads", "tribal", "filigree", "silver", "pendant"],
        "default_title_en": "Artisanal Handcrafted Tribal Jewelry",
        "default_title_hi": "हस्तनिर्मित पारंपरिक आभूषण",
        "materials": ["Oxidized Metal", "Glass Beads", "Cotton Thread"],
        "keywords": ["handcrafted", "tribal-jewelry", "ethnic", "statement-piece", "sustainable"],
        "desc_en": "Lovingly hand-assembled using indigenous crafting methods and rustic accents for a distinct ethnic elegance.",
        "desc_hi": "पारंपरिक आदिवासी शैली और हस्तकला से सजाया गया आकर्षक व विशिष्ट आभूषण।"
    },
    "painting": {
        "patterns": ["painting", "madhubani", "canvas", "art", "folk", "warli", "pattachitra", "tanjore", "brush", "handmade paper"],
        "default_title_en": "Traditional Folk Painting on Handmade Canvas",
        "default_title_hi": "हस्तनिर्मित लोक चित्रकला",
        "materials": ["Natural Pigments", "Handmade Paper", "Bamboo Pen"],
        "keywords": ["folk-art", "traditional-painting", "natural-colors", "wall-art", "handpainted"],
        "desc_en": "Hand-painted with natural mineral and plant pigments, portraying rich mythological and nature folklore.",
        "desc_hi": "प्राकृतिक रंगों और पारंपरिक विधियों से हाथ से चित्रित सुंदर सांस्कृतिक लोक चित्रकला।"
    },
}

KNOWN_MATERIALS_MAP = {
    "silk": "Pure Silk",
    "chanderi": "Chanderi Silk",
    "cotton": "Organic Cotton",
    "wool": "Pashmina Wool",
    "brass": "Solid Brass",
    "bell metal": "Bell Metal",
    "copper": "Pure Copper",
    "clay": "Natural Clay",
    "terracotta": "Terracotta",
    "sheesham": "Sheesham Wood",
    "wood": "Solid Wood",
    "teak": "Teak Wood",
    "beads": "Handmade Beads",
    "silver": "Silver Plating",
    "jute": "Natural Jute",
}

TRANSLATION_MAP_EN_HI = {
    "silk": "सिल्क",
    "saree": "साड़ी",
    "pottery": "टेराकोटा पॉटरी",
    "vase": "फूलदान",
    "cup": "कप",
    "wood": "लकड़ी",
    "box": "डिब्बा",
    "sheesham": "शीशम",
    "brass": "पीतल",
    "figurine": "मूर्ति",
    "elephant": "हाथी",
    "shawl": "शॉल",
    "handwoven": "हथकरघा",
    "handcrafted": "हस्तनिर्मित",
}


def generate_bilingual_catalog(spoken_text: str) -> CatalogFields:
    """
    Transforms spoken craft description into structured English and Hindi catalog fields.
    """
    text = (spoken_text or "").strip()
    text_lower = text.lower()

    # 1. Identify category
    detected_cat = "textiles"
    highest_score = 0

    for cat_id, cfg in CRAFT_CATEGORIES.items():
        score = sum(1 for pat in cfg["patterns"] if pat in text_lower)
        if score > highest_score:
            highest_score = score
            detected_cat = cat_id

    cat_cfg = CRAFT_CATEGORIES[detected_cat]

    # 2. Extract detected materials
    materials = list(cat_cfg["materials"])
    for key, formal_name in KNOWN_MATERIALS_MAP.items():
        if key in text_lower and formal_name not in materials:
            materials.append(formal_name)

    # 3. Extract keywords
    keywords = list(cat_cfg["keywords"])
    if "pure" in text_lower:
        keywords.append("pure-material")
    if "natural" in text_lower or "organic" in text_lower:
        keywords.append("eco-friendly")
    if "antique" in text_lower:
        keywords.append("antique-finish")

    # 4. Generate Titles
    # Extract salient nouns from spoken text if present, otherwise use category defaults
    title_words = []
    for word in ["chanderi", "silk", "saree", "terracotta", "vase", "sheesham", "box", "dhokra", "brass", "elephant", "shawl", "painting"]:
        if word in text_lower:
            title_words.append(word.title())

    if title_words:
        salient_noun = " ".join(dict.fromkeys(title_words))
        title_en = f"Handcrafted {salient_noun}"
        
        # Build Hindi title from translation map
        hi_tokens = ["हस्तनिर्मित"]
        for w in title_words:
            hi_tokens.append(TRANSLATION_MAP_EN_HI.get(w.lower(), w))
        title_hi = " ".join(hi_tokens)
    else:
        title_en = cat_cfg["default_title_en"]
        title_hi = cat_cfg["default_title_hi"]

    # 5. Generate Descriptions
    if text and len(text) > 15:
        # Include artisan's spoken context
        cleaned_transcript = re.sub(r"\s+", " ", text).strip()
        description_en = f"{cat_cfg['desc_en']} Artisan Note: \"{cleaned_transcript}\""
        description_hi = f"{cat_cfg['desc_hi']} कारीगर विवरण: \"{cleaned_transcript}\""
    else:
        description_en = cat_cfg["desc_en"]
        description_hi = cat_cfg["desc_hi"]

    return CatalogFields(
        title_en=title_en,
        title_hi=title_hi,
        description_en=description_en,
        description_hi=description_hi,
        category=detected_cat,
        materials=materials[:5],
        keywords=keywords[:8],
    )
