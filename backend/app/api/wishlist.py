from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session, joinedload

from app.api.deps import get_current_user
from app.database.session import get_db
from app.models.models import Product, User, Wishlist, WishlistItem
from app.schemas.schemas import WishlistAdd
from app.utils.helpers import serialize_product_summary

router = APIRouter(prefix="/wishlist", tags=["Wishlist"])


def _get_or_create_wishlist(db: Session, user_id: int) -> Wishlist:
    wl = (
        db.query(Wishlist)
        .options(
            joinedload(Wishlist.items)
            .joinedload(WishlistItem.product)
            .joinedload(Product.images),
            joinedload(Wishlist.items)
            .joinedload(WishlistItem.product)
            .joinedload(Product.category),
            joinedload(Wishlist.items)
            .joinedload(WishlistItem.product)
            .joinedload(Product.variants),
        )
        .filter(Wishlist.user_id == user_id)
        .first()
    )
    if not wl:
        wl = Wishlist(user_id=user_id)
        db.add(wl)
        db.commit()
        db.refresh(wl)
    return wl


@router.get("")
def get_wishlist(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    wl = _get_or_create_wishlist(db, user.id)
    products = [
        serialize_product_summary(wi.product)
        for wi in wl.items
        if wi.product and wi.product.is_active
    ]
    return {"items": products, "count": len(products)}


@router.post("")
def add_to_wishlist(
    payload: WishlistAdd,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    product = db.query(Product).filter(Product.id == payload.product_id, Product.is_active == True).first()
    if not product:
        raise HTTPException(status_code=404, detail="Product not found.")

    wl = _get_or_create_wishlist(db, user.id)
    exists = (
        db.query(WishlistItem)
        .filter(WishlistItem.wishlist_id == wl.id, WishlistItem.product_id == product.id)
        .first()
    )
    if not exists:
        db.add(WishlistItem(wishlist_id=wl.id, product_id=product.id))
        db.commit()
    db.expire_all()
    return get_wishlist(user, db)


@router.delete("/{product_id}")
def remove_from_wishlist(
    product_id: int,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    wl = _get_or_create_wishlist(db, user.id)
    wi = (
        db.query(WishlistItem)
        .filter(WishlistItem.wishlist_id == wl.id, WishlistItem.product_id == product_id)
        .first()
    )
    if wi:
        db.delete(wi)
        db.commit()
    db.expire_all()
    return get_wishlist(user, db)
