from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import func
from sqlalchemy.orm import Session

from app.api.deps import get_optional_user
from app.database.session import get_db
from app.models.models import Order, OrderItem, Product, Review, User
from app.schemas.schemas import ReviewCreate

router = APIRouter(prefix="/products/{product_id}/reviews", tags=["Reviews"])


@router.get("")
def get_reviews(product_id: int, db: Session = Depends(get_db)):
    reviews = (
        db.query(Review)
        .filter(Review.product_id == product_id, Review.is_approved == True)
        .order_by(Review.created_at.desc())
        .all()
    )
    return {
        "items": [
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
    }


@router.post("", status_code=status.HTTP_201_CREATED)
def add_review(
    product_id: int,
    payload: ReviewCreate,
    user: Optional[User] = Depends(get_optional_user),
    db: Session = Depends(get_db),
):
    product = db.query(Product).filter(Product.id == product_id).first()
    if not product:
        raise HTTPException(status_code=404, detail="Product not found.")

    verified_purchase = False
    if user:
        verified_purchase = (
            db.query(OrderItem)
            .join(Order, OrderItem.order_id == Order.id)
            .filter(Order.user_id == user.id, OrderItem.product_id == product_id)
            .first()
            is not None
        )

    author = (user.full_name if user else payload.author_name) or "V³ Guest"
    review = Review(
        product_id=product_id,
        user_id=user.id if user else None,
        author_name=author.strip(),
        rating=payload.rating,
        title=payload.title.strip() if payload.title else None,
        comment=payload.comment.strip(),
        is_verified_purchase=verified_purchase,
        is_approved=True,
    )
    db.add(review)
    db.flush()

    stats = (
        db.query(func.avg(Review.rating), func.count(Review.id))
        .filter(Review.product_id == product_id, Review.is_approved == True)
        .first()
    )
    product.average_rating = round(float(stats[0] or 0.0), 2)
    product.review_count = int(stats[1] or 0)
    db.commit()
    db.refresh(review)

    return {
        "id": review.id,
        "author_name": review.author_name,
        "rating": review.rating,
        "title": review.title,
        "comment": review.comment,
        "is_verified_purchase": review.is_verified_purchase,
        "created_at": review.created_at,
    }
