import json
from datetime import datetime, timedelta, timezone

from sqlalchemy.orm import Session

from app.core.config import settings
from app.core.security import hash_password
from app.database.base import Base
from app.database.session import SessionLocal, engine
from app.models.models import (
    Admin,
    Banner,
    Cart,
    Category,
    Collection,
    Coupon,
    NewsletterSubscriber,
    Order,
    OrderItem,
    Payment,
    Product,
    ProductImage,
    ProductVariant,
    Review,
    SiteSetting,
    Testimonial,
    User,
    Wishlist,
)
from app.utils.helpers import calc_discount_percentage


def seed_database(db: Session) -> None:
    # 1. Seed Admin Account
    admin_email = settings.SEED_ADMIN_EMAIL.lower().strip()
    admin_user = db.query(User).filter(User.email == admin_email).first()
    if not admin_user:
        admin_user = User(
            full_name=settings.SEED_ADMIN_NAME,
            email=admin_email,
            phone="",
            hashed_password=hash_password(settings.SEED_ADMIN_PASSWORD),
            role="admin",
            is_active=True,
        )
        db.add(admin_user)
        db.flush()
        db.add(Admin(user_id=admin_user.id, title="Founder & Creative Director", permissions="all"))
        db.add(Cart(user_id=admin_user.id))
        db.add(Wishlist(user_id=admin_user.id))

    # 2. Seed Demo Customer Account
    demo_email = "ananya.rao@example.com"
    demo_user = db.query(User).filter(User.email == demo_email).first()
    if not demo_user:
        demo_user = User(
            full_name="Ananya Rao",
            email=demo_email,
            phone="9000000001",
            hashed_password=hash_password("Customer@123"),
            role="customer",
            is_active=True,
        )
        db.add(demo_user)
        db.flush()
        db.add(Cart(user_id=demo_user.id))
        db.add(Wishlist(user_id=demo_user.id))

    # 3. Seed Site Settings
    default_settings = {
        "announcement_text": "WELCOME TO V³ – DISCOVER SOMETHING EXTRAORDINARY. COMPLIMENTARY SHIPPING ABOVE ₹2,999.",
        "whatsapp_number": settings.WHATSAPP_BUSINESS_NUMBER or "",
        "support_email": "concierge@vcube.studio",
        "instagram_handle": "@vcube.atelier",
    }
    for k, v in default_settings.items():
        if not db.query(SiteSetting).filter(SiteSetting.key == k).first():
            db.add(SiteSetting(key=k, value=v))

    # 4. Seed Categories
    categories_data = [
        {
            "name": "Silk Sarees",
            "slug": "silk-sarees",
            "description": "Handwoven heirloom silk drapes finished with understated champagne gold zari.",
            "image_url": "/images/obsidian-silk-saree.jpg",
            "is_featured": True,
            "display_order": 1,
        },
        {
            "name": "Tissue & Organza",
            "slug": "tissue-organza",
            "description": "Weightless luminous weaves engineered for modern soirées and intimate celebrations.",
            "image_url": "/images/champagne-tissue-saree.jpg",
            "is_featured": True,
            "display_order": 2,
        },
        {
            "name": "Couture Gowns",
            "slug": "couture-gowns",
            "description": "Architectural evening silhouettes draped in pure mulberry silk and satin.",
            "image_url": "/images/ivory-couture-gown.jpg",
            "is_featured": True,
            "display_order": 3,
        },
        {
            "name": "Velvet & Anarkalis",
            "slug": "velvet-anarkalis",
            "description": "Regal floor-length ensembles enriched with restrained antique zardozi embroidery.",
            "image_url": "/images/emerald-velvet-anarkali.jpg",
            "is_featured": True,
            "display_order": 4,
        },
        {
            "name": "Festive Editions",
            "slug": "festive-editions",
            "description": "Limited-run celebratory couture crafted for unforgettable entrances.",
            "image_url": "/images/burgundy-banarasi-saree.jpg",
            "is_featured": True,
            "display_order": 5,
        },
    ]

    cat_map = {}
    for cdata in categories_data:
        cat = db.query(Category).filter(Category.slug == cdata["slug"]).first()
        if not cat:
            cat = Category(**cdata)
            db.add(cat)
            db.flush()
        cat_map[cdata["slug"]] = cat

    # 5. Seed Products (only if table is empty)
    if db.query(Product).count() == 0:
        products_seed = [
            {
                "category": "silk-sarees",
                "name": "Obsidian Zari Kanchipuram Silk Saree",
                "slug": "obsidian-zari-kanchipuram-silk-saree",
                "sku": "V3-SK-001",
                "short_description": "Pure mulberry silk saree in jet black with an architectural champagne gold woven border.",
                "description": "Woven over 140 artisan hours on a traditional handloom, the Obsidian Zari Kanchipuram pairs deep midnight mulberry silk with a refined antique champagne gold korvai border. Effortlessly dramatic yet whisper-light to drape, it arrives with an unstitched pure silk blouse piece.",
                "fabric": "100% Pure Mulberry Silk",
                "craft": "Handwoven Korvai Zari",
                "care_instructions": "Dry clean only. Store folded in muslin cloth.",
                "occasion": "Evening Gala, Reception, Cocktail",
                "specs": {"Length": "6.3 Meters (incl. blouse)", "Weave": "Kanchipuram Handloom", "Zari": "Antique Champagne Tested Zari", "Blouse": "0.9m Matching Pure Silk", "Origin": "Kanchipuram, India"},
                "original_price": 18500,
                "price": 14800,
                "stock": 14,
                "featured": True,
                "bestseller": True,
                "new_arrival": True,
                "trending": True,
                "sales_count": 86,
                "images": ["/images/obsidian-silk-saree.jpg", "/images/obsidian-silk-detail.jpg", "/images/signature-lookbook.jpg"],
                "variants": [
                    {"name": "Unstitched Blouse", "size": "Free Size", "color": "Obsidian Gold", "color_hex": "#1A1A1A", "material": "Pure Silk", "price_delta": 0, "stock_quantity": 9, "sku_suffix": "UNS"},
                    {"name": "Custom Tailored Blouse", "size": "Custom Fit", "color": "Obsidian Gold", "color_hex": "#1A1A1A", "material": "Pure Silk", "price_delta": 1800, "stock_quantity": 5, "sku_suffix": "CUS"},
                ],
            },
            {
                "category": "tissue-organza",
                "name": "Aurelia Champagne Tissue Organza Saree",
                "slug": "aurelia-champagne-tissue-organza-saree",
                "sku": "V3-TO-002",
                "short_description": "Luminous liquid-gold tissue organza with delicate hand-embroidered scalloped edging.",
                "description": "Designed to catch soft candlelight, the Aurelia Tissue Organza Saree embodies quiet luxury. Translucent metallic champagne silk is bordered with delicate pearl-and-dabka botanical motifs, creating an ethereal silhouette ideal for destination weddings and intimate soirées.",
                "fabric": "Pure Silk Tissue Organza",
                "craft": "Hand-Embroidered Dabka & Resham",
                "care_instructions": "Specialist dry clean only. Steam lightly on reverse.",
                "occasion": "Wedding, Sangeet, Anniversary",
                "specs": {"Length": "6.3 Meters", "Finish": "Scalloped Hand-Cut Border", "Blouse": "Ivory Raw Silk (0.9m)", "Weight": "Featherlight (420g)", "Origin": "Varanasi Atelier"},
                "original_price": 16200,
                "price": 12990,
                "stock": 18,
                "featured": True,
                "bestseller": True,
                "new_arrival": True,
                "trending": True,
                "sales_count": 104,
                "images": ["/images/champagne-tissue-saree.jpg", "/images/champagne-tissue-detail.jpg", "/images/couture-editorial.jpg"],
                "variants": [
                    {"name": "Champagne Gold - Unstitched", "size": "Free Size", "color": "Champagne", "color_hex": "#C8A96A", "material": "Tissue Organza", "price_delta": 0, "stock_quantity": 12, "sku_suffix": "CHM"},
                    {"name": "Champagne Gold - Pre-Draped", "size": "Ready to Wear", "color": "Champagne", "color_hex": "#C8A96A", "material": "Tissue Organza", "price_delta": 2200, "stock_quantity": 6, "sku_suffix": "PRD"},
                ],
            },
            {
                "category": "couture-gowns",
                "name": "Solstice Ivory Draped Cape Gown",
                "slug": "solstice-ivory-draped-cape-gown",
                "sku": "V3-CG-003",
                "short_description": "Sculptural bias-cut ivory mulberry satin gown with an asymmetric flowing shoulder cape.",
                "description": "Inspired by classical gallery drapery and contemporary minimalism, the Solstice Cape Gown fluidly traces the form in heavyweight ivory silk satin. Hand-pleated across the collarbone and cinched with a removable champagne-gold clasp belt.",
                "fabric": "Heavyweight Mulberry Silk Satin",
                "craft": "Architectural Hand-Draping",
                "care_instructions": "Dry clean only. Hang on padded couture hanger.",
                "occasion": "Cocktail, Black Tie, Engagement",
                "specs": {"Silhouette": "Column with Cape Overlay", "Lining": "Pure Habotai Silk", "Closure": "Concealed Side Zip", "Belt": "Detachable Gold Clasp Belt", "Origin": "V³ Mumbai Studio"},
                "original_price": 24000,
                "price": 19500,
                "stock": 9,
                "featured": True,
                "bestseller": True,
                "new_arrival": True,
                "trending": True,
                "sales_count": 62,
                "images": ["/images/ivory-couture-gown.jpg", "/images/ivory-gown-detail.jpg", "/images/pearl-evening-gown.jpg"],
                "variants": [
                    {"name": "Ivory / XS", "size": "XS", "color": "Ivory", "color_hex": "#F4EFE6", "material": "Silk Satin", "price_delta": 0, "stock_quantity": 2, "sku_suffix": "XS"},
                    {"name": "Ivory / S", "size": "S", "color": "Ivory", "color_hex": "#F4EFE6", "material": "Silk Satin", "price_delta": 0, "stock_quantity": 3, "sku_suffix": "S"},
                    {"name": "Ivory / M", "size": "M", "color": "Ivory", "color_hex": "#F4EFE6", "material": "Silk Satin", "price_delta": 0, "stock_quantity": 2, "sku_suffix": "M"},
                    {"name": "Ivory / L", "size": "L", "color": "Ivory", "color_hex": "#F4EFE6", "material": "Silk Satin", "price_delta": 0, "stock_quantity": 2, "sku_suffix": "L"},
                ],
            },
            {
                "category": "velvet-anarkalis",
                "name": "Verdant Emerald Silk-Velvet Anarkali",
                "slug": "verdant-emerald-silk-velvet-anarkali",
                "sku": "V3-VA-004",
                "short_description": "Deep forest emerald micro-velvet floor-length anarkali paired with scalloped organza dupatta.",
                "description": "Tailored from plush pure silk-viscose micro-velvet, the Verdant Anarkali commands effortless poise. Detailed with restrained antique gold zardozi embroidery along the cuffs and accompanied by a translucent hand-edged emerald organza dupatta.",
                "fabric": "Silk Micro-Velvet & Organza",
                "craft": "Antique Gold Zardozi",
                "care_instructions": "Dry clean only. Do not iron velvet directly.",
                "occasion": "Winter Wedding, Festive Evening",
                "specs": {"Set Includes": "Anarkali Kurta + Organza Dupatta", "Panels": "16-Kali Flared Silhouette", "Sleeves": "Full Tailored with Zardozi Cuffs", "Length": "56 Inches", "Origin": "Lucknow & Chennai"},
                "original_price": 21500,
                "price": 17200,
                "stock": 11,
                "featured": True,
                "bestseller": True,
                "new_arrival": True,
                "trending": False,
                "sales_count": 71,
                "images": ["/images/emerald-velvet-anarkali.jpg", "/images/emerald-anarkali-detail.jpg"],
                "variants": [
                    {"name": "Emerald / S", "size": "S", "color": "Emerald", "color_hex": "#0F3D34", "material": "Silk Velvet", "price_delta": 0, "stock_quantity": 4, "sku_suffix": "S"},
                    {"name": "Emerald / M", "size": "M", "color": "Emerald", "color_hex": "#0F3D34", "material": "Silk Velvet", "price_delta": 0, "stock_quantity": 4, "sku_suffix": "M"},
                    {"name": "Emerald / L", "size": "L", "color": "Emerald", "color_hex": "#0F3D34", "material": "Silk Velvet", "price_delta": 0, "stock_quantity": 3, "sku_suffix": "L"},
                ],
            },
            {
                "category": "festive-editions",
                "name": "Crimson Heirloom Banarasi Silk Saree",
                "slug": "crimson-heirloom-banarasi-silk-saree",
                "sku": "V3-FE-005",
                "short_description": "Rich wine-crimson handloom silk saree framed in muted antique champagne zari.",
                "description": "A modern tribute to heritage weaving, this crimson-burgundy silk drape replaces loud gilding with refined champagne gold borders and an intricate geometric pallu. Made for heirloom collectors.",
                "fabric": "Pure Katan Banarasi Silk",
                "craft": "Kadwa Handloom Weave",
                "care_instructions": "Dry clean only. Refold every 6 months.",
                "occasion": "Bridal Trousseau, Festive Gala",
                "specs": {"Length": "6.3 Meters", "Border": "Minimal Antique Zari", "Pallu": "Woven Heritage Brocade", "Origin": "Varanasi, India"},
                "original_price": 19800,
                "price": 15490,
                "stock": 10,
                "featured": True,
                "bestseller": True,
                "new_arrival": False,
                "trending": True,
                "sales_count": 93,
                "images": ["/images/burgundy-banarasi-saree.jpg", "/images/gallery-zari.jpg"],
                "variants": [
                    {"name": "Crimson / Free Size", "size": "Free Size", "color": "Crimson", "color_hex": "#5E1F27", "material": "Pure Silk", "price_delta": 0, "stock_quantity": 10, "sku_suffix": "CRM"},
                ],
            },
            {
                "category": "silk-sarees",
                "name": "Midnight Sapphire Zari Silk Saree",
                "slug": "midnight-sapphire-zari-silk-saree",
                "sku": "V3-SK-006",
                "short_description": "Deep ink-blue silk saree accented with brushed gold geometric temple edging.",
                "description": "Blending serenity and strength, the Midnight Sapphire Silk Saree features a fluid matte-sheen body offset by a gleaming hand-woven brushed gold border. Pairs seamlessly with minimalist diamond or gold studs.",
                "fabric": "Pure Soft Kanchipuram Silk",
                "craft": "Handloom Zari Border",
                "care_instructions": "Dry clean only.",
                "occasion": "Evening Reception, Formal Dinner",
                "specs": {"Length": "6.3 Meters", "Drape": "Ultra-Fluid Soft Silk", "Blouse": "Matching Ink-Blue Silk"},
                "original_price": 15900,
                "price": 12400,
                "stock": 15,
                "featured": False,
                "bestseller": False,
                "new_arrival": True,
                "trending": True,
                "sales_count": 48,
                "images": ["/images/sapphire-silk-saree.jpg", "/images/obsidian-silk-detail.jpg"],
                "variants": [
                    {"name": "Sapphire / Free Size", "size": "Free Size", "color": "Sapphire", "color_hex": "#1B2A4A", "material": "Pure Silk", "price_delta": 0, "stock_quantity": 15, "sku_suffix": "SAP"},
                ],
            },
            {
                "category": "tissue-organza",
                "name": "Dune Sand Handloom Linen-Organza Saree",
                "slug": "dune-sand-handloom-linen-organza-saree",
                "sku": "V3-TO-007",
                "short_description": "Minimalist warm taupe-sand weave with whisper-thin metallic champagne selvedge.",
                "description": "Created for understated daytime elegance, the Dune Sand drape marries breathable handloom fibers with subtle tissue luminosity. Ideal for gallery openings, brunches, and sunlit celebrations.",
                "fabric": "Silk Linen Tissue Blend",
                "craft": "Fine Handloom Selvedge",
                "care_instructions": "Gentle dry clean only.",
                "occasion": "Daytime Festive, Brunch, Travel",
                "specs": {"Length": "6.3 Meters", "Color": "Warm Sand", "Opacity": "Semi-Sheer Luminous"},
                "original_price": 11500,
                "price": 8950,
                "stock": 22,
                "featured": False,
                "bestseller": False,
                "new_arrival": True,
                "trending": False,
                "sales_count": 57,
                "images": ["/images/sand-handloom-saree.jpg", "/images/champagne-tissue-detail.jpg"],
                "variants": [
                    {"name": "Sand / Free Size", "size": "Free Size", "color": "Warm Sand", "color_hex": "#D2C4AD", "material": "Linen Tissue", "price_delta": 0, "stock_quantity": 22, "sku_suffix": "SND"},
                ],
            },
            {
                "category": "tissue-organza",
                "name": "Blush Rose Champagne Tissue Saree",
                "slug": "blush-rose-champagne-tissue-saree",
                "sku": "V3-TO-008",
                "short_description": "Warm rose-gold tinted sheer organza finished with micro-sequin handwork.",
                "description": "Soft rose undertones illuminate pure champagne tissue silk in this romantic evening saree. Delicate metallic edging frames the pallu without overwhelming its airy lightness.",
                "fabric": "Pure Silk Organza Tissue",
                "craft": "Micro-Bead & Zari Border",
                "care_instructions": "Dry clean only.",
                "occasion": "Cocktail, Mehendi, Reception",
                "specs": {"Length": "6.3 Meters", "Blouse": "Champagne Silk (0.9m)", "Weight": "440g"},
                "original_price": 14800,
                "price": 11600,
                "stock": 13,
                "featured": True,
                "bestseller": False,
                "new_arrival": True,
                "trending": True,
                "sales_count": 41,
                "images": ["/images/rose-tissue-saree.jpg", "/images/champagne-tissue-detail.jpg"],
                "variants": [
                    {"name": "Rose Gold / Free Size", "size": "Free Size", "color": "Rose Champagne", "color_hex": "#D4ABA0", "material": "Tissue Organza", "price_delta": 0, "stock_quantity": 13, "sku_suffix": "RSG"},
                ],
            },
            {
                "category": "couture-gowns",
                "name": "Bronze Dusk Architectural Cape Gown",
                "slug": "bronze-dusk-architectural-cape-gown",
                "sku": "V3-CG-009",
                "short_description": "Warm smoked-bronze evening gown sculpted with an asymmetric flowing shoulder drape.",
                "description": "Cut on the bias for fluid movement, the Bronze Dusk gown shifts gracefully from warm taupe to deep espresso under evening light. Finished with a subtle gold waist clasp for modern allure.",
                "fabric": "Pure Silk Charmeuse",
                "craft": "Couture Bias Cut",
                "care_instructions": "Dry clean only.",
                "occasion": "Red Carpet, Cocktail, Evening Gala",
                "specs": {"Fit": "Sculpted Waist, Fluid Skirt", "Lining": "Pure Silk", "Origin": "V³ Atelier"},
                "original_price": 25500,
                "price": 20900,
                "stock": 7,
                "featured": False,
                "bestseller": False,
                "new_arrival": True,
                "trending": True,
                "sales_count": 29,
                "images": ["/images/bronze-drape-gown.jpg", "/images/ivory-gown-detail.jpg"],
                "variants": [
                    {"name": "Bronze / S", "size": "S", "color": "Bronze Dusk", "color_hex": "#6E5B4C", "material": "Silk Charmeuse", "price_delta": 0, "stock_quantity": 3, "sku_suffix": "S"},
                    {"name": "Bronze / M", "size": "M", "color": "Bronze Dusk", "color_hex": "#6E5B4C", "material": "Silk Charmeuse", "price_delta": 0, "stock_quantity": 2, "sku_suffix": "M"},
                    {"name": "Bronze / L", "size": "L", "color": "Bronze Dusk", "color_hex": "#6E5B4C", "material": "Silk Charmeuse", "price_delta": 0, "stock_quantity": 2, "sku_suffix": "L"},
                ],
            },
            {
                "category": "velvet-anarkalis",
                "name": "Merlot Noir Velvet Anarkali Set",
                "slug": "merlot-noir-velvet-anarkali-set",
                "sku": "V3-VA-010",
                "short_description": "Sumptuous deep merlot silk-velvet anarkali finished with delicate antique cuff work.",
                "description": "Crafted for unforgettable winter soirées, the Merlot Noir Anarkali envelops the wearer in deep plum-burgundy velvet. Paired with a whisper-sheer scalloped organza dupatta.",
                "fabric": "Silk Velvet & Pure Organza",
                "craft": "Hand Zardozi Cuffs",
                "care_instructions": "Specialist dry clean.",
                "occasion": "Sangeet, Reception, Festive",
                "specs": {"Set": "2-Piece (Anarkali + Dupatta)", "Length": "56 Inches", "Fit": "Tailored Bodice"},
                "original_price": 22000,
                "price": 17600,
                "stock": 8,
                "featured": False,
                "bestseller": True,
                "new_arrival": False,
                "trending": False,
                "sales_count": 53,
                "images": ["/images/wine-velvet-anarkali.jpg", "/images/emerald-anarkali-detail.jpg"],
                "variants": [
                    {"name": "Merlot / S", "size": "S", "color": "Merlot", "color_hex": "#4A1E2B", "material": "Silk Velvet", "price_delta": 0, "stock_quantity": 3, "sku_suffix": "S"},
                    {"name": "Merlot / M", "size": "M", "color": "Merlot", "color_hex": "#4A1E2B", "material": "Silk Velvet", "price_delta": 0, "stock_quantity": 3, "sku_suffix": "M"},
                    {"name": "Merlot / L", "size": "L", "color": "Merlot", "color_hex": "#4A1E2B", "material": "Silk Velvet", "price_delta": 0, "stock_quantity": 2, "sku_suffix": "L"},
                ],
            },
            {
                "category": "velvet-anarkalis",
                "name": "Antique Olive Couture Anarkali",
                "slug": "antique-olive-couture-anarkali",
                "sku": "V3-VA-011",
                "short_description": "Muted antique olive-gold floor-grazing ensemble with scalloped organza drape.",
                "description": "Understated botanical tones meet royal tailoring. The Antique Olive Anarkali pairs an elongated fitted bodice with sweeping velvet pleats for timeless grace.",
                "fabric": "Plush Silk Velvet",
                "craft": "Hand-Cut Scallop Embroidery",
                "care_instructions": "Dry clean only.",
                "occasion": "Festive Dinner, Mehendi, Wedding",
                "specs": {"Set": "Anarkali + Scalloped Dupatta", "Length": "56 Inches"},
                "original_price": 19900,
                "price": 14925,
                "stock": 12,
                "featured": False,
                "bestseller": False,
                "new_arrival": True,
                "trending": False,
                "sales_count": 34,
                "images": ["/images/olive-silk-anarkali.jpg", "/images/emerald-anarkali-detail.jpg"],
                "variants": [
                    {"name": "Antique Olive / S", "size": "S", "color": "Antique Olive", "color_hex": "#5E5A3E", "material": "Silk Velvet", "price_delta": 0, "stock_quantity": 4, "sku_suffix": "S"},
                    {"name": "Antique Olive / M", "size": "M", "color": "Antique Olive", "color_hex": "#5E5A3E", "material": "Silk Velvet", "price_delta": 0, "stock_quantity": 4, "sku_suffix": "M"},
                    {"name": "Antique Olive / L", "size": "L", "color": "Antique Olive", "color_hex": "#5E5A3E", "material": "Silk Velvet", "price_delta": 0, "stock_quantity": 4, "sku_suffix": "L"},
                ],
            },
            {
                "category": "festive-editions",
                "name": "Pearl Alabaster Evening Cape Gown",
                "slug": "pearl-alabaster-evening-cape-gown",
                "sku": "V3-FE-012",
                "short_description": "Cool pearl-white couture silk gown crafted for minimalist bridal receptions.",
                "description": "A serene canvas of pure pearlescent silk, draped asymmetrically across the shoulder and tailored to move like liquid moonlight. An heirloom statement piece from the V³ Atelier Capsule.",
                "fabric": "Pure Mulberry Silk Satin",
                "craft": "Hand-Draped Atelier Finish",
                "care_instructions": "Dry clean only.",
                "occasion": "Bridal Reception, White-Tie Gala",
                "specs": {"Color": "Pearl Alabaster", "Lining": "Pure Habotai Silk", "Finish": "Signature Gold Clasp Belt"},
                "original_price": 26500,
                "price": 21200,
                "stock": 5,
                "featured": True,
                "bestseller": False,
                "new_arrival": True,
                "trending": True,
                "sales_count": 37,
                "images": ["/images/pearl-evening-gown.jpg", "/images/ivory-gown-detail.jpg"],
                "variants": [
                    {"name": "Pearl / S", "size": "S", "color": "Pearl", "color_hex": "#EAECEF", "material": "Silk Satin", "price_delta": 0, "stock_quantity": 2, "sku_suffix": "S"},
                    {"name": "Pearl / M", "size": "M", "color": "Pearl", "color_hex": "#EAECEF", "material": "Silk Satin", "price_delta": 0, "stock_quantity": 3, "sku_suffix": "M"},
                ],
            },
        ]

        sample_reviews = [
            ("Meera Sundaram", 5, "Exquisite weave and fall", "The drape is unbelievably fluid and the champagne gold border catches the light without looking loud. Arrived in gorgeous matte-black packaging."),
            ("Kavya Menon", 5, "Received endless compliments", "Wore this to my sister's reception in Chennai. Every detail from the stitching to the silk quality feels truly couture."),
            ("Ritika Sharma", 4, "Timeless luxury piece", "Slightly darker in person than on screen, which actually made it look even richer. Shipping was fast and concierge sizing help was wonderful."),
        ]

        created_products = []
        for idx, pdata in enumerate(products_seed):
            cat = cat_map[pdata["category"]]
            disc = calc_discount_percentage(pdata["original_price"], pdata["price"])
            prod = Product(
                category_id=cat.id,
                name=pdata["name"],
                slug=pdata["slug"],
                sku=pdata["sku"],
                short_description=pdata["short_description"],
                description=pdata["description"],
                fabric=pdata["fabric"],
                craft=pdata["craft"],
                care_instructions=pdata["care_instructions"],
                occasion=pdata["occasion"],
                specifications_json=json.dumps(pdata["specs"]),
                original_price=pdata["original_price"],
                price=pdata["price"],
                discount_percentage=disc,
                stock_quantity=pdata["stock"],
                is_active=True,
                is_featured=pdata["featured"],
                is_bestseller=pdata["bestseller"],
                is_new_arrival=pdata["new_arrival"],
                is_trending=pdata["trending"],
                sales_count=pdata["sales_count"],
                average_rating=4.8 if idx % 2 == 0 else 4.7,
                review_count=2,
            )
            db.add(prod)
            db.flush()

            for i_idx, img_url in enumerate(pdata["images"]):
                db.add(
                    ProductImage(
                        product_id=prod.id,
                        image_url=img_url,
                        alt_text=prod.name,
                        is_primary=(i_idx == 0),
                        display_order=i_idx,
                    )
                )

            for v in pdata["variants"]:
                db.add(ProductVariant(product_id=prod.id, **v))

            for r_idx in range(2):
                author, rating, title, comment = sample_reviews[(idx + r_idx) % len(sample_reviews)]
                db.add(
                    Review(
                        product_id=prod.id,
                        author_name=author,
                        rating=rating,
                        title=title,
                        comment=comment,
                        is_verified_purchase=True,
                        is_approved=True,
                    )
                )
            created_products.append(prod)

        # 6. Seed Sample Orders for realistic admin analytics
        sample_orders = [
            (0, 2, "delivered", "paid", "razorpay", 2, "Nandini Krishnan", "nandini@example.com", "9840011111", "Chennai", "Tamil Nadu"),
            (1, 1, "shipped", "paid", "razorpay", 1, "Priya Venkatesh", "priya.v@example.com", "9840022222", "Bengaluru", "Karnataka"),
            (2, 3, "processing", "cod_pending", "cod", 1, "Aishwarya Nair", "aishwarya@example.com", "9840033333", "Kochi", "Kerala"),
            (4, 0, "confirmed", "paid", "razorpay", 1, "Divya Deshmukh", "divya.d@example.com", "9840044444", "Mumbai", "Maharashtra"),
        ]
        now = datetime.now(timezone.utc)
        for o_idx, (days_ago, p_idx, st, pst, pm, qty, cname, cemail, cphone, city, state) in enumerate(sample_orders):
            prod = created_products[p_idx]
            subtotal = prod.price * qty
            order = Order(
                order_number=f"V3-SEED-{1001 + o_idx}",
                user_id=demo_user.id if o_idx == 0 else None,
                customer_name=cname,
                customer_email=cemail,
                customer_phone=cphone,
                shipping_address_line1="18 Cathedral Road, Minimalist Enclave",
                shipping_city=city,
                shipping_state=state,
                shipping_postal_code="600086",
                shipping_country="India",
                subtotal=subtotal,
                discount_amount=0,
                shipping_fee=0,
                total_amount=subtotal,
                status=st,
                payment_method=pm,
                payment_status=pst,
                tracking_number=f"BD{890123 + o_idx}" if st in ("shipped", "delivered") else None,
                courier_name="BlueDart Luxury" if st in ("shipped", "delivered") else None,
                created_at=now - timedelta(days=days_ago),
                updated_at=now - timedelta(days=days_ago),
            )
            db.add(order)
            db.flush()
            db.add(
                OrderItem(
                    order_id=order.id,
                    product_id=prod.id,
                    product_name=prod.name,
                    product_image=prod.images[0].image_url if prod.images else None,
                    sku=prod.sku,
                    unit_price=prod.price,
                    quantity=qty,
                    line_total=subtotal,
                )
            )
            db.add(
                Payment(
                    order_id=order.id,
                    provider=pm,
                    provider_order_id=f"order_seed_{1001 + o_idx}",
                    provider_payment_id=f"pay_seed_{2001 + o_idx}" if pst == "paid" else None,
                    amount=subtotal,
                    currency="INR",
                    status=pst,
                    is_mock=False,
                )
            )

    # 7. Seed Banners
    if db.query(Banner).count() == 0:
        db.add_all(
            [
                Banner(
                    placement="hero",
                    eyebrow="ATELIER CAPSULE 2026",
                    title="BEYOND ORDINARY.",
                    subtitle="Discover designs that express your individuality.",
                    image_url="/images/hero-main.jpg",
                    cta_label="EXPLORE COLLECTION",
                    cta_link="/collections",
                    secondary_cta_label="SHOP NOW",
                    secondary_cta_link="/shop",
                    is_active=True,
                    display_order=1,
                ),
                Banner(
                    placement="promo",
                    eyebrow="LIMITED EDITION DRAPES",
                    title="YOUR STYLE. YOUR STATEMENT.",
                    subtitle="Hand-loomed tissue organza and sculptural silhouettes crafted for timeless moments.",
                    image_url="/images/promo-banner.jpg",
                    cta_label="DISCOVER MORE",
                    cta_link="/shop?trending=true",
                    is_active=True,
                    display_order=1,
                ),
            ]
        )

    # 8. Seed Featured Collections
    if db.query(Collection).count() == 0:
        db.add_all(
            [
                Collection(
                    title="New Arrivals",
                    slug="new-arrivals",
                    description="The latest limited-run weaves and architectural silhouettes fresh from our atelier.",
                    image_url="/images/ivory-couture-gown.jpg",
                    filter_query="new_arrival=true",
                    is_featured=True,
                    display_order=1,
                ),
                Collection(
                    title="Best Sellers",
                    slug="best-sellers",
                    description="Coveted signatures cherished by collectors across India and worldwide.",
                    image_url="/images/obsidian-silk-saree.jpg",
                    filter_query="bestseller=true",
                    is_featured=True,
                    display_order=2,
                ),
                Collection(
                    title="Exclusive Collection",
                    slug="exclusive-collection",
                    description="Hand-numbered heirloom couture crafted with pure silk and champagne zari.",
                    image_url="/images/champagne-tissue-saree.jpg",
                    filter_query="featured=true",
                    is_featured=True,
                    display_order=3,
                ),
                Collection(
                    title="Trending Designs",
                    slug="trending-designs",
                    description="Most-saved drapes and velvet ensembles defining this season's celebrations.",
                    image_url="/images/emerald-velvet-anarkali.jpg",
                    filter_query="trending=true",
                    is_featured=True,
                    display_order=4,
                ),
            ]
        )

    # 9. Seed Testimonials
    if db.query(Testimonial).count() == 0:
        db.add_all(
            [
                Testimonial(
                    customer_name="Meera Sundaram",
                    location="Chennai",
                    quote="The Obsidian Kanchipuram saree is unlike anything in my wardrobe. Quiet, architectural, and exquisitely woven — V³ truly goes beyond ordinary.",
                    rating=5,
                    avatar_url="/images/obsidian-silk-detail.jpg",
                    display_order=1,
                ),
                Testimonial(
                    customer_name="Shruti Kulkarni",
                    location="Mumbai",
                    quote="I wore the Solstice Ivory Cape Gown for my engagement dinner. The drape moved like liquid silk and arrived in museum-worthy packaging.",
                    rating=5,
                    avatar_url="/images/ivory-gown-detail.jpg",
                    display_order=2,
                ),
                Testimonial(
                    customer_name="Ananya Iyer",
                    location="Bengaluru",
                    quote="From seamless ordering to the WhatsApp styling advice, V³ delivers the warmth of a private boutique with international polish.",
                    rating=5,
                    avatar_url="/images/champagne-tissue-detail.jpg",
                    display_order=3,
                ),
            ]
        )

    # 10. Seed Coupons
    if db.query(Coupon).count() == 0:
        db.add_all(
            [
                Coupon(
                    code="V3WELCOME",
                    description="10% off your first V³ order",
                    discount_type="percentage",
                    discount_value=10,
                    min_order_amount=3000,
                    max_discount_amount=3000,
                    usage_limit=500,
                    is_active=True,
                ),
                Coupon(
                    code="GOLD1500",
                    description="Flat ₹1,500 off on orders above ₹12,000",
                    discount_type="fixed",
                    discount_value=1500,
                    min_order_amount=12000,
                    usage_limit=200,
                    is_active=True,
                ),
            ]
        )

    # 11. Seed Subscriber
    if db.query(NewsletterSubscriber).count() == 0:
        db.add(NewsletterSubscriber(email="style.editor@example.com", is_active=True))

    db.commit()


def run_seed() -> None:
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    try:
        seed_database(db)
        print("V³ database seeded successfully.")
    finally:
        db.close()


if __name__ == "__main__":
    run_seed()
