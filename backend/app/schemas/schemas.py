from __future__ import annotations

from datetime import datetime
from typing import Any, Dict, List, Optional

from pydantic import BaseModel, ConfigDict, EmailStr, Field


# ---------- Auth & User ----------
class UserRegister(BaseModel):
    full_name: str = Field(min_length=2, max_length=120)
    email: EmailStr
    phone: str = Field(min_length=7, max_length=20)
    password: str = Field(min_length=6, max_length=72)
    confirm_password: Optional[str] = None


class UserLogin(BaseModel):
    email: EmailStr
    password: str


class ForgotPasswordRequest(BaseModel):
    email: EmailStr


class ResetPasswordRequest(BaseModel):
    token: str
    new_password: str = Field(min_length=6, max_length=72)


class UserUpdate(BaseModel):
    full_name: Optional[str] = Field(default=None, min_length=2, max_length=120)
    phone: Optional[str] = Field(default=None, min_length=7, max_length=20)


class UserOut(BaseModel):
    id: int
    full_name: str
    email: str
    phone: Optional[str] = None
    role: str
    is_active: bool
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)


class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserOut


# ---------- Address ----------
class AddressIn(BaseModel):
    full_name: str = Field(min_length=2, max_length=120)
    phone: str = Field(min_length=7, max_length=20)
    address_line1: str = Field(min_length=3, max_length=255)
    address_line2: Optional[str] = None
    city: str = Field(min_length=2, max_length=100)
    state: str = Field(min_length=2, max_length=100)
    postal_code: str = Field(min_length=4, max_length=15)
    country: str = "India"
    label: str = "Home"
    is_default: bool = False


class AddressOut(AddressIn):
    id: int
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)


# ---------- Category ----------
class CategoryIn(BaseModel):
    name: str = Field(min_length=2, max_length=100)
    slug: Optional[str] = None
    description: Optional[str] = None
    image_url: Optional[str] = None
    is_featured: bool = False
    is_active: bool = True
    display_order: int = 0


class CategoryUpdate(BaseModel):
    name: Optional[str] = Field(default=None, min_length=2, max_length=100)
    slug: Optional[str] = None
    description: Optional[str] = None
    image_url: Optional[str] = None
    is_featured: Optional[bool] = None
    is_active: Optional[bool] = None
    display_order: Optional[int] = None


class CategoryOut(BaseModel):
    id: int
    name: str
    slug: str
    description: Optional[str] = None
    image_url: Optional[str] = None
    is_featured: bool
    is_active: bool
    display_order: int
    product_count: int = 0

    model_config = ConfigDict(from_attributes=True)


# ---------- Product ----------
class ProductImageIn(BaseModel):
    image_url: str
    alt_text: Optional[str] = None
    is_primary: bool = False
    display_order: int = 0


class ProductVariantIn(BaseModel):
    name: str
    size: Optional[str] = None
    color: Optional[str] = None
    color_hex: Optional[str] = None
    material: Optional[str] = None
    price_delta: float = 0.0
    stock_quantity: int = 0
    sku_suffix: Optional[str] = None


class ProductCreate(BaseModel):
    category_id: int
    name: str = Field(min_length=2, max_length=200)
    slug: Optional[str] = None
    sku: str = Field(min_length=2, max_length=80)
    short_description: Optional[str] = None
    description: str = Field(min_length=5)
    fabric: Optional[str] = None
    craft: Optional[str] = None
    care_instructions: Optional[str] = None
    occasion: Optional[str] = None
    specifications: Optional[Dict[str, Any]] = None
    original_price: float = Field(gt=0)
    price: float = Field(gt=0)
    stock_quantity: int = Field(ge=0, default=10)
    is_active: bool = True
    is_featured: bool = False
    is_bestseller: bool = False
    is_new_arrival: bool = True
    is_trending: bool = False
    images: List[ProductImageIn] = []
    variants: List[ProductVariantIn] = []


class ProductUpdate(BaseModel):
    category_id: Optional[int] = None
    name: Optional[str] = None
    slug: Optional[str] = None
    sku: Optional[str] = None
    short_description: Optional[str] = None
    description: Optional[str] = None
    fabric: Optional[str] = None
    craft: Optional[str] = None
    care_instructions: Optional[str] = None
    occasion: Optional[str] = None
    specifications: Optional[Dict[str, Any]] = None
    original_price: Optional[float] = Field(default=None, gt=0)
    price: Optional[float] = Field(default=None, gt=0)
    stock_quantity: Optional[int] = Field(default=None, ge=0)
    is_active: Optional[bool] = None
    is_featured: Optional[bool] = None
    is_bestseller: Optional[bool] = None
    is_new_arrival: Optional[bool] = None
    is_trending: Optional[bool] = None
    images: Optional[List[ProductImageIn]] = None
    variants: Optional[List[ProductVariantIn]] = None


