from typing import List, Optional
from pydantic import BaseModel, Field, field_validator


class HealthResponse(BaseModel):
    status: str = "ok"


class PricingRequest(BaseModel):
    raw_material_cost: float = Field(..., description="Raw material cost in INR")
    category: str = Field(..., min_length=1, description="Category name or identifier")
    materials: List[str] = Field(default_factory=list, description="List of materials used")
    keywords: List[str] = Field(default_factory=list, description="List of descriptive keywords")

    @field_validator("raw_material_cost")
    @classmethod
    def validate_positive_cost(cls, v: float) -> float:
        if v <= 0:
            raise ValueError("raw_material_cost must be greater than zero")
        return v


class PricingResponse(BaseModel):
    status: str = "done"
    suggested_min: Optional[float] = None
    suggested_max: Optional[float] = None
    recommended_price: Optional[float] = None
    reasoning: Optional[str] = None
    error: Optional[str] = None


class ImageEnhancementResponse(BaseModel):
    status: str = "done"
    enhanced_image: Optional[str] = None
    error: Optional[str] = None


class CatalogFields(BaseModel):
    title_en: str
    title_hi: str
    description_en: str
    description_hi: str
    category: str
    materials: List[str] = Field(default_factory=list)
    keywords: List[str] = Field(default_factory=list)


class VoiceCatalogResponse(BaseModel):
    status: str = "done"
    recognized_text: Optional[str] = None
    catalog: Optional[CatalogFields] = None
    error: Optional[str] = None
