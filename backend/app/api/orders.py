import uuid
from datetime import datetime, timezone
from typing import Any, Dict, Optional

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session, joinedload

from app.api.deps import get_current_user, get_optional_user
from app.core.config import settings
from app.database.session import get_db
from app.models.models import (
    Cart,
    CartItem,
    Coupon,
    Order,
    OrderItem,
    Payment,
    Product,
    ProductVariant,
    User,
)
from app.schemas.schemas import CouponValidateRequest, OrderCreate
from app.utils.helpers import format_variant_label

router = APIRouter(prefix="/orders", tags=["Orders"])


def _evaluate_coupon(db: Session, code: str, subtotal: float) -> Dict[str, Any]:
    coupon = db.query(Coupon).filter(Coupon.code == code.strip().upper()).first()
    if not coupon or not coupon.is_active:
        raise HTTPException(status_code=400, detail="Invalid or inactive coupon code.")
    if coupon.expires_at:
        exp = coupon.expires_at
        if exp.tzinfo is None:
            exp = exp.replace(tzinfo=timezone.utc)
        if exp < datetime.now(timezone.utc):
            raise HTTPException(status_code=400, detail="This coupon code has expired.")
    if coupon.usage_limit is not None and coupon.used_count >= coupon.usage_limit:
        raise HTTPException(status_code=400, detail="Coupon usage limit has been reached.")
    if subtotal < coupon.min_order_amount:
        raise HTTPException(
            status_code=400,
            detail=f"Minimum order amount of ₹{int(coupon.min_order_amount):,} required for {coupon.code}.",
        )

    if coupon.discount_type == "percentage":
        discount = subtotal * (coupon.discount_value / 100.0)
        if coupon.max_discount_amount is not None:
            discount = min(discount, coupon.max_discount_amount)
    else:
        discount = min(subtotal, coupon.discount_value)

    return {
        "coupon": coupon,
        "code": coupon.code,
        "description": coupon.description,
        "discount_amount": round(discount, 2),
    }


def serialize_order(order: Order) -> Dict[str, Any]:
    return {
        "id": order.id,
        "order_number": order.order_number,
        "user_id": order.user_id,
        "customer_name": order.customer_name,
        "customer_email": order.customer_email,
        "customer_phone": order.customer_phone,
        "shipping_address_line1": order.shipping_address_line1,
        "shipping_address_line2": order.shipping_address_line2,
        "shipping_city": order.shipping_city,
        "shipping_state": order.shipping_state,
        "shipping_postal_code": order.shipping_postal_code,
        "shipping_country": order.shipping_country,
        "subtotal": order.subtotal,
        "discount_amount": order.discount_amount,
        "shipping_fee": order.shipping_fee,
        "total_amount": order.total_amount,
        "coupon_code": order.coupon_code,
        "status": order.status,
        "payment_method": order.payment_method,
        "payment_status": order.payment_status,
        "tracking_number": order.tracking_number,
        "courier_name": order.courier_name,
        "notes": order.notes,
        "created_at": order.created_at,
        "updated_at": order.updated_at,
        "items": [
            {
                "id": item.id,
                "product_id": item.product_id,
                "variant_id": item.variant_id,
                "product_name": item.product_name,
                "product_image": item.product_image,
                "variant_label": item.variant_label,
                "sku": item.sku,
                "unit_price": item.unit_price,
                "quantity": item.quantity,
                "line_total": item.line_total,
            }
            for item in order.items
        ],
        "payment": {
            "provider": order.payment.provider,
            "provider_order_id": order.payment.provider_order_id,
            "provider_payment_id": order.payment.provider_payment_id,
            "status": order.payment.status,
            "is_mock": order.payment.is_mock,
            "amount": order.payment.amount,
            "failure_reason": order.payment.failure_reason,
        }
        if order.payment
        else None,
    }