# ---------- Cart ----------
class CartItemAdd(BaseModel):
    product_id: int
    variant_id: Optional[int] = None
    quantity: int = Field(ge=1, le=20, default=1)


class CartItemUpdate(BaseModel):
    quantity: int = Field(ge=1, le=20)
    variant_id: Optional[int] = None


class CartSyncItem(BaseModel):
    product_id: int
    variant_id: Optional[int] = None
    quantity: int = Field(ge=1, le=20, default=1)


class CartSyncRequest(BaseModel):
    items: List[CartSyncItem]


# ---------- Wishlist ----------
class WishlistAdd(BaseModel):
    product_id: int


# ---------- Coupon ----------
class CouponValidateRequest(BaseModel):
    code: str
    subtotal: float = Field(ge=0)


class CouponIn(BaseModel):
    code: str = Field(min_length=2, max_length=40)
    description: Optional[str] = None
    discount_type: str = Field(pattern="^(percentage|fixed)$")
    discount_value: float = Field(gt=0)
    min_order_amount: float = Field(ge=0, default=0)
    max_discount_amount: Optional[float] = None
    usage_limit: Optional[int] = None
    is_active: bool = True
    expires_at: Optional[datetime] = None


# ---------- Order ----------
class OrderItemInput(BaseModel):
    product_id: int
    variant_id: Optional[int] = None
    quantity: int = Field(ge=1, le=20)


class OrderCreate(BaseModel):
    customer_name: str = Field(min_length=2, max_length=120)
    customer_email: EmailStr
    customer_phone: str = Field(min_length=7, max_length=20)
    shipping_address_line1: str = Field(min_length=3, max_length=255)
    shipping_address_line2: Optional[str] = None
    shipping_city: str = Field(min_length=2, max_length=100)
    shipping_state: str = Field(min_length=2, max_length=100)
    shipping_postal_code: str = Field(min_length=4, max_length=15)
    shipping_country: str = "India"
    payment_method: str = Field(pattern="^(razorpay|cod)$", default="razorpay")
    coupon_code: Optional[str] = None
    notes: Optional[str] = None
    items: List[OrderItemInput] = []


class OrderStatusUpdate(BaseModel):
    status: str
    tracking_number: Optional[str] = None
    courier_name: Optional[str] = None
    payment_status: Optional[str] = None


# ---------- Payments ----------
class PaymentCreateOrderRequest(BaseModel):
    order_id: int


class PaymentVerifyRequest(BaseModel):
    order_id: int
    provider_order_id: str
    provider_payment_id: str
    provider_signature: str


class PaymentFailureRequest(BaseModel):
    order_id: int
    reason: Optional[str] = "Payment cancelled or failed"


# ---------- Review ----------
class ReviewCreate(BaseModel):
    rating: int = Field(ge=1, le=5)
    title: Optional[str] = Field(default=None, max_length=160)
    comment: str = Field(min_length=4, max_length=2000)
    author_name: Optional[str] = None


# ---------- Content / CMS ----------
class NewsletterSubscribe(BaseModel):
    email: EmailStr


class ContactMessageIn(BaseModel):
    name: str = Field(min_length=2, max_length=120)
    email: EmailStr
    phone: Optional[str] = None
    subject: str = Field(min_length=2, max_length=200)
    message: str = Field(min_length=5, max_length=3000)


class BannerIn(BaseModel):
    placement: str = "hero"
    eyebrow: Optional[str] = None
    title: str
    subtitle: Optional[str] = None
    image_url: str
    cta_label: Optional[str] = None
    cta_link: Optional[str] = None
    secondary_cta_label: Optional[str] = None
    secondary_cta_link: Optional[str] = None
    is_active: bool = True
    display_order: int = 0


class CollectionIn(BaseModel):
    title: str
    slug: Optional[str] = None
    description: Optional[str] = None
    image_url: str
    filter_query: str = ""
    is_featured: bool = True
    display_order: int = 0


class TestimonialIn(BaseModel):
    customer_name: str
    location: Optional[str] = None
    quote: str
    rating: int = Field(ge=1, le=5, default=5)
    avatar_url: Optional[str] = None
    is_active: bool = True
    display_order: int = 0


class SettingUpdate(BaseModel):
    settings: Dict[str, str]
