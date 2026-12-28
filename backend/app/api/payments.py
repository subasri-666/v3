from typing import Optional

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session, joinedload

from app.api.deps import get_optional_user
from app.core.rate_limit import limit_requests
from app.database.session import get_db
from app.models.models import Cart, CartItem, Order, Payment, User
from app.schemas.schemas import (
    PaymentCreateOrderRequest,
    PaymentFailureRequest,
    PaymentVerifyRequest,
)
from app.services.razorpay_service import create_payment_order, verify_payment_signature

router = APIRouter(prefix="/payments", tags=["Payments"])


@router.post(
    "/create-order",
    dependencies=[Depends(limit_requests(20, 60, "payment_create"))],
)
def init_payment_order(
    payload: PaymentCreateOrderRequest,
    user: Optional[User] = Depends(get_optional_user),
    db: Session = Depends(get_db),
):
    order = (
        db.query(Order)
        .options(joinedload(Order.payment))
        .filter(Order.id == payload.order_id)
        .first()
    )
    if not order:
        raise HTTPException(status_code=404, detail="Order not found.")
    if order.user_id is not None and (not user or (user.id != order.user_id and user.role != "admin")):
        raise HTTPException(status_code=403, detail="Access denied.")
    if order.payment_status == "paid":
        raise HTTPException(status_code=400, detail="Order is already paid.")

    gw_order = create_payment_order(order.total_amount, receipt=order.order_number)

    payment = order.payment
    if not payment:
        payment = Payment(order_id=order.id, amount=order.total_amount)
        db.add(payment)

    payment.provider = gw_order["provider"]
    payment.provider_order_id = gw_order["order_id"]
    payment.currency = gw_order["currency"]
    payment.amount = order.total_amount
    payment.is_mock = gw_order["is_mock"]
    payment.status = "created"
    db.commit()

    return {
        "order_id": order.id,
        "order_number": order.order_number,
        "provider": gw_order["provider"],
        "provider_order_id": gw_order["order_id"],
        "amount": gw_order["amount"],
        "amount_inr": order.total_amount,
        "currency": gw_order["currency"],
        "key_id": gw_order["key_id"],
        "is_mock": gw_order["is_mock"],
    }


@router.post(
    "/verify",
    dependencies=[Depends(limit_requests(25, 60, "payment_verify"))],
)
def verify_payment(
    payload: PaymentVerifyRequest,
    user: Optional[User] = Depends(get_optional_user),
    db: Session = Depends(get_db),
):
    order = (
        db.query(Order)
        .options(joinedload(Order.payment))
        .filter(Order.id == payload.order_id)
        .first()
    )
    if not order or not order.payment:
        raise HTTPException(status_code=404, detail="Order or payment record not found.")

    payment = order.payment
    if payment.provider_order_id != payload.provider_order_id:
        raise HTTPException(status_code=400, detail="Payment order ID mismatch.")

    verified = verify_payment_signature(
        provider_order_id=payload.provider_order_id,
        provider_payment_id=payload.provider_payment_id,
        provider_signature=payload.provider_signature,
        is_mock=payment.is_mock,
    )
    if not verified:
        payment.status = "failed"
        payment.failure_reason = "Invalid payment signature."
        order.payment_status = "failed"
        db.commit()
        raise HTTPException(status_code=400, detail="Payment signature verification failed.")

    payment.provider_payment_id = payload.provider_payment_id
    payment.provider_signature = payload.provider_signature
    payment.status = "paid_mock_dev" if payment.is_mock else "paid"
    order.payment_status = "paid_mock_dev" if payment.is_mock else "paid"
    order.status = "confirmed"

    if user:
        cart = db.query(Cart).filter(Cart.user_id == user.id).first()
        if cart:
            db.query(CartItem).filter(CartItem.cart_id == cart.id).delete()

    db.commit()
    return {
        "verified": True,
        "order_id": order.id,
        "order_number": order.order_number,
        "payment_status": order.payment_status,
        "is_mock": payment.is_mock,
    }


@router.post("/failure")
def record_payment_failure(
    payload: PaymentFailureRequest,
    db: Session = Depends(get_db),
):
    order = (
        db.query(Order)
        .options(joinedload(Order.payment))
        .filter(Order.id == payload.order_id)
        .first()
    )
    if not order:
        raise HTTPException(status_code=404, detail="Order not found.")
    order.payment_status = "failed"
    if order.payment:
        order.payment.status = "failed"
        order.payment.failure_reason = payload.reason
    db.commit()
    return {"recorded": True, "order_id": order.id, "payment_status": "failed"}
