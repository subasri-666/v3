# V³ (V Cube) — Premium Full-Stack E-Commerce Platform

> **"BEYOND ORDINARY. DEFINE YOUR STYLE."**

A complete, production-oriented luxury fashion e-commerce platform built with **React 19 + TypeScript + Vite + Tailwind CSS v4 + Framer Motion** and **FastAPI + SQLAlchemy + Alembic + SQLite/PostgreSQL**.

---

## Brand Identity

- **Name:** V³ (V Cube)
- **Palette:** Obsidian Black (`#111111`), Pure White (`#FFFFFF`), Champagne Gold (`#C8A96A`), Warm White (`#FAF9F6`), Dark Grey (`#333333`)
- **Typography:** Cormorant Garamond (editorial serif headings) & Plus Jakarta Sans (modern body UI)

---

## Project Structure

```
.
├── README.md
├── .gitignore
├── docker-compose.yml
├── backend/
│   ├── app/
│   │   ├── api/            # REST API routers (auth, products, categories, cart, wishlist, orders, payments, reviews, content, admin, addresses)
│   │   ├── core/           # Config, JWT/bcrypt security, rate limiter
│   │   ├── database/       # Engine, session, base, idempotent seed script
│   │   ├── models/         # 22 SQLAlchemy ORM models
│   │   ├── schemas/        # Pydantic v2 validation schemas
│   │   ├── services/       # Cloudinary & Razorpay services (with safe dev fallbacks)
│   │   ├── utils/          # Serializers & helpers
│   │   └── main.py         # FastAPI entrypoint
│   ├── migrations/         # Alembic migrations
│   ├── tests/              # Automated pytest suite
│   ├── alembic.ini
│   ├── requirements.txt
│   └── .env.example
└── frontend/
    ├── public/images/      # Editorial photography assets
    ├── src/
    │   ├── components/     # BrandLogo, Navbar, Footer, ProductCard, CartDrawer, QuickViewModal, SearchOverlay, WhatsAppWidget
    │   ├── context/        # Auth, Cart (guest + DB sync), Wishlist, Store, Toast
    │   ├── hooks/          # useDebounce
    │   ├── layouts/        # MainLayout, AdminLayout
    │   ├── pages/          # Home, Shop, Collections, ProductDetails, Cart, Checkout, OrderStatus, Wishlist, Auth, Account, Orders, About, Contact, Policy
    │   │   └── admin/      # Dashboard, Products, Categories, Orders, Customers, Content & CMS
    │   ├── services/       # Axios client with JWT interceptor
    │   ├── types/          # TypeScript domain interfaces
    │   └── utils/          # INR currency, status badges, WhatsApp link helpers
    ├── package.json
    └── .env.example
```

---

## Quick Start (Local Development)

### 1. Backend (FastAPI + SQLite)

```bash
cd backend
cp .env.example .env          # optional: customize secrets, Razorpay, Cloudinary, WhatsApp
python3 -m venv venv
source venv/bin/activate      # On Windows: venv\Scripts\activate
pip install -r requirements.txt
alembic upgrade head
python -m app.database.seed
uvicorn app.main:app --reload
```

- **Backend API:** `http://localhost:8000`
- **Swagger Docs:** `http://localhost:8000/docs`
- **ReDoc:** `http://localhost:8000/redoc`

### 2. Frontend (React 19 + Vite)

In a separate terminal:

```bash
cd frontend
cp .env.example .env          # optional
npm install
npm run dev
```

- **Storefront URL:** `http://localhost:5173`
- **Admin Dashboard URL:** `http://localhost:5173/admin`

---

## Development Login Accounts (Seeded)

| Role | Email | Password |
|---|---|---|
| **Admin** | `admin@vcube.studio` | `V3Admin@2026!` |
| **Demo Customer** | `ananya.rao@example.com` | `Customer@123` |

> **Security Note:** Change `SECRET_KEY`, `SEED_ADMIN_EMAIL`, and `SEED_ADMIN_PASSWORD` in `backend/.env` before deploying to production.

---

## Sample Coupon Codes

- `V3WELCOME` — 10% off orders above ₹3,000 (up to ₹3,000)
- `GOLD1500` — Flat ₹1,500 off orders above ₹12,000

---

## Automated Tests

```bash
cd backend
./venv/bin/python -m pytest -v
```

---

## Optional External Integrations

Configure these inside `backend/.env` (and `VITE_RAZORPAY_KEY_ID` inside `frontend/.env`):

1. **Razorpay Test/Live Payments:** Set `RAZORPAY_KEY_ID` & `RAZORPAY_KEY_SECRET`. Without them, checkout uses a clearly labelled **Development Mock Payment Mode** with backend signature validation.
2. **Cloudinary Image Hosting:** Set `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`. Without them, admin image uploads save locally under `backend/app/static/uploads/`.
3. **WhatsApp Business Concierge:** Set `WHATSAPP_BUSINESS_NUMBER` (digits only with country code) in `backend/.env` or live via **Admin → Content & CMS → Announcement & Settings**.
4. **PostgreSQL Production DB:** Swap `DATABASE_URL` in `backend/.env` to your PostgreSQL connection string and run `alembic upgrade head`.
