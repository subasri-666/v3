from typing import Any, Dict

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session, joinedload

from app.api.deps import get_current_user
from app.core.config import settings
from app.database.session import get_db
from app.models.models import Cart, CartItem, Product, ProductVariant, User
from app.schemas.schemas import CartItemAdd, CartItemUpdate, CartSyncRequest
from app.utils.helpers import format_variant_label

router = APIRouter(prefix="/cart", tags=["Cart"])


def _get_or_create_cart(db: Session, user_id: int) -> Cart:
    cart = (
        db.query(Cart)
        .options(
            joinedload(Cart.items)
            .joinedload(CartItem.product)
            .joinedload(Product.images),
            joinedload(Cart.items).joinedload(CartItem.variant),
        )
        .filter(Cart.user_id == user_id)
        .first()
    )
    if not cart:
        cart = Cart(user_id=user_id)
        db.add(cart)
        db.commit()
        db.refresh(cart)
    return cart


def _serialize_cart(cart: Cart) -> Dict[str, Any]:
    items = []
    subtotal = 0.0
    total_mrp = 0.0
    for ci in cart.items:
        product = ci.product
        if not product or not product.is_active:
            continue
        variant = ci.variant
        unit_price = product.price + (variant.price_delta if variant else 0.0)
        original_price = product.original_price + (variant.price_delta if variant else 0.0)
        line_total = round(unit_price * ci.quantity, 2)
        subtotal += line_total
        total_mrp += round(original_price * ci.quantity, 2)
        images = sorted(product.images, key=lambda i: (not i.is_primary, i.display_order))
        items.append(
            {
                "id": ci.id,
                "product_id": product.id,
                "slug": product.slug,
                "name": product.name,
                "image": images[0].image_url if images else None,
                "variant_id": ci.variant_id,
                "variant_label": format_variant_label(variant),
                "unit_price": round(unit_price, 2),
                "original_price": round(original_price, 2),
                "quantity": ci.quantity,
                "stock_quantity": variant.stock_quantity if variant else product.stock_quantity,
                "line_total": line_total,
            }
        )

    subtotal = round(subtotal, 2)
    shipping_fee = (
        0.0
        if subtotal == 0 or subtotal >= settings.FREE_SHIPPING_THRESHOLD
        else settings.STANDARD_SHIPPING_FEE
    )
    return {
        "items": items,
        "item_count": sum(i["quantity"] for i in items),
        "subtotal": subtotal,
        "total_mrp": round(total_mrp, 2),
        "product_savings": round(max(0.0, total_mrp - subtotal), 2),
        "shipping_fee": shipping_fee,
        "free_shipping_threshold": settings.FREE_SHIPPING_THRESHOLD,
        "total": round(subtotal + shipping_fee, 2),
    }


@router.get("")
def get_cart(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    cart = _get_or_create_cart(db, user.id)
    return _serialize_cart(cart)


@router.post("")
def add_to_cart(
    payload: CartItemAdd,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    product = db.query(Product).filter(Product.id == payload.product_id, Product.is_active == True).first()
    if not product:
        raise HTTPException(status_code=404, detail="Product not found.")

    if payload.variant_id is not None:
        variant = (
            db.query(ProductVariant)
            .filter(
                ProductVariant.id == payload.variant_id,
                ProductVariant.product_id == product.id,
            )
            .first()
        )
        if not variant:
            raise HTTPException(status_code=404, detail="Selected variation not found.")

    cart = _get_or_create_cart(db, user.id)
    existing = (
        db.query(CartItem)
        .filter(
            CartItem.cart_id == cart.id,
            CartItem.product_id == payload.product_id,
            CartItem.variant_id == payload.variant_id,
        )
        .first()
    )
    if existing:
        existing.quantity = min(20, existing.quantity + payload.quantity)
    else:
        db.add(
            CartItem(
                cart_id=cart.id,
                product_id=payload.product_id,
                variant_id=payload.variant_id,
                quantity=payload.quantity,
            )
        )
    db.commit()
    db.expire_all()
    return _serialize_cart(_get_or_create_cart(db, user.id))


@router.post("/sync")
def sync_guest_cart(
    payload: CartSyncRequest,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    cart = _get_or_create_cart(db, user.id)
    for item in payload.items:
        product = db.query(Product).filter(Product.id == item.product_id, Product.is_active == True).first()
        if not product:
            continue
        existing = (
            db.query(CartItem)
            .filter(
                CartItem.cart_id == cart.id,
                CartItem.product_id == item.product_id,
                CartItem.variant_id == item.variant_id,
            )
            .first()
        )
        if existing:
            existing.quantity = min(20, max(existing.quantity, item.quantity))
        else:
            db.add(
                CartItem(
                    cart_id=cart.id,
                    product_id=item.product_id,
                    variant_id=item.variant_id,
                    quantity=min(20, item.quantity),
                )
            )
    db.commit()
    db.expire_all()
    return _serialize_cart(_get_or_create_cart(db, user.id))


@router.put("/{item_id}")
def update_cart_item(
    item_id: int,
    payload: CartItemUpdate,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    cart = _get_or_create_cart(db, user.id)
    ci = (
        db.query(CartItem)
        .filter(CartItem.id == item_id, CartItem.cart_id == cart.id)
        .first()
    )
    if not ci:
        raise HTTPException(status_code=404, detail="Cart item not found.")

    ci.quantity = payload.quantity
    if payload.variant_id is not None:
        ci.variant_id = payload.variant_id
    db.commit()
    db.expire_all()
    return _serialize_cart(_get_or_create_cart(db, user.id))


@router.delete("/{item_id}")
def remove_cart_item(
    item_id: int,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    cart = _get_or_create_cart(db, user.id)
    ci = (
        db.query(CartItem)
        .filter(CartItem.id == item_id, CartItem.cart_id == cart.id)
        .first()
    )
    if not ci:
        raise HTTPException(status_code=404, detail="Cart item not found.")
    db.delete(ci)
    db.commit()
    db.expire_all()
    return _serialize_cart(_get_or_create_cart(db, user.id))
