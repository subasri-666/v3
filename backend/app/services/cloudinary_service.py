import os
import uuid
from pathlib import Path
from typing import Tuple

from fastapi import UploadFile

from app.core.config import settings

UPLOAD_DIR = Path(__file__).resolve().parent.parent / "static" / "uploads"
UPLOAD_DIR.mkdir(parents=True, exist_ok=True)

ALLOWED_EXTENSIONS = {".jpg", ".jpeg", ".png", ".webp"}
MAX_FILE_SIZE = 8 * 1024 * 1024  # 8 MB


async def upload_product_image(file: UploadFile) -> Tuple[str, str]:
    """
    Uploads image to Cloudinary when configured; otherwise saves locally under
    /static/uploads for development. Returns (url, provider).
    """
    filename = file.filename or "upload.jpg"
    ext = Path(filename).suffix.lower()
    if ext not in ALLOWED_EXTENSIONS:
        raise ValueError("Unsupported image format. Allowed: JPG, JPEG, PNG, WEBP.")

    content = await file.read()
    if len(content) > MAX_FILE_SIZE:
        raise ValueError("Image exceeds 8MB size limit.")

    if settings.is_cloudinary_configured:
        import cloudinary
        import cloudinary.uploader

        cloudinary.config(
            cloud_name=settings.CLOUDINARY_CLOUD_NAME,
            api_key=settings.CLOUDINARY_API_KEY,
            api_secret=settings.CLOUDINARY_API_SECRET,
            secure=True,
        )
        result = cloudinary.uploader.upload(
            content,
            folder="v3_store/products",
            resource_type="image",
        )
        return result["secure_url"], "cloudinary"

    unique_name = f"{uuid.uuid4().hex}{ext}"
    dest = UPLOAD_DIR / unique_name
    with open(dest, "wb") as f:
        f.write(content)
    return f"/static/uploads/{unique_name}", "local"


def is_local_upload(url: str) -> bool:
    return url.startswith("/static/uploads/") and os.path.exists(
        str(Path(__file__).resolve().parent.parent / url.lstrip("/"))
    )
