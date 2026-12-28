from collections import defaultdict
from datetime import datetime, timedelta, timezone
from typing import Optional

from fastapi import APIRouter, Depends, File, HTTPException, UploadFile, status
from sqlalchemy import func
from sqlalchemy.orm import Session, joinedload

from app.api.deps import get_current_admin
from app.api.orders import serialize_order
from app.database.session import get_db
from app.models.models import (
    Banner,
    Category,
    Collection,
    ContactMessage,
    Coupon,
    NewsletterSubscriber,
    Order,
    Product,
    SiteSetting,
    Testimonial,
    User,
)
from app.schemas.schemas import (
    BannerIn,
    CollectionIn,
    CouponIn,
    OrderStatusUpdate,
    SettingUpdate,
    TestimonialIn,
)
from app.services.cloudinary_service import upload_product_image
from app.utils.helpers import slugify

router = APIRouter(prefix="/admin", tags=["Admin"], dependencies=[Depends(get_current_admin)])

VALID_ORDER_STATUSES = {
    "pending",
    "confirmed",
    "processing",
    "shipped",
    "delivered",
    "cancelled",
    "refunded",
}


@router.get("/dashboard")
def get_dashboard(db: Session = Depends(get_db)):
    total_revenue = (
        db.query(func.coalesce(func.sum(Order.total_amount), 0.0))
        .filter(Order.status.notin_(["cancelled", "refunded"]))
        .scalar()
        or 0.0
    )
    total_orders = db.query(func.count(Order.id)).scalar() or 0
    total_products = db.query(func.count(Product.id)).scalar() or 0
    total_customers = (
        db.query(func.count(User.id)).filter(User.role == "customer").scalar() or 0
    )
    pending_orders = (
        db.query(func.count(Order.id))
        .filter(Order.status.in_(["pending", "confirmed", "processing"]))
        .scalar()
        or 0
    )
    delivered_orders = (
        db.query(func.count(Order.id)).filter(Order.status == "delivered").scalar() or 0
    )
    low_stock_count = (
        db.query(func.count(Product.id)).filter(Product.stock_quantity <= 5).scalar() or 0
    )
    subscribers_count = db.query(func.count(NewsletterSubscriber.id)).scalar() or 0

    recent_orders = (
        db.query(Order)
        .options(joinedload(Order.items), joinedload(Order.payment))
        .order_by(Order.created_at.desc())
        .limit(8)
        .all()
    )

    # Sales analytics for last 7 days
    all_orders = (
        db.query(Order)
        .filter(Order.status.notin_(["cancelled", "refunded"]))
        .all()
    )
    daily_revenue = defaultdict(float)
    daily_orders = defaultdict(int)
    for o in all_orders:
        day_key = o.created_at.strftime("%b %d")
        daily_revenue[day_key] += float(o.total_amount)
        daily_orders[day_key] += 1

    chart_data = []
    today = datetime.now(timezone.utc).date()
    for i in range(6, -1, -1):
        d = today - timedelta(days=i)
        label = d.strftime("%b %d")
        chart_data.append(
            {
                "date": label,
                "revenue": round(daily_revenue.get(label, 0.0), 2),
                "orders": daily_orders.get(label, 0),
            }
        )

    # Top categories by product count
    cat_breakdown = (
        db.query(Category.name, func.count(Product.id))
        .join(Product, Product.category_id == Category.id, isouter=True)
        .group_by(Category.name)
        .all()
    )

    return {
        "metrics": {
            "total_revenue": round(float(total_revenue), 2),
            "total_orders": total_orders,
            "total_products": total_products,
            "total_customers": total_customers,
            "pending_orders": pending_orders,
            "delivered_orders": delivered_orders,
            "low_stock_count": low_stock_count,
            "subscribers_count": subscribers_count,
        },
        "sales_chart": chart_data,
        "category_breakdown": [
            {"name": name, "count": count} for name, count in cat_breakdown
        ],
        "recent_orders": [serialize_order(o) for o in recent_orders],
    }


@router.get("/orders")
def list_all_orders(status_filter: Optional[str] = None, db: Session = Depends(get_db)):
    q = db.query(Order).options(joinedload(Order.items), joinedload(Order.payment))
    if status_filter and status_filter != "all":
        q = q.filter(Order.status == status_filter)
    orders = q.order_by(Order.created_at.desc()).all()
    return {"items": [serialize_order(o) for o in orders]}


