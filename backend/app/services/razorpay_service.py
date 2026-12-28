import hashlib
import hmac
import uuid
from typing import Dict, Any

from app.core.config import settings


def create_payment_order(amount_inr: float, receipt: str) -> Dict[str, Any]:
    """
    Creates a Razorpay order if real credentials are configured.
    Otherwise returns a clearly labelled development-only mock order.
    """
    amount_paise = int(round(amount_inr * 100))

    if settings.is_razorpay_configured:
        import razorpay

        client = razorpay.Client(auth=(settings.RAZORPAY_KEY_ID, settings.RAZORPAY_KEY_SECRET))
        order = client.order.create(
            {
                "amount": amount_paise,
                "currency": settings.CURRENCY,
                "receipt": receipt,
                "payment_capture": 1,
            }
        )
        return {
            "provider": "razorpay",
            "order_id": order["id"],
            "amount": amount_paise,
            "currency": settings.CURRENCY,
            "key_id": settings.RAZORPAY_KEY_ID,
            "is_mock": False,
        }

    mock_order_id = f"mock_order_{uuid.uuid4().hex[:14]}"
    return {
        "provider": "razorpay_dev_mock",
        "order_id": mock_order_id,
        "amount": amount_paise,
        "currency": settings.CURRENCY,
        "key_id": "DEV_MOCK_MODE",
        "is_mock": True,
    }


def verify_payment_signature(
    provider_order_id: str,
    provider_payment_id: str,
    provider_signature: str,
    is_mock: bool = False,
) -> bool:
    """
    Verifies Razorpay HMAC-SHA256 signature on the backend.
    In development mock mode (only allowed when Razorpay credentials are absent),
    accepts signatures matching 'dev_mock_verified'.
    """
    if is_mock:
        if settings.is_razorpay_configured:
            return False
        if settings.ENVIRONMENT.lower() == "production":
            return False
        return provider_signature == "dev_mock_verified" and provider_order_id.startswith(
            "mock_order_"
        )

    if not settings.is_razorpay_configured:
        return False

    body = f"{provider_order_id}|{provider_payment_id}".encode("utf-8")
    expected = hmac.new(
        settings.RAZORPAY_KEY_SECRET.encode("utf-8"),
        body,
        hashlib.sha256,
    ).hexdigest()
    return hmac.compare_digest(expected, provider_signature)
