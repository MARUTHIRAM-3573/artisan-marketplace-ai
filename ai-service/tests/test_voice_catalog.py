import io
import math
import struct
import wave
from unittest.mock import patch
from fastapi.testclient import TestClient
from app.main import app
from app.voice_catalog.catalog_generator import generate_bilingual_catalog

client = TestClient(app)


def generate_synthetic_wav_bytes(duration_sec: float = 1.0, freq: float = 440.0) -> bytes:
    sample_rate = 16000
    n_samples = int(sample_rate * duration_sec)
    buf = io.BytesIO()
    with wave.open(buf, "wb") as wf:
        wf.setnchannels(1)
        wf.setsampwidth(2)
        wf.setframerate(sample_rate)
        frames = bytearray()
        for i in range(n_samples):
            val = int(32767.0 * 0.5 * math.sin(2.0 * math.pi * freq * i / sample_rate))
            frames.extend(struct.pack("<h", val))
        wf.writeframes(frames)
    return buf.getvalue()


def test_bilingual_catalog_generator_textiles():
    transcript = "This is a handwoven pure silk Chanderi saree with traditional golden zari work."
    catalog = generate_bilingual_catalog(transcript)
    assert catalog.category == "textiles"
    assert "Silk" in catalog.title_en or "Chanderi" in catalog.title_en
    assert "सिल्क" in catalog.title_hi or "हस्तनिर्मित" in catalog.title_hi
    assert len(catalog.materials) > 0
    assert len(catalog.keywords) > 0


def test_bilingual_catalog_generator_pottery():
    transcript = "Traditional terracotta glazed vase made with natural river clay and kiln fired."
    catalog = generate_bilingual_catalog(transcript)
    assert catalog.category == "pottery"
    assert "Vase" in catalog.title_en or "Terracotta" in catalog.title_en
    assert "हस्तनिर्मित" in catalog.title_hi
    assert "pottery" in catalog.category


def test_bilingual_catalog_generator_metalcraft():
    transcript = "Ancient dhokra bell metal brass elephant figurine cast with lost wax technique."
    catalog = generate_bilingual_catalog(transcript)
    assert catalog.category == "metalcraft"
    assert "Brass" in catalog.title_en or "Dhokra" in catalog.title_en
    assert "हाथी" in catalog.title_hi or "पीतल" in catalog.title_hi


def test_transcribe_catalog_endpoint_with_mocked_audio():
    wav_bytes = generate_synthetic_wav_bytes(1.0)
    files = {"file": ("artisan_voice.wav", wav_bytes, "audio/wav")}

    with patch("app.main.transcribe_audio") as mock_transcribe:
        mock_transcribe.return_value = "Handcrafted blue terracotta flower vase with glazed finish"
        response = client.post("/transcribe-catalog", files=files)
        assert response.status_code == 200
        data = response.json()
        assert data["status"] == "done"
        assert "terracotta" in data["recognized_text"].lower()
        assert data["catalog"]["category"] == "pottery"
        assert len(data["catalog"]["title_en"]) > 0
        assert len(data["catalog"]["title_hi"]) > 0


def test_transcribe_catalog_empty_file():
    files = {"file": ("empty.wav", b"", "audio/wav")}
    response = client.post("/transcribe-catalog", files=files)
    assert response.status_code == 400
