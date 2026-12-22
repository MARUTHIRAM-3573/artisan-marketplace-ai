import base64
import io
import logging
from typing import Optional
from PIL import Image, ImageEnhance, ImageOps
import numpy as np

logger = logging.getLogger(__name__)

_REMBG_SESSION = None


def get_rembg_session():
    """
    Lazy singleton session for rembg u2net to avoid repeated model loading.
    """
    global _REMBG_SESSION
    if _REMBG_SESSION is None:
        try:
            from rembg import new_session
            logger.info("Initializing rembg u2net session...")
            _REMBG_SESSION = new_session("u2netp")  # u2netp is lightweight and fast on CPU
        except Exception as e:
            logger.warning(f"Failed to initialize rembg session: {e}. Will fallback to basic processing.")
            _REMBG_SESSION = False
    return _REMBG_SESSION if _REMBG_SESSION is not False else None


def enhance_product_image(
    image_bytes: bytes,
    target_size: int = 800,
    background_color: tuple = (255, 255, 255),
) -> str:
    """
    Processes raw product photo:
    1. Removes busy background using rembg.
    2. Corrects lighting, contrast, and color vibrancy.
    3. Centers and places onto a crisp e-commerce canvas.
    Returns: base64-encoded PNG image string.
    """
    # 1. Load image
    try:
        input_image = Image.open(io.BytesIO(image_bytes))
        input_image.load()
    except Exception as e:
        raise ValueError(f"Invalid or corrupted image file: {str(e)}")

    # Ensure orientation is correct according to EXIF
    try:
        input_image = ImageOps.exif_transpose(input_image)
    except Exception:
        pass

    # 2. Background removal
    session = get_rembg_session()
    if session is not None:
        try:
            from rembg import remove
            nobg_image = remove(input_image, session=session)
        except Exception as e:
            logger.warning(f"rembg removal failed ({e}), falling back to direct framing.")
            nobg_image = input_image.convert("RGBA")
    else:
        nobg_image = input_image.convert("RGBA")

    # 3. Lighting & Contrast Optimization
    # Separate RGB channels from Alpha channel to enhance only the foreground
    if nobg_image.mode == "RGBA":
        r, g, b, alpha = nobg_image.split()
        rgb_image = Image.merge("RGB", (r, g, b))

        # Gently improve contrast, color saturation, and sharpness
        rgb_image = ImageEnhance.Contrast(rgb_image).enhance(1.08)
        rgb_image = ImageEnhance.Color(rgb_image).enhance(1.06)
        rgb_image = ImageEnhance.Sharpness(rgb_image).enhance(1.12)

        r, g, b = rgb_image.split()
        enhanced_fg = Image.merge("RGBA", (r, g, b, alpha))
    else:
        enhanced_fg = nobg_image.convert("RGBA")
        rgb_part = enhanced_fg.convert("RGB")
        rgb_part = ImageEnhance.Contrast(rgb_part).enhance(1.08)
        rgb_part = ImageEnhance.Color(rgb_part).enhance(1.06)
        enhanced_fg = rgb_part.convert("RGBA")

    # 4. Auto-crop to content bounding box
    bbox = enhanced_fg.split()[-1].getbbox()
    if bbox:
        cropped_fg = enhanced_fg.crop(bbox)
    else:
        cropped_fg = enhanced_fg

    # 5. E-commerce Square Canvas Positioning
    # Desired product fill is 82% of target_size
    max_content_dim = int(target_size * 0.82)
    fg_w, fg_h = cropped_fg.size

    if fg_w > 0 and fg_h > 0:
        scale = min(max_content_dim / fg_w, max_content_dim / fg_h)
        new_w = max(1, int(fg_w * scale))
        new_h = max(1, int(fg_h * scale))
        resized_fg = cropped_fg.resize((new_w, new_h), Image.Resampling.LANCZOS)
    else:
        resized_fg = cropped_fg

    # Create solid neutral studio background
    canvas = Image.new("RGB", (target_size, target_size), background_color)
    paste_x = (target_size - resized_fg.size[0]) // 2
    paste_y = (target_size - resized_fg.size[1]) // 2

    # Paste with transparency mask
    canvas.paste(resized_fg, (paste_x, paste_y), mask=resized_fg)

    # 6. Encode to Base64 PNG
    output_buffer = io.BytesIO()
    canvas.save(output_buffer, format="JPEG", quality=92, optimize=True)
    encoded_str = base64.b64encode(output_buffer.getvalue()).decode("utf-8")

    return f"data:image/jpeg;base64,{encoded_str}"
