from fastapi.testclient import TestClient
from app.main import app

client = TestClient(app)


def test_recommend_price_happy_path():
    payload = {
        "raw_material_cost": 500.0,
        "category": "textiles",
        "materials": ["Pure Silk", "Zari"],
        "keywords": ["handwoven", "chanderi"]
    }
    response = client.post("/recommend-price", json=payload)
    assert response.status_code == 200
    data = response.json()
    assert data["status"] == "done"
    assert data["recommended_price"] is not None
    assert data["suggested_min"] is not None
    assert data["suggested_max"] is not None
    assert data["suggested_min"] < data["recommended_price"] < data["suggested_max"]
    assert "Textiles & Weaving" in data["reasoning"]
    assert data["recommended_price"] > 500.0


def test_recommend_price_premium_materials():
    standard_payload = {
        "raw_material_cost": 800.0,
        "category": "pottery",
        "materials": ["clay"],
        "keywords": []
    }
    premium_payload = {
        "raw_material_cost": 800.0,
        "category": "pottery",
        "materials": ["terracotta", "glazed"],
        "keywords": ["handcrafted"]
    }
    std_res = client.post("/recommend-price", json=standard_payload).json()
    prem_res = client.post("/recommend-price", json=premium_payload).json()
    assert prem_res["recommended_price"] >= std_res["recommended_price"]


def test_recommend_price_negative_cost():
    payload = {
        "raw_material_cost": -100.0,
        "category": "textiles",
        "materials": ["Silk"],
        "keywords": []
    }
    response = client.post("/recommend-price", json=payload)
    assert response.status_code == 422  # Pydantic validation failure


def test_recommend_price_zero_cost():
    payload = {
        "raw_material_cost": 0.0,
        "category": "textiles",
        "materials": [],
        "keywords": []
    }
    response = client.post("/recommend-price", json=payload)
    assert response.status_code == 422


def test_recommend_price_missing_category():
    payload = {
        "raw_material_cost": 500.0
    }
    response = client.post("/recommend-price", json=payload)
    assert response.status_code == 422