@router.put("/orders/{order_id}/status")
def update_order_status(
    order_id: int,
    payload: OrderStatusUpdate,
    db: Session = Depends(get_db),
):
    if payload.status not in VALID_ORDER_STATUSES:
        raise HTTPException(
            status_code=400,
            detail=f"Invalid order status. Allowed: {', '.join(sorted(VALID_ORDER_STATUSES))}",
        )
    order = (
        db.query(Order)
        .options(joinedload(Order.items), joinedload(Order.payment))
        .filter(Order.id == order_id)
        .first()
    )
    if not order:
        raise HTTPException(status_code=404, detail="Order not found.")

    order.status = payload.status
    if payload.tracking_number is not None:
        order.tracking_number = payload.tracking_number.strip()
    if payload.courier_name is not None:
        order.courier_name = payload.courier_name.strip()
    if payload.payment_status is not None:
        order.payment_status = payload.payment_status
        if order.payment:
            order.payment.status = payload.payment_status
    if payload.status == "refunded":
        order.payment_status = "refunded"
        if order.payment:
            order.payment.status = "refunded"
    if payload.status == "delivered" and order.payment_method == "cod":
        order.payment_status = "paid"
        if order.payment:
            order.payment.status = "paid"

    db.commit()
    return serialize_order(order)


@router.get("/customers")
def list_customers(db: Session = Depends(get_db)):
    users = db.query(User).order_by(User.created_at.desc()).all()
    result = []
    for u in users:
        order_stats = (
            db.query(func.count(Order.id), func.coalesce(func.sum(Order.total_amount), 0.0))
            .filter(Order.user_id == u.id)
            .first()
        )
        result.append(
            {
                "id": u.id,
                "full_name": u.full_name,
                "email": u.email,
                "phone": u.phone,
                "role": u.role,
                "is_active": u.is_active,
                "order_count": int(order_stats[0] or 0),
                "total_spent": round(float(order_stats[1] or 0.0), 2),
                "created_at": u.created_at,
            }
        )
    return {"items": result}


@router.put("/customers/{user_id}/toggle-active")
def toggle_customer_active(user_id: int, db: Session = Depends(get_db)):
    u = db.query(User).filter(User.id == user_id).first()
    if not u:
        raise HTTPException(status_code=404, detail="Customer not found.")
    if u.role == "admin":
        raise HTTPException(status_code=400, detail="Cannot deactivate an administrator account.")
    u.is_active = not u.is_active
    db.commit()
    return {"id": u.id, "is_active": u.is_active}


@router.post("/upload")
async def upload_image(file: UploadFile = File(...)):
    try:
        url, provider = await upload_product_image(file)
        return {"url": url, "provider": provider}
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc))


# ---------- Coupons ----------
@router.get("/coupons")
def list_coupons(db: Session = Depends(get_db)):
    items = db.query(Coupon).order_by(Coupon.created_at.desc()).all()
    return {
        "items": [
            {
                "id": c.id,
                "code": c.code,
                "description": c.description,
                "discount_type": c.discount_type,
                "discount_value": c.discount_value,
                "min_order_amount": c.min_order_amount,
                "max_discount_amount": c.max_discount_amount,
                "usage_limit": c.usage_limit,
                "used_count": c.used_count,
                "is_active": c.is_active,
                "expires_at": c.expires_at,
            }
            for c in items
        ]
    }


@router.post("/coupons", status_code=status.HTTP_201_CREATED)
def create_coupon(payload: CouponIn, db: Session = Depends(get_db)):
    code = payload.code.strip().upper()
    if db.query(Coupon).filter(Coupon.code == code).first():
        raise HTTPException(status_code=409, detail="Coupon code already exists.")
    coupon = Coupon(**payload.model_dump(exclude={"code"}), code=code)
    db.add(coupon)
    db.commit()
    db.refresh(coupon)
    return coupon


@router.delete("/coupons/{coupon_id}")
def delete_coupon(coupon_id: int, db: Session = Depends(get_db)):
    c = db.query(Coupon).filter(Coupon.id == coupon_id).first()
    if not c:
        raise HTTPException(status_code=404, detail="Coupon not found.")
    db.delete(c)
    db.commit()
    return {"message": "Coupon deleted."}


