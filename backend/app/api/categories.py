from typing import List

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import func
from sqlalchemy.orm import Session

from app.api.deps import get_current_admin
from app.database.session import get_db
from app.models.models import Category, Product
from app.schemas.schemas import CategoryIn, CategoryOut, CategoryUpdate
from app.utils.helpers import slugify

router = APIRouter(prefix="/categories", tags=["Categories"])


@router.get("", response_model=List[CategoryOut])
def list_categories(include_inactive: bool = False, db: Session = Depends(get_db)):
    q = db.query(Category)
    if not include_inactive:
        q = q.filter(Category.is_active == True)
    categories = q.order_by(Category.display_order.asc(), Category.name.asc()).all()

    counts = dict(
        db.query(Product.category_id, func.count(Product.id))
        .filter(Product.is_active == True)
        .group_by(Product.category_id)
        .all()
    )

    result = []
    for c in categories:
        out = CategoryOut.model_validate(c)
        out.product_count = counts.get(c.id, 0)
        result.append(out)
    return result


@router.post("", response_model=CategoryOut, status_code=status.HTTP_201_CREATED)
def create_category(
    payload: CategoryIn,
    db: Session = Depends(get_db),
    _admin=Depends(get_current_admin),
):
    slug = slugify(payload.slug or payload.name)
    if db.query(Category).filter((Category.slug == slug) | (Category.name == payload.name)).first():
        raise HTTPException(status_code=409, detail="Category name or slug already exists.")

    cat = Category(
        name=payload.name.strip(),
        slug=slug,
        description=payload.description,
        image_url=payload.image_url,
        is_featured=payload.is_featured,
        is_active=payload.is_active,
        display_order=payload.display_order,
    )
    db.add(cat)
    db.commit()
    db.refresh(cat)
    return CategoryOut.model_validate(cat)


@router.put("/{category_id}", response_model=CategoryOut)
def update_category(
    category_id: int,
    payload: CategoryUpdate,
    db: Session = Depends(get_db),
    _admin=Depends(get_current_admin),
):
    cat = db.query(Category).filter(Category.id == category_id).first()
    if not cat:
        raise HTTPException(status_code=404, detail="Category not found.")

    update_data = payload.model_dump(exclude_unset=True)
    if "slug" in update_data and update_data["slug"]:
        update_data["slug"] = slugify(update_data["slug"])
    for key, val in update_data.items():
        setattr(cat, key, val)

    db.commit()
    db.refresh(cat)
    return CategoryOut.model_validate(cat)


@router.delete("/{category_id}")
def delete_category(
    category_id: int,
    db: Session = Depends(get_db),
    _admin=Depends(get_current_admin),
):
    cat = db.query(Category).filter(Category.id == category_id).first()
    if not cat:
        raise HTTPException(status_code=404, detail="Category not found.")

    product_count = db.query(Product).filter(Product.category_id == category_id).count()
    if product_count > 0:
        raise HTTPException(
            status_code=400,
            detail=f"Cannot delete category with {product_count} products assigned. Reassign them first.",
        )

    db.delete(cat)
    db.commit()
    return {"message": "Category deleted successfully."}