@router.post("/validate-coupon")
def validate_coupon(payload: CouponValidateRequest, db: Session = Depends(get_db)):
    res = _evaluate_coupon(db, payload.code, payload.subtotal)
    return {
        "valid": True,
        "code": res["code"],
        "description": res["description"],
        "discount_amount": res["discount_amount"],
    }


@router.post("", status_code=status.HTTP_201_CREATED)
def create_order(
    payload: OrderCreate,
    user: Optional[User] = Depends(get_optional_user),
    db: Session = Depends(get_db),
):
    order_inputs = payload.items
    user_cart = None

    if not order_inputs and user:
        user_cart = (
            db.query(Cart)
            .options(joinedload(Cart.items))
            .filter(Cart.user_id == user.id)
            .first()
        )
        if user_cart and user_cart.items:
            order_inputs = [
                type("Tmp", (), {"product_id": ci.product_id, "variant_id": ci.variant_id, "quantity": ci.quantity})()
                for ci in user_cart.items
            ]

    if not order_inputs:
        raise HTTPException(status_code=400, detail="Your shopping bag is empty.")

    built_items = []
    subtotal = 0.0

    for oi in order_inputs:
        product = (
            db.query(Product)
            .options(joinedload(Product.images))
            .filter(Product.id == oi.product_id, Product.is_active == True)
            .first()
        )
        if not product:
            raise HTTPException(status_code=404, detail=f"Product #{oi.product_id} not found.")

        variant = None
        if oi.variant_id:
            variant = (
                db.query(ProductVariant)
                .filter(
                    ProductVariant.id == oi.variant_id,
                    ProductVariant.product_id == product.id,
                )
                .first()
            )
            if not variant:
                raise HTTPException(status_code=404, detail="Selected product variation not found.")
            if variant.stock_quantity < oi.quantity:
                raise HTTPException(
                    status_code=400,
                    detail=f"Insufficient stock for {product.name} ({format_variant_label(variant)}).",
                )
        elif product.stock_quantity < oi.quantity:
            raise HTTPException(
                status_code=400,
                detail=f"Insufficient stock for {product.name}.",
            )

        unit_price = round(product.price + (variant.price_delta if variant else 0.0), 2)
        line_total = round(unit_price * oi.quantity, 2)
        subtotal += line_total

        images = sorted(product.images, key=lambda i: (not i.is_primary, i.display_order))
        built_items.append(
            {
                "product": product,
                "variant": variant,
                "unit_price": unit_price,
                "quantity": oi.quantity,
                "line_total": line_total,
                "image": images[0].image_url if images else None,
            }
        )

    subtotal = round(subtotal, 2)
    discount_amount = 0.0
    applied_coupon = None

    if payload.coupon_code and payload.coupon_code.strip():
        coupon_eval = _evaluate_coupon(db, payload.coupon_code, subtotal)
        applied_coupon = coupon_eval["coupon"]
        discount_amount = coupon_eval["discount_amount"]

    shipping_fee = (
        0.0
        if (subtotal - discount_amount) >= settings.FREE_SHIPPING_THRESHOLD
        else settings.STANDARD_SHIPPING_FEE
    )
    total_amount = round(max(0.0, subtotal - discount_amount + shipping_fee), 2)

    order_number = f"V3-{datetime.now(timezone.utc).strftime('%Y%m%d')}-{uuid.uuid4().hex[:6].upper()}"
    is_cod = payload.payment_method == "cod"

    order = Order(
        order_number=order_number,
        user_id=user.id if user else None,
        customer_name=payload.customer_name.strip(),
        customer_email=payload.customer_email.lower().strip(),
        customer_phone=payload.customer_phone.strip(),
        shipping_address_line1=payload.shipping_address_line1.strip(),
        shipping_address_line2=payload.shipping_address_line2.strip() if payload.shipping_address_line2 else None,
        shipping_city=payload.shipping_city.strip(),
        shipping_state=payload.shipping_state.strip(),
        shipping_postal_code=payload.shipping_postal_code.strip(),
        shipping_country=payload.shipping_country.strip(),
        subtotal=subtotal,
        discount_amount=discount_amount,
        shipping_fee=shipping_fee,
        total_amount=total_amount,
        coupon_code=applied_coupon.code if applied_coupon else None,
        status="confirmed" if is_cod else "pending",
        payment_method=payload.payment_method,
        payment_status="cod_pending" if is_cod else "pending",
        notes=payload.notes,
    )
    db.add(order)
    db.flush()

    for b in built_items:
        product = b["product"]
        variant = b["variant"]
        db.add(
            OrderItem(
                order_id=order.id,
                product_id=product.id,
                variant_id=variant.id if variant else None,
                product_name=product.name,
                product_image=b["image"],
                variant_label=format_variant_label(variant),
                sku=f"{product.sku}{('-' + variant.sku_suffix) if (variant and variant.sku_suffix) else ''}",
                unit_price=b["unit_price"],
                quantity=b["quantity"],
                line_total=b["line_total"],
            )
        )
        product.stock_quantity = max(0, product.stock_quantity - b["quantity"])
        product.sales_count += b["quantity"]
        if variant:
            variant.stock_quantity = max(0, variant.stock_quantity - b["quantity"])

    if applied_coupon:
        applied_coupon.used_count += 1

    db.add(
        Payment(
            order_id=order.id,
            provider="cod" if is_cod else "razorpay",
            amount=total_amount,
            currency=settings.CURRENCY,
            status="cod_pending" if is_cod else "pending",
            is_mock=False,
        )
    )

    if user and is_cod:
        if user_cart is None:
            user_cart = db.query(Cart).filter(Cart.user_id == user.id).first()
        if user_cart:
            db.query(CartItem).filter(CartItem.cart_id == user_cart.id).delete()

    db.commit()
    order = (
        db.query(Order)
        .options(joinedload(Order.items), joinedload(Order.payment))
        .filter(Order.id == order.id)
        .first()
    )
    return serialize_order(order)


