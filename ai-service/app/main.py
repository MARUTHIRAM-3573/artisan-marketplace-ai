import logging
from contextlib import asynccontextmanager
from fastapi import FastAPI, File, HTTPException, UploadFile, status
from fastapi.middleware.cors import CORSMiddleware

from app.config import settings
from app.image_enhancement.enhancer import enhance_product_image, get_rembg_session
from app.pricing.recommender import calculate_recommended_price
from app.schemas import (
    HealthResponse,
    ImageEnhancementResponse,
    PricingRequest,
    PricingResponse,
    VoiceCatalogResponse,
)
from app.voice_catalog.catalog_generator import generate_bilingual_catalog
from app.voice_catalog.transcriber import transcribe_audio

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s [%(levelname)s] %(name)s: %(message)s",
)
logger = logging.getLogger("ai_service")


@asynccontextmanager
async def lifespan(app: FastAPI):
    # Startup: warm up rembg session
    logger.info("FastAPI AI Service starting up...")
    try:
        get_rembg_session()
        logger.info("rembg session initialized successfully.")
    except Exception as e:
        logger.warning(f"Could not pre-warm rembg session: {e}")
    yield
    logger.info("FastAPI AI Service shutting down.")


app = FastAPI(
    title="Artisan Marketplace AI Service",
    version="1.0.0",
    description="Synchronous AI Microservice for Image Enhancement, Voice Cataloging, and Pricing",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/health", response_model=HealthResponse, tags=["Health"])
def health_check():
    """Liveness check for Spring Boot client and container health monitoring."""
    return HealthResponse(status="ok")


@app.post("/recommend-price", response_model=PricingResponse, tags=["Pricing"])
def recommend_price(request: PricingRequest):
    """
    Deterministic rule-based price recommendation for artisan products.
    Calculates fair price, min/max range, and transparent breakdown.
    """
    try:
        return calculate_recommended_price(
            raw_material_cost=request.raw_material_cost,
            category=request.category,
            materials=request.materials,
            keywords=request.keywords,
        )
    except Exception as e:
        logger.error(f"Error in recommend_price: {e}", exc_info=True)
        return PricingResponse(
            status="failed",
            error=str(e),
        )


ALLOWED_IMAGE_TYPES = {"image/jpeg", "image/png", "image/jpg", "image/webp"}


@app.post("/enhance-image", response_model=ImageEnhancementResponse, tags=["Image"])
async def enhance_image(file: UploadFile = File(...)):
    """
    Enhance product photo: background removal, contrast normalization, e-commerce studio centering.
    """
    if file.content_type and file.content_type.lower() not in ALLOWED_IMAGE_TYPES:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Unsupported image type: {file.content_type}. Must be JPG or PNG.",
        )

    try:
        content = await file.read()
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Could not read uploaded image file: {str(e)}",
        )

    max_bytes = settings.MAX_IMAGE_SIZE_MB * 1024 * 1024
    if len(content) > max_bytes:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Image exceeds maximum allowable size of {settings.MAX_IMAGE_SIZE_MB}MB",
        )

    if len(content) < 100:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Uploaded file is empty or corrupted",
        )

    try:
        enhanced_data = enhance_product_image(content)
        return ImageEnhancementResponse(
            status="done",
            enhanced_image=enhanced_data,
        )
    except ValueError as ve:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(ve),
        )
    except Exception as e:
        logger.error(f"Image enhancement error: {e}", exc_info=True)
        return ImageEnhancementResponse(
            status="failed",
            error=f"Image processing error: {str(e)}",
        )


ALLOWED_AUDIO_TYPES = {
    "audio/wav", "audio/x-wav", "audio/wave",
    "audio/mpeg", "audio/mp3",
    "audio/m4a", "audio/mp4", "audio/x-m4a",
    "audio/ogg", "audio/webm", "application/octet-stream"
}


@app.post("/transcribe-catalog", response_model=VoiceCatalogResponse, tags=["Voice"])
async def transcribe_catalog(file: UploadFile = File(...)):
    """
    Transcribe spoken voice recording with Whisper and generate structured bilingual catalog data.
    """
    try:
        content = await file.read()
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Could not read uploaded audio file: {str(e)}",
        )

    max_bytes = settings.MAX_AUDIO_SIZE_MB * 1024 * 1024
    if len(content) > max_bytes:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Audio exceeds maximum allowable size of {settings.MAX_AUDIO_SIZE_MB}MB",
        )

    if len(content) < 100:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Uploaded audio file is empty or corrupted",
        )

    # Determine extension
    filename = (file.filename or "audio.wav").lower()
    ext = ".wav"
    for candidate in [".mp3", ".m4a", ".wav", ".ogg", ".webm"]:
        if filename.endswith(candidate):
            ext = candidate
            break

    try:
        recognized_text = transcribe_audio(content, file_ext=ext)
        if not recognized_text:
            recognized_text = "Handcrafted artisan product described by voice."

        catalog = generate_bilingual_catalog(recognized_text)
        return VoiceCatalogResponse(
            status="done",
            recognized_text=recognized_text,
            catalog=catalog,
        )
    except ValueError as ve:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(ve),
        )
    except Exception as e:
        logger.error(f"Voice catalog processing error: {e}", exc_info=True)
        return VoiceCatalogResponse(
            status="failed",
            error=f"Voice processing error: {str(e)}",
        )
