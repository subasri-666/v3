from __future__ import annotations

import json
import re
from typing import Any, Dict, List, Optional


def slugify(text: str) -> str:
    text = text.lower().strip()
    text = re.sub(r"[^a-z0-9\s-]", "", text)
    text = re.sub(r"[\s_-]+", "-", text)
    return text.strip("-")


def calc_discount_percentage(original_price: float, price: float) -> int:
    if original_price <= 0 or price >= original_price:
        return 0
    return int(round(((original_price - price) / original_price) * 100))


def parse_specifications(spec_json: Optional[str]) -> Dict[str, Any]:
    if not spec_json:
        return {}
    try:
        data = json.loads(spec_json)
        return data if isinstance(data, dict) else {}
    except Exception:
        return {}


def serialize_product_summary(product: Any) -> Dict[str, Any]:
    images = sorted(product.images, key=lambda i: (not i.is_primary, i.display_order, i.id))
    primary_image = images[0].image_url if images else None
    secondary_image = images[1].image_url if len(images) > 1 else primary_image
    return {
        "id": product.id,
        "category_id": product.category_id,
        "category_name": product.category.name if product.category else None,
        "category_slug": product.category.slug if product.category else None,
        "name": product.name,
        "slug": product.slug,
        "sku": product.sku,
        "short_description": product.short_description,
        "fabric": product.fabric,
        "occasion": product.occasion,
        "original_price": product.original_price,
        "price": product.price,
        "discount_percentage": product.discount_percentage,
        "stock_quantity": product.stock_quantity,
        "is_active": product.is_active,
        "is_featured": product.is_featured,
        "is_bestseller": product.is_bestseller,
        "is_new_arrival": product.is_new_arrival,
        "is_trending": product.is_trending,
        "sales_count": product.sales_count,
        "average_rating": round(float(product.average_rating or 0.0), 1),
        "review_count": product.review_count,
        "primary_image": primary_image,
        "secondary_image": secondary_image,
        "images": [
            {
                "id": img.id,
                "image_url": img.image_url,
                "alt_text": img.alt_text,
                "is_primary": img.is_primary,
                "display_order": img.display_order,
            }
            for img in images
        ],
        "variants": [
            {
                "id": v.id,
                "name": v.name,
                "size": v.size,
                "color": v.color,
                "color_hex": v.color_hex,
                "material": v.material,
                "price_delta": v.price_delta,
                "stock_quantity": v.stock_quantity,
                "sku_suffix": v.sku_suffix,
            }
            for v in product.variants
        ],
        "created_at": product.created_at,
    }


def serialize_product_detail(product: Any) -> Dict[str, Any]:
    data = serialize_product_summary(product)
    data.update(
        {
            "description": product.description,
            "craft": product.craft,
            "care_instructions": product.care_instructions,
            "specifications": parse_specifications(product.specifications_json),
            "updated_at": product.updated_at,
        }
    )
    return data


def format_variant_label(variant: Any) -> Optional[str]:
    if not variant:
        return None
    parts: List[str] = []
    if variant.color:
        parts.append(variant.color)
    if variant.size:
        parts.append(variant.size)
    if variant.material and not parts:
        parts.append(variant.material)
    return " / ".join(parts) if parts else variant.name