@router.get("")
def list_my_orders(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    orders = (
        db.query(Order)
        .options(joinedload(Order.items), joinedload(Order.payment))
        .filter(Order.user_id == user.id)
        .order_by(Order.created_at.desc())
        .all()
    )
    return {"items": [serialize_order(o) for o in orders]}


@router.get("/{order_id}")
def get_order(
    order_id: int,
    user: Optional[User] = Depends(get_optional_user),
    db: Session = Depends(get_db),
):
    order = (
        db.query(Order)
        .options(joinedload(Order.items), joinedload(Order.payment))
        .filter(Order.id == order_id)
        .first()
    )
    if not order:
        raise HTTPException(status_code=404, detail="Order not found.")
    if order.user_id is not None:
        if not user or (user.id != order.user_id and user.role != "admin"):
            raise HTTPException(status_code=403, detail="Access denied.")
    return serialize_order(order)


@router.put("/{order_id}/cancel")
def cancel_order(
    order_id: int,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    order = (
        db.query(Order)
        .options(joinedload(Order.items), joinedload(Order.payment))
        .filter(Order.id == order_id, Order.user_id == user.id)
        .first()
    )
    if not order:
        raise HTTPException(status_code=404, detail="Order not found.")
    if order.status not in {"pending", "confirmed", "processing"}:
        raise HTTPException(
            status_code=400,
            detail=f"Order cannot be cancelled once it is {order.status}.",
        )

    order.status = "cancelled"
    if order.payment_status == "paid":
        order.payment_status = "refund_pending"
    elif order.payment:
        order.payment.status = "cancelled"

    for item in order.items:
        if item.product_id:
            product = db.query(Product).filter(Product.id == item.product_id).first()
            if product:
                product.stock_quantity += item.quantity
                product.sales_count = max(0, product.sales_count - item.quantity)
        if item.variant_id:
            variant = db.query(ProductVariant).filter(ProductVariant.id == item.variant_id).first()
            if variant:
                variant.stock_quantity += item.quantity

    db.commit()
    return serialize_order(order)
