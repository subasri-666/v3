import json
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import or_
from sqlalchemy.orm import Session, joinedload

from app.api.deps import get_current_admin
from app.database.session import get_db
from app.models.models import Category, Product, ProductImage, ProductVariant, Review
from app.schemas.schemas import ProductCreate, ProductUpdate
from app.utils.helpers import (
    calc_discount_percentage,
    serialize_product_detail,
    serialize_product_summary,
    slugify,
)

router = APIRouter(prefix="/products", tags=["Products"])


@router.get("")
def list_products(
    search: Optional[str] = None,
    category: Optional[str] = None,
    min_price: Optional[float] = None,
    max_price: Optional[float] = None,
    in_stock: Optional[bool] = None,
    featured: Optional[bool] = None,
    bestseller: Optional[bool] = None,
    new_arrival: Optional[bool] = None,
    trending: Optional[bool] = None,
    include_inactive: bool = False,
    sort: str = Query(
        default="newest",
        pattern="^(newest|price_asc|price_desc|popularity|discount|rating)$",
    ),
    page: int = Query(default=1, ge=1),
    limit: int = Query(default=12, ge=1, le=100),
    db: Session = Depends(get_db),
):
    q = db.query(Product).options(
        joinedload(Product.category),
        joinedload(Product.images),
        joinedload(Product.variants),
    )

    if not include_inactive:
        q = q.filter(Product.is_active == True)

    if search and search.strip():
        term = f"%{search.strip()}%"
        q = q.join(Category, Product.category_id == Category.id, isouter=True).filter(
            or_(
                Product.name.ilike(term),
                Product.short_description.ilike(term),
                Product.description.ilike(term),
                Product.fabric.ilike(term),
                Product.occasion.ilike(term),
                Category.name.ilike(term),
            )
        )

    if category and category.strip() and category.lower() != "all":
        cat_val = category.strip().lower()
        if cat_val.isdigit():
            q = q.filter(Product.category_id == int(cat_val))
        else:
            q = q.filter(
                Product.category.has(Category.slug == cat_val)
            )

    if min_price is not None:
        q = q.filter(Product.price >= min_price)
    if max_price is not None:
        q = q.filter(Product.price <= max_price)
    if in_stock is True:
        q = q.filter(Product.stock_quantity > 0)
    elif in_stock is False:
        q = q.filter(Product.stock_quantity == 0)

    if featured is True:
        q = q.filter(Product.is_featured == True)
    if bestseller is True:
        q = q.filter(Product.is_bestseller == True)
    if new_arrival is True:
        q = q.filter(Product.is_new_arrival == True)
    if trending is True:
        q = q.filter(Product.is_trending == True)

    if sort == "price_asc":
        q = q.order_by(Product.price.asc())
    elif sort == "price_desc":
        q = q.order_by(Product.price.desc())
    elif sort == "popularity":
        q = q.order_by(Product.sales_count.desc(), Product.id.desc())
    elif sort == "discount":
        q = q.order_by(Product.discount_percentage.desc(), Product.id.desc())
    elif sort == "rating":
        q = q.order_by(Product.average_rating.desc(), Product.review_count.desc())
    else:
        q = q.order_by(Product.created_at.desc(), Product.id.desc())

    # Deduplicate rows due to joinedload
    all_items = q.all()
    unique_items = []
    seen = set()
    for p in all_items:
        if p.id not in seen:
            seen.add(p.id)
            unique_items.append(p)

    total = len(unique_items)
    start = (page - 1) * limit
    paged = unique_items[start : start + limit]

    return {
        "items": [serialize_product_summary(p) for p in paged],
        "total": total,
        "page": page,
        "limit": limit,
        "pages": max(1, (total + limit - 1) // limit),
    }


@router.get("/suggestions")
def search_suggestions(q: str = Query(min_length=1), db: Session = Depends(get_db)):
    term = f"%{q.strip()}%"
    products = (
        db.query(Product)
        .options(joinedload(Product.images), joinedload(Product.category))
        .filter(
            Product.is_active == True,
            or_(
                Product.name.ilike(term),
                Product.fabric.ilike(term),
                Product.category.has(Category.name.ilike(term)),
            ),
        )
        .limit(6)
        .all()
    )
    categories = (
        db.query(Category)
        .filter(Category.is_active == True, Category.name.ilike(term))
        .limit(4)
        .all()
    )
    return {
        "products": [
            {
                "id": p.id,
                "name": p.name,
                "slug": p.slug,
                "price": p.price,
                "category_name": p.category.name if p.category else None,
                "image": p.images[0].image_url if p.images else None,
            }
            for p in products
        ],
        "categories": [{"id": c.id, "name": c.name, "slug": c.slug} for c in categories],
    }


@router.get("/{product_id_or_slug}")
def get_product(product_id_or_slug: str, db: Session = Depends(get_db)):
    q = db.query(Product).options(
        joinedload(Product.category),
        joinedload(Product.images),
        joinedload(Product.variants),
    )
    if product_id_or_slug.isdigit():
        product = q.filter(Product.id == int(product_id_or_slug)).first()
    else:
        product = q.filter(Product.slug == product_id_or_slug).first()

    if not product:
        raise HTTPException(status_code=404, detail="Product not found.")

    detail = serialize_product_detail(product)

    reviews = (
        db.query(Review)
        .filter(Review.product_id == product.id, Review.is_approved == True)
        .order_by(Review.created_at.desc())
        .all()
    )
    detail["reviews"] = [
        {
            "id": r.id,
            "author_name": r.author_name,
            "rating": r.rating,
            "title": r.title,
            "comment": r.comment,
            "is_verified_purchase": r.is_verified_purchase,
            "created_at": r.created_at,
        }
        for r in reviews
    ]

    related = (
        db.query(Product)
        .options(
            joinedload(Product.category),
            joinedload(Product.images),
            joinedload(Product.variants),
        )
        .filter(
            Product.category_id == product.category_id,
            Product.id != product.id,
            Product.is_active == True,
        )
        .limit(4)
        .all()
    )
    detail["related_products"] = [serialize_product_summary(rp) for rp in related]
    return detail


@router.post("", status_code=status.HTTP_201_CREATED)
def create_product(
    payload: ProductCreate,
    db: Session = Depends(get_db),
    _admin=Depends(get_current_admin),
):
    category = db.query(Category).filter(Category.id == payload.category_id).first()
    if not category:
        raise HTTPException(status_code=404, detail="Category not found.")

    slug = slugify(payload.slug or payload.name)
    base_slug = slug
    counter = 1
    while db.query(Product).filter(Product.slug == slug).first():
        slug = f"{base_slug}-{counter}"
        counter += 1

    if db.query(Product).filter(Product.sku == payload.sku.strip()).first():
        raise HTTPException(status_code=409, detail="SKU already exists.")

    discount_pct = calc_discount_percentage(payload.original_price, payload.price)
    product = Product(
        category_id=payload.category_id,
        name=payload.name.strip(),
        slug=slug,
        sku=payload.sku.strip().upper(),
        short_description=payload.short_description,
        description=payload.description,
        fabric=payload.fabric,
        craft=payload.craft,
        care_instructions=payload.care_instructions,
        occasion=payload.occasion,
        specifications_json=json.dumps(payload.specifications or {}),
        original_price=payload.original_price,
        price=payload.price,
        discount_percentage=discount_pct,
        stock_quantity=payload.stock_quantity,
        is_active=payload.is_active,
        is_featured=payload.is_featured,
        is_bestseller=payload.is_bestseller,
        is_new_arrival=payload.is_new_arrival,
        is_trending=payload.is_trending,
    )
    db.add(product)
    db.flush()

    for idx, img in enumerate(payload.images):
        db.add(
            ProductImage(
                product_id=product.id,
                image_url=img.image_url,
                alt_text=img.alt_text or product.name,
                is_primary=img.is_primary or idx == 0,
                display_order=img.display_order if img.display_order else idx,
            )
        )

    for v in payload.variants:
        db.add(
            ProductVariant(
                product_id=product.id,
                name=v.name,
                size=v.size,
                color=v.color,
                color_hex=v.color_hex,
                material=v.material,
                price_delta=v.price_delta,
                stock_quantity=v.stock_quantity,
                sku_suffix=v.sku_suffix,
            )
        )

    db.commit()
    db.refresh(product)
    return serialize_product_detail(product)


@router.put("/{product_id}")
def update_product(
    product_id: int,
    payload: ProductUpdate,
    db: Session = Depends(get_db),
    _admin=Depends(get_current_admin),
):
    product = (
        db.query(Product)
        .options(joinedload(Product.images), joinedload(Product.variants))
        .filter(Product.id == product_id)
        .first()
    )
    if not product:
        raise HTTPException(status_code=404, detail="Product not found.")

    update_data = payload.model_dump(exclude_unset=True)
    images_in = update_data.pop("images", None)
    variants_in = update_data.pop("variants", None)
    specs_in = update_data.pop("specifications", None)

    if "slug" in update_data and update_data["slug"]:
        update_data["slug"] = slugify(update_data["slug"])

    for k, v in update_data.items():
        setattr(product, k, v)

    if specs_in is not None:
        product.specifications_json = json.dumps(specs_in)

    product.discount_percentage = calc_discount_percentage(
        product.original_price, product.price
    )

    if images_in is not None:
        db.query(ProductImage).filter(ProductImage.product_id == product.id).delete()
        for idx, img in enumerate(images_in):
            db.add(
                ProductImage(
                    product_id=product.id,
                    image_url=img["image_url"],
                    alt_text=img.get("alt_text") or product.name,
                    is_primary=img.get("is_primary", False) or idx == 0,
                    display_order=img.get("display_order", idx),
                )
            )

    if variants_in is not None:
        db.query(ProductVariant).filter(ProductVariant.product_id == product.id).delete()
        for v in variants_in:
            db.add(
                ProductVariant(
                    product_id=product.id,
                    name=v["name"],
                    size=v.get("size"),
                    color=v.get("color"),
                    color_hex=v.get("color_hex"),
                    material=v.get("material"),
                    price_delta=v.get("price_delta", 0.0),
                    stock_quantity=v.get("stock_quantity", 0),
                    sku_suffix=v.get("sku_suffix"),
                )
            )

    db.commit()
    db.refresh(product)
    return serialize_product_detail(product)


@router.delete("/{product_id}")
def delete_product(
    product_id: int,
    db: Session = Depends(get_db),
    _admin=Depends(get_current_admin),
):
    product = db.query(Product).filter(Product.id == product_id).first()
    if not product:
        raise HTTPException(status_code=404, detail="Product not found.")
    db.delete(product)
    db.commit()
    return {"message": "Product deleted successfully."}
