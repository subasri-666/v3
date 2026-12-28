export interface User {
  id: number;
  full_name: string;
  email: string;
  phone?: string | null;
  role: 'customer' | 'admin' | string;
  is_active: boolean;
  created_at: string;
}

export interface Address {
  id: number;
  full_name: string;
  phone: string;
  address_line1: string;
  address_line2?: string | null;
  city: string;
  state: string;
  postal_code: string;
  country: string;
  label: string;
  is_default: boolean;
  created_at?: string;
}

export interface Category {
  id: number;
  name: string;
  slug: string;
  description?: string | null;
  image_url?: string | null;
  is_featured: boolean;
  is_active: boolean;
  display_order: number;
  product_count: number;
}

export interface ProductImage {
  id?: number;
  image_url: string;
  alt_text?: string | null;
  is_primary: boolean;
  display_order: number;
}

export interface ProductVariant {
  id?: number;
  name: string;
  size?: string | null;
  color?: string | null;
  color_hex?: string | null;
  material?: string | null;
  price_delta: number;
  stock_quantity: number;
  sku_suffix?: string | null;
}

export interface Review {
  id: number;
  author_name: string;
  rating: number;
  title?: string | null;
  comment: string;
  is_verified_purchase: boolean;
  created_at: string;
}

export interface Product {
  id: number;
  category_id: number;
  category_name?: string | null;
  category_slug?: string | null;
  name: string;
  slug: string;
  sku: string;
  short_description?: string | null;
  description?: string;
  fabric?: string | null;
  craft?: string | null;
  care_instructions?: string | null;
  occasion?: string | null;
  specifications?: Record<string, string>;
  original_price: number;
  price: number;
  discount_percentage: number;
  stock_quantity: number;
  is_active: boolean;
  is_featured: boolean;
  is_bestseller: boolean;
  is_new_arrival: boolean;
  is_trending: boolean;
  sales_count: number;
  average_rating: number;
  review_count: number;
  primary_image?: string | null;
  secondary_image?: string | null;
  images: ProductImage[];
  variants: ProductVariant[];
  reviews?: Review[];
  related_products?: Product[];
  created_at?: string;
}

export interface CartItem {
  id: number | string; // numeric backend ID or local composite key for guests
  product_id: number;
  slug: string;
  name: string;
  image?: string | null;
  variant_id?: number | null;
  variant_label?: string | null;
  unit_price: number;
  original_price: number;
  quantity: number;
  stock_quantity: number;
  line_total: number;
}

export interface CartState {
  items: CartItem[];
  item_count: number;
  subtotal: number;
  total_mrp: number;
  product_savings: number;
  shipping_fee: number;
  free_shipping_threshold: number;
  total: number;
}

export interface OrderItem {
  id: number;
  product_id?: number | null;
  variant_id?: number | null;
  product_name: string;
  product_image?: string | null;
  variant_label?: string | null;
  sku?: string | null;
  unit_price: number;
  quantity: number;
  line_total: number;
}

export interface PaymentInfo {
  provider: string;
  provider_order_id?: string | null;
  provider_payment_id?: string | null;
  status: string;
  is_mock: boolean;
  amount: number;
  failure_reason?: string | null;
}

export interface Order {
  id: number;
  order_number: string;
  user_id?: number | null;
  customer_name: string;
  customer_email: string;
  customer_phone: string;
  shipping_address_line1: string;
  shipping_address_line2?: string | null;
  shipping_city: string;
  shipping_state: string;
  shipping_postal_code: string;
  shipping_country: string;
  subtotal: number;
  discount_amount: number;
  shipping_fee: number;
  total_amount: number;
  coupon_code?: string | null;
  status: string;
  payment_method: string;
  payment_status: string;
  tracking_number?: string | null;
  courier_name?: string | null;
  notes?: string | null;
  created_at: string;
  updated_at: string;
  items: OrderItem[];
  payment?: PaymentInfo | null;
}

export interface Banner {
  id: number;
  placement: string;
  eyebrow?: string | null;
  title: string;
  subtitle?: string | null;
  image_url: string;
  cta_label?: string | null;
  cta_link?: string | null;
  secondary_cta_label?: string | null;
  secondary_cta_link?: string | null;
  is_active?: boolean;
  display_order?: number;
}

export interface Collection {
  id: number;
  title: string;
  slug: string;
  description?: string | null;
  image_url: string;
  filter_query: string;
  is_featured?: boolean;
}

export interface Testimonial {
  id: number;
  customer_name: string;
  location?: string | null;
  quote: string;
  rating: number;
  avatar_url?: string | null;
}

export interface SiteSettings {
  announcement_text: string;
  whatsapp_number: string;
  free_shipping_threshold: string;
  standard_shipping_fee: string;
  support_email: string;
  instagram_handle: string;
  razorpay_configured: boolean;
}

export interface Coupon {
  id: number;
  code: string;
  description?: string | null;
  discount_type: 'percentage' | 'fixed';
  discount_value: number;
  min_order_amount: number;
  max_discount_amount?: number | null;
  usage_limit?: number | null;
  used_count: number;
  is_active: boolean;
  expires_at?: string | null;
}
