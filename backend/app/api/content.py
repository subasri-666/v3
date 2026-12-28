from fastapi import APIRouter, Depends, status
from sqlalchemy.orm import Session

from app.core.config import settings
from app.core.rate_limit import limit_requests
from app.database.session import get_db
from app.models.models import (
    Banner,
    Collection,
    ContactMessage,
    NewsletterSubscriber,
    SiteSetting,
    Testimonial,
)
from app.schemas.schemas import ContactMessageIn, NewsletterSubscribe

router = APIRouter(prefix="/content", tags=["Content"])


@router.get("/home")
def get_home_content(db: Session = Depends(get_db)):
    banners = (
        db.query(Banner)
        .filter(Banner.is_active == True)
        .order_by(Banner.display_order.asc())
        .all()
    )
    collections = (
        db.query(Collection)
        .filter(Collection.is_featured == True)
        .order_by(Collection.display_order.asc())
        .all()
    )
    testimonials = (
        db.query(Testimonial)
        .filter(Testimonial.is_active == True)
        .order_by(Testimonial.display_order.asc())
        .all()
    )
    settings_rows = db.query(SiteSetting).all()
    site_settings = {s.key: s.value for s in settings_rows}

    if "whatsapp_number" not in site_settings or not site_settings["whatsapp_number"]:
        site_settings["whatsapp_number"] = settings.WHATSAPP_BUSINESS_NUMBER

    return {
        "banners": [
            {
                "id": b.id,
                "placement": b.placement,
                "eyebrow": b.eyebrow,
                "title": b.title,
                "subtitle": b.subtitle,
                "image_url": b.image_url,
                "cta_label": b.cta_label,
                "cta_link": b.cta_link,
                "secondary_cta_label": b.secondary_cta_label,
                "secondary_cta_link": b.secondary_cta_link,
            }
            for b in banners
        ],
        "collections": [
            {
                "id": c.id,
                "title": c.title,
                "slug": c.slug,
                "description": c.description,
                "image_url": c.image_url,
                "filter_query": c.filter_query,
            }
            for c in collections
        ],
        "testimonials": [
            {
                "id": t.id,
                "customer_name": t.customer_name,
                "location": t.location,
                "quote": t.quote,
                "rating": t.rating,
                "avatar_url": t.avatar_url,
            }
            for t in testimonials
        ],
        "settings": {
            "announcement_text": site_settings.get(
                "announcement_text",
                "WELCOME TO V³ – DISCOVER SOMETHING EXTRAORDINARY. COMPLIMENTARY SHIPPING ABOVE ₹2,999.",
            ),
            "whatsapp_number": site_settings.get("whatsapp_number", ""),
            "free_shipping_threshold": str(int(settings.FREE_SHIPPING_THRESHOLD)),
            "standard_shipping_fee": str(int(settings.STANDARD_SHIPPING_FEE)),
            "support_email": site_settings.get("support_email", "concierge@vcube.studio"),
            "instagram_handle": site_settings.get("instagram_handle", "@vcube.atelier"),
            "razorpay_configured": settings.is_razorpay_configured,
        },
    }


@router.get("/collections")
def list_collections(db: Session = Depends(get_db)):
    items = db.query(Collection).order_by(Collection.display_order.asc()).all()
    return {
        "items": [
            {
                "id": c.id,
                "title": c.title,
                "slug": c.slug,
                "description": c.description,
                "image_url": c.image_url,
                "filter_query": c.filter_query,
                "is_featured": c.is_featured,
            }
            for c in items
        ]
    }


@router.post(
    "/newsletter",
    status_code=status.HTTP_201_CREATED,
    dependencies=[Depends(limit_requests(10, 60, "newsletter"))],
)
def subscribe_newsletter(payload: NewsletterSubscribe, db: Session = Depends(get_db)):
    email = payload.email.lower().strip()
    existing = db.query(NewsletterSubscriber).filter(NewsletterSubscriber.email == email).first()
    if existing:
        existing.is_active = True
        db.commit()
        return {"message": "You are already subscribed to the V³ Journal. Welcome back!"}
    db.add(NewsletterSubscriber(email=email, is_active=True))
    db.commit()
    return {"message": "Thank you for joining the V³ private list. Enjoy 10% off with code V3WELCOME."}


@router.post(
    "/contact",
    status_code=status.HTTP_201_CREATED,
    dependencies=[Depends(limit_requests(10, 60, "contact"))],
)
def submit_contact(payload: ContactMessageIn, db: Session = Depends(get_db)):
    msg = ContactMessage(
        name=payload.name.strip(),
        email=payload.email.lower().strip(),
        phone=payload.phone.strip() if payload.phone else None,
        subject=payload.subject.strip(),
        message=payload.message.strip(),
    )
    db.add(msg)
    db.commit()
    return {"message": "Thank you for reaching out. Our concierge team will respond within 24 hours."}
