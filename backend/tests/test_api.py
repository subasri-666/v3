import uuid
from fastapi.testclient import TestClient

from app.core.config import settings
from app.main import app

client = TestClient(app)


def test_health_and_root():
    r = client.get("/")
    assert r.status_code == 200
    assert "V³" in r.json()["brand"]
    rh = client.get("/api/health")
    assert rh.status_code == 200
    assert rh.json()["status"] == "ok"


def test_products_listing_and_filtering():
    r = client.get("/api/products")
    assert r.status_code == 200
    data = r.json()
    assert data["total"] >= 10
    assert len(data["items"]) >= 10

    r_search = client.get("/api/products?search=Obsidian")
    assert r_search.status_code == 200
    assert any("Obsidian" in p["name"] for p in r_search.json()["items"])

    r_sort = client.get("/api/products?sort=price_asc")
    assert r_sort.status_code == 200
    prices = [p["price"] for p in r_sort.json()["items"]]
    assert prices == sorted(prices)


def test_auth_cart_wishlist_order_and_payment_flow():
    unique_email = f"tester_{uuid.uuid4().hex[:8]}@example.com"
    reg = client.post(
        "/api/auth/register",
        json={
            "full_name": "Test Buyer",
            "email": unique_email,
            "phone": "9876543210",
            "password": "Password123!",
            "confirm_password": "Password123!",
        },
    )
    assert reg.status_code == 201
    token = reg.json()["access_token"]
    headers = {"Authorization": f"Bearer {token}"}

    me = client.get("/api/auth/me", headers=headers)
    assert me.status_code == 200
    assert me.json()["email"] == unique_email

    # Customer cannot access admin dashboard
    adm_denied = client.get("/api/admin/dashboard", headers=headers)
    assert adm_denied.status_code == 403

    # Fetch first product
    products = client.get("/api/products").json()["items"]
    prod = products[0]

    # Cart add / update
    cart_add = client.post(
        "/api/cart",
        json={"product_id": prod["id"], "quantity": 1},
        headers=headers,
    )
    assert cart_add.status_code == 200
    assert cart_add.json()["item_count"] == 1

    # Wishlist toggle
    wl_add = client.post("/api/wishlist", json={"product_id": prod["id"]}, headers=headers)
    assert wl_add.status_code == 200
    assert wl_add.json()["count"] == 1

    # Validate coupon
    coup = client.post(
        "/api/orders/validate-coupon",
        json={"code": "V3WELCOME", "subtotal": 10000},
    )
    assert coup.status_code == 200
    assert coup.json()["discount_amount"] == 1000.0

    # Place order & initiate dev mock payment verification
    order_res = client.post(
        "/api/orders",
        json={
            "customer_name": "Test Buyer",
            "customer_email": unique_email,
            "customer_phone": "9876543210",
            "shipping_address_line1": "42 Heritage Street",
            "shipping_city": "Chennai",
            "shipping_state": "Tamil Nadu",
            "shipping_postal_code": "600004",
            "payment_method": "razorpay",
            "coupon_code": "V3WELCOME",
        },
        headers=headers,
    )
    assert order_res.status_code == 201
    order = order_res.json()
    assert order["status"] == "pending"

    pay_init = client.post(
        "/api/payments/create-order",
        json={"order_id": order["id"]},
        headers=headers,
    )
    assert pay_init.status_code == 200
    gw = pay_init.json()

    if gw["is_mock"]:
        # Verify invalid signature fails
        bad = client.post(
            "/api/payments/verify",
            json={
                "order_id": order["id"],
                "provider_order_id": gw["provider_order_id"],
                "provider_payment_id": "mock_pay_123",
                "provider_signature": "bad_sig",
            },
            headers=headers,
        )
        assert bad.status_code == 400

        # Verify valid mock signature succeeds
        good = client.post(
            "/api/payments/verify",
            json={
                "order_id": order["id"],
                "provider_order_id": gw["provider_order_id"],
                "provider_payment_id": "mock_pay_123",
                "provider_signature": "dev_mock_verified",
            },
            headers=headers,
        )
        assert good.status_code == 200
        assert good.json()["verified"] is True

    # Cancel order
    cancel = client.put(f"/api/orders/{order['id']}/cancel", headers=headers)
    assert cancel.status_code == 200
    assert cancel.json()["status"] == "cancelled"


def test_admin_login_and_dashboard():
    login = client.post(
        "/api/auth/login",
        json={
            "email": settings.SEED_ADMIN_EMAIL,
            "password": settings.SEED_ADMIN_PASSWORD,
        },
    )
    assert login.status_code == 200
    token = login.json()["access_token"]
    headers = {"Authorization": f"Bearer {token}"}

    dash = client.get("/api/admin/dashboard", headers=headers)
    assert dash.status_code == 200
    assert dash.json()["metrics"]["total_products"] >= 10
    assert dash.json()["metrics"]["total_orders"] >= 1