# ---------- Banners ----------
@router.get("/banners")
def list_banners(db: Session = Depends(get_db)):
    items = db.query(Banner).order_by(Banner.placement, Banner.display_order).all()
    return {"items": items}


@router.post("/banners", status_code=status.HTTP_201_CREATED)
def create_banner(payload: BannerIn, db: Session = Depends(get_db)):
    b = Banner(**payload.model_dump())
    db.add(b)
    db.commit()
    db.refresh(b)
    return b


@router.put("/banners/{banner_id}")
def update_banner(banner_id: int, payload: BannerIn, db: Session = Depends(get_db)):
    b = db.query(Banner).filter(Banner.id == banner_id).first()
    if not b:
        raise HTTPException(status_code=404, detail="Banner not found.")
    for k, v in payload.model_dump().items():
        setattr(b, k, v)
    db.commit()
    db.refresh(b)
    return b


@router.delete("/banners/{banner_id}")
def delete_banner(banner_id: int, db: Session = Depends(get_db)):
    b = db.query(Banner).filter(Banner.id == banner_id).first()
    if not b:
        raise HTTPException(status_code=404, detail="Banner not found.")
    db.delete(b)
    db.commit()
    return {"message": "Banner deleted."}


# ---------- Collections ----------
@router.get("/collections")
def list_admin_collections(db: Session = Depends(get_db)):
    return {"items": db.query(Collection).order_by(Collection.display_order).all()}


@router.post("/collections", status_code=status.HTTP_201_CREATED)
def create_collection(payload: CollectionIn, db: Session = Depends(get_db)):
    slug = slugify(payload.slug or payload.title)
    c = Collection(**payload.model_dump(exclude={"slug"}), slug=slug)
    db.add(c)
    db.commit()
    db.refresh(c)
    return c


@router.delete("/collections/{collection_id}")
def delete_collection(collection_id: int, db: Session = Depends(get_db)):
    c = db.query(Collection).filter(Collection.id == collection_id).first()
    if not c:
        raise HTTPException(status_code=404, detail="Collection not found.")
    db.delete(c)
    db.commit()
    return {"message": "Collection deleted."}


# ---------- Testimonials ----------
@router.get("/testimonials")
def list_admin_testimonials(db: Session = Depends(get_db)):
    return {"items": db.query(Testimonial).order_by(Testimonial.display_order).all()}


@router.post("/testimonials", status_code=status.HTTP_201_CREATED)
def create_testimonial(payload: TestimonialIn, db: Session = Depends(get_db)):
    t = Testimonial(**payload.model_dump())
    db.add(t)
    db.commit()
    db.refresh(t)
    return t


@router.delete("/testimonials/{testimonial_id}")
def delete_testimonial(testimonial_id: int, db: Session = Depends(get_db)):
    t = db.query(Testimonial).filter(Testimonial.id == testimonial_id).first()
    if not t:
        raise HTTPException(status_code=404, detail="Testimonial not found.")
    db.delete(t)
    db.commit()
    return {"message": "Testimonial deleted."}


# ---------- Settings, Subscribers, Messages ----------
@router.get("/settings")
def get_settings(db: Session = Depends(get_db)):
    rows = db.query(SiteSetting).all()
    return {"settings": {r.key: r.value for r in rows}}


@router.put("/settings")
def update_settings(payload: SettingUpdate, db: Session = Depends(get_db)):
    for key, val in payload.settings.items():
        row = db.query(SiteSetting).filter(SiteSetting.key == key).first()
        if row:
            row.value = val
        else:
            db.add(SiteSetting(key=key, value=val))
    db.commit()
    return {"message": "Settings updated successfully."}


@router.get("/subscribers")
def list_subscribers(db: Session = Depends(get_db)):
    subs = db.query(NewsletterSubscriber).order_by(NewsletterSubscriber.created_at.desc()).all()
    return {
        "items": [
            {"id": s.id, "email": s.email, "is_active": s.is_active, "created_at": s.created_at}
            for s in subs
        ]
    }


@router.get("/messages")
def list_contact_messages(db: Session = Depends(get_db)):
    msgs = db.query(ContactMessage).order_by(ContactMessage.created_at.desc()).all()
    return {"items": msgs}
