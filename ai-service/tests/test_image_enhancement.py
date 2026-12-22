import io
from PIL import Image
from fastapi.testclient import TestClient
from app.main import app

client = TestClient(app)


def create_test_image_bytes(format: str = "JPEG") -> bytes:
    img = Image.new("RGB", (100, 100), color=(240, 240, 240))
    # Draw a blue shape inside
    for x in range(30, 70):
        for y in range(30, 70):
            img.putpixel((x, y), (20, 80, 200))
    buf = io.BytesIO()
    img.save(buf, format=format)
    return buf.getvalue()


def test_enhance_image_happy_path():
    img_bytes = create_test_image_bytes("JPEG")
    files = {"file": ("test_artisan_cup.jpg", img_bytes, "image/jpeg")}
    response = client.post("/enhance-image", files=files)
    assert response.status_code == 200
    data = response.json()
    assert data["status"] == "done"
    assert data["enhanced_image"] is not None
    assert data["enhanced_image"].startswith("data:image/jpeg;base64,")


def test_enhance_image_png():
    img_bytes = create_test_image_bytes("PNG")
    files = {"file": ("test_vase.png", img_bytes, "image/png")}
    response = client.post("/enhance-image", files=files)
    assert response.status_code == 200
    data = response.json()
    assert data["status"] == "done"


def test_enhance_image_invalid_type():
    files = {"file": ("document.pdf", b"%PDF-1.4 dummy", "application/pdf")}
    response = client.post("/enhance-image", files=files)
    assert response.status_code == 400
    assert "Unsupported image type" in response.json()["detail"]


def test_enhance_image_corrupted_content():
    files = {"file": ("corrupted.jpg", b"not an image", "image/jpeg")}
    response = client.post("/enhance-image", files=files)
    assert response.status_code == 400
