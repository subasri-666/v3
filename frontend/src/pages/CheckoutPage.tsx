import React, { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  AlertTriangle,
  Banknote,
  CheckCircle2,
  CreditCard,
  Lock,
  ShieldCheck,
  Tag,
} from 'lucide-react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { useToast } from '../context/ToastContext';
import { Address, Order } from '../types';
import { formatPrice, resolveMediaUrl } from '../utils/format';

declare global {
  interface Window {
    Razorpay?: any;
  }
}

function loadRazorpayScript(): Promise<boolean> {
  return new Promise((resolve) => {
    if (window.Razorpay) {
      resolve(true);
      return;
    }
    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
}

export const CheckoutPage: React.FC = () => {
  const { user, isAuthenticated } = useAuth();
  const { cart, clearCartLocal, refreshCart } = useCart();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();

  const [savedAddresses, setSavedAddresses] = useState<Address[]>([]);
  const [form, setForm] = useState({
    customer_name: user?.full_name || '',
    customer_email: user?.email || '',
    customer_phone: user?.phone || '',
    shipping_address_line1: '',
    shipping_address_line2: '',
    shipping_city: '',
    shipping_state: '',
    shipping_postal_code: '',
    shipping_country: 'India',
    notes: '',
  });
  const [paymentMethod, setPaymentMethod] = useState<'razorpay' | 'cod'>('razorpay');
  const [couponCode, setCouponCode] = useState<string>(
    (location.state as any)?.couponCode || ''
  );
  const [couponDiscount, setCouponDiscount] = useState(0);
  const [couponApplied, setCouponApplied] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Dev Mock Payment Modal state (only triggered when backend has no Razorpay keys)
  const [mockPayment, setMockPayment] = useState<{
    order: Order;
    providerOrderId: string;
    amountInr: number;
  } | null>(null);

  useEffect(() => {
    if (user) {
      setForm((f) => ({
        ...f,
        customer_name: f.customer_name || user.full_name,
        customer_email: f.customer_email || user.email,
        customer_phone: f.customer_phone || user.phone || '',
      }));
    }
    if (isAuthenticated) {
      api
        .get<Address[]>('/addresses')
        .then(({ data }) => {
          setSavedAddresses(data || []);
          const def = data?.find((a) => a.is_default) || data?.[0];
          if (def) {
            setForm((f) => ({
              ...f,
              customer_name: def.full_name,
              customer_phone: def.phone,
              shipping_address_line1: def.address_line1,
              shipping_address_line2: def.address_line2 || '',
              shipping_city: def.city,
              shipping_state: def.state,
              shipping_postal_code: def.postal_code,
              shipping_country: def.country,
            }));
          }
        })
        .catch(() => {});
    }
  }, [isAuthenticated, user]);

  useEffect(() => {
    if (couponCode && cart.subtotal > 0) {
      api
        .post('/orders/validate-coupon', { code: couponCode, subtotal: cart.subtotal })
        .then(({ data }) => {
          setCouponDiscount(data.discount_amount);
          setCouponApplied(data.code);
        })
        .catch(() => {});
    }
  }, []);

  if (cart.items.length === 0 && !mockPayment) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-24 text-center space-y-5">
        <h1 className="font-serif text-4xl text-[#111111]">No Items To Checkout</h1>
        <p className="text-sm text-[#6E6A63]">Add a design to your bag before proceeding to checkout.</p>
        <Link
          to="/shop"
          className="inline-block px-8 py-3 bg-[#111111] text-white text-[11px] tracking-[0.2em] uppercase"
        >
          Browse Shop
        </Link>
      </div>
    );
  }

  const discountedSubtotal = Math.max(0, cart.subtotal - couponDiscount);
  const shippingFee = discountedSubtotal >= cart.free_shipping_threshold ? 0 : 149;
  const totalAmount = discountedSubtotal + shippingFee;

  const applyCoupon = async () => {
    if (!couponCode.trim()) return;
    try {
      const { data } = await api.post('/orders/validate-coupon', {
        code: couponCode.trim(),
        subtotal: cart.subtotal,
      });
      setCouponDiscount(data.discount_amount);
      setCouponApplied(data.code);
      showToast(`Coupon ${data.code} applied!`);
    } catch (err: any) {
      setCouponDiscount(0);
      setCouponApplied('');
      showToast(err.message, 'error');
    }
  };

  const handlePlaceOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const { data: order } = await api.post<Order>('/orders', {
        ...form,
        payment_method: paymentMethod,
        coupon_code: couponApplied || undefined,
        items: cart.items.map((i) => ({
          product_id: i.product_id,
          variant_id: i.variant_id || null,
          quantity: i.quantity,
        })),
      });

      if (paymentMethod === 'cod') {
        clearCartLocal();
        await refreshCart();
        navigate(`/order-status/${order.id}?result=success&method=cod`);
        return;
      }

      // Initialize Razorpay order securely on backend
      const { data: gw } = await api.post('/payments/create-order', {
        order_id: order.id,
      });

      if (gw.is_mock) {
        setMockPayment({
          order,
          providerOrderId: gw.provider_order_id,
          amountInr: gw.amount_inr,
        });
        setSubmitting(false);
        return;
      }

      const loaded = await loadRazorpayScript();
      if (!loaded) {
        showToast('Could not load Razorpay SDK. Please try again.', 'error');
        navigate(`/order-status/${order.id}?result=failed`);
        return;
      }

      const rzp = new window.Razorpay({
        key: gw.key_id,
        amount: gw.amount,
        currency: gw.currency,
        name: 'V³ (V Cube)',
        description: `Order ${order.order_number}`,
        order_id: gw.provider_order_id,
        prefill: {
          name: form.customer_name,
          email: form.customer_email,
          contact: form.customer_phone,
        },
        theme: { color: '#111111' },
        handler: async (resp: any) => {
          try {
            await api.post('/payments/verify', {
              order_id: order.id,
              provider_order_id: resp.razorpay_order_id,
              provider_payment_id: resp.razorpay_payment_id,
              provider_signature: resp.razorpay_signature,
            });
            clearCartLocal();
            await refreshCart();
            navigate(`/order-status/${order.id}?result=success`);
          } catch (verifyErr: any) {
            showToast(verifyErr.message, 'error');
            navigate(`/order-status/${order.id}?result=failed`);
          }
        },
        modal: {
          ondismiss: async () => {
            await api.post('/payments/failure', {
              order_id: order.id,
              reason: 'Customer closed Razorpay checkout window.',
            });
            navigate(`/order-status/${order.id}?result=failed`);
          },
        },
      });
      rzp.open();
    } catch (err: any) {
      showToast(err.message, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleMockSuccess = async () => {
    if (!mockPayment) return;
    setSubmitting(true);
    try {
      await api.post('/payments/verify', {
        order_id: mockPayment.order.id,
        provider_order_id: mockPayment.providerOrderId,
        provider_payment_id: `mock_pay_${Date.now()}`,
        provider_signature: 'dev_mock_verified',
      });
      clearCartLocal();
      await refreshCart();
      const oid = mockPayment.order.id;
      setMockPayment(null);
      navigate(`/order-status/${oid}?result=success&mock=true`);
    } catch (err: any) {
      showToast(err.message, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleMockFailure = async () => {
    if (!mockPayment) return;
    await api.post('/payments/failure', {
      order_id: mockPayment.order.id,
      reason: 'Simulated payment failure in development mock mode.',
    });
    const oid = mockPayment.order.id;
    setMockPayment(null);
    navigate(`/order-status/${oid}?result=failed&mock=true`);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-10 py-12 lg:py-16">
      <div className="mb-10">
        <p className="text-[11px] tracking-[0.24em] uppercase text-[#A68646]">Secure Checkout</p>
        <h1 className="font-serif text-4xl sm:text-5xl text-[#111111]">Complete Your Order</h1>
      </div>

      <form onSubmit={handlePlaceOrder} className="grid grid-cols-1 lg:grid-cols-12 gap-10">
        {/* Left Steps */}
        <div className="lg:col-span-7 space-y-8">
          {/* Step 1: Customer Information */}
          <section className="bg-white border border-[#E5E0D6] p-6 sm:p-8 space-y-5">
            <h2 className="font-serif text-2xl text-[#111111] flex items-center gap-3">
              <span className="w-7 h-7 bg-[#111111] text-[#C8A96A] text-xs font-sans flex items-center justify-center">
                1
              </span>
              Customer Information
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="sm:col-span-2">
                <label className="block text-[10px] tracking-[0.18em] uppercase text-[#6E6A63] mb-1.5">
                  Full Name *
                </label>
                <input
                  type="text"
                  required
                  value={form.customer_name}
                  onChange={(e) => setForm({ ...form, customer_name: e.target.value })}
                  className="w-full border border-[#D9D2C5] px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#111111]"
                />
              </div>
              <div>
                <label className="block text-[10px] tracking-[0.18em] uppercase text-[#6E6A63] mb-1.5">
                  Email Address *
                </label>
                <input
                  type="email"
                  required
                  value={form.customer_email}
                  onChange={(e) => setForm({ ...form, customer_email: e.target.value })}
                  className="w-full border border-[#D9D2C5] px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#111111]"
                />
              </div>
              <div>
                <label className="block text-[10px] tracking-[0.18em] uppercase text-[#6E6A63] mb-1.5">
                  Phone Number *
                </label>
                <input
                  type="tel"
                  required
                  value={form.customer_phone}
                  onChange={(e) => setForm({ ...form, customer_phone: e.target.value })}
                  className="w-full border border-[#D9D2C5] px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#111111]"
                />
              </div>
            </div>
          </section>

          {/* Step 2: Delivery Address */}
          <section className="bg-white border border-[#E5E0D6] p-6 sm:p-8 space-y-5">
            <h2 className="font-serif text-2xl text-[#111111] flex items-center gap-3">
              <span className="w-7 h-7 bg-[#111111] text-[#C8A96A] text-xs font-sans flex items-center justify-center">
                2
              </span>
              Delivery Address
            </h2>

            {savedAddresses.length > 0 && (
              <div className="flex flex-wrap gap-2 pb-2">
                {savedAddresses.map((a) => (
                  <button
                    key={a.id}
                    type="button"
                    onClick={() =>
                      setForm((f) => ({
                        ...f,
                        customer_name: a.full_name,
                        customer_phone: a.phone,
                        shipping_address_line1: a.address_line1,
                        shipping_address_line2: a.address_line2 || '',
                        shipping_city: a.city,
                        shipping_state: a.state,
                        shipping_postal_code: a.postal_code,
                        shipping_country: a.country,
                      }))
                    }
                    className="px-3 py-1.5 text-xs border border-[#C8A96A]/60 hover:bg-[#C8A96A] hover:text-white transition-colors"
                  >
                    Use {a.label}: {a.city}
                  </button>
                ))}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="sm:col-span-2">
                <label className="block text-[10px] tracking-[0.18em] uppercase text-[#6E6A63] mb-1.5">
                  Address Line 1 *
                </label>
                <input
                  type="text"
                  required
                  placeholder="House / Flat, Street, Area"
                  value={form.shipping_address_line1}
                  onChange={(e) => setForm({ ...form, shipping_address_line1: e.target.value })}
                  className="w-full border border-[#D9D2C5] px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#111111]"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-[10px] tracking-[0.18em] uppercase text-[#6E6A63] mb-1.5">
                  Landmark / Apartment (optional)
                </label>
                <input
                  type="text"
                  value={form.shipping_address_line2}
                  onChange={(e) => setForm({ ...form, shipping_address_line2: e.target.value })}
                  className="w-full border border-[#D9D2C5] px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#111111]"
                />
              </div>
              <div>
                <label className="block text-[10px] tracking-[0.18em] uppercase text-[#6E6A63] mb-1.5">
                  City *
                </label>
                <input
                  type="text"
                  required
                  value={form.shipping_city}
                  onChange={(e) => setForm({ ...form, shipping_city: e.target.value })}
                  className="w-full border border-[#D9D2C5] px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#111111]"
                />
              </div>
              <div>
                <label className="block text-[10px] tracking-[0.18em] uppercase text-[#6E6A63] mb-1.5">
                  State *
                </label>
                <input
                  type="text"
                  required
                  value={form.shipping_state}
                  onChange={(e) => setForm({ ...form, shipping_state: e.target.value })}
                  className="w-full border border-[#D9D2C5] px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#111111]"
                />
              </div>
              <div>
                <label className="block text-[10px] tracking-[0.18em] uppercase text-[#6E6A63] mb-1.5">
                  Postal Code *
                </label>
                <input
                  type="text"
                  required
                  value={form.shipping_postal_code}
                  onChange={(e) => setForm({ ...form, shipping_postal_code: e.target.value })}
                  className="w-full border border-[#D9D2C5] px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#111111]"
                />
              </div>
              <div>
                <label className="block text-[10px] tracking-[0.18em] uppercase text-[#6E6A63] mb-1.5">
                  Country *
                </label>
                <input
                  type="text"
                  required
                  value={form.shipping_country}
                  onChange={(e) => setForm({ ...form, shipping_country: e.target.value })}
                  className="w-full border border-[#D9D2C5] px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#111111]"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-[10px] tracking-[0.18em] uppercase text-[#6E6A63] mb-1.5">
                  Delivery / Tailoring Notes (optional)
                </label>
                <textarea
                  rows={2}
                  value={form.notes}
                  onChange={(e) => setForm({ ...form, notes: e.target.value })}
                  className="w-full border border-[#D9D2C5] px-3.5 py-2 text-sm focus:outline-none focus:border-[#111111]"
                />
              </div>
            </div>
          </section>

          {/* Step 3: Payment Method */}
          <section className="bg-white border border-[#E5E0D6] p-6 sm:p-8 space-y-5">
            <h2 className="font-serif text-2xl text-[#111111] flex items-center gap-3">
              <span className="w-7 h-7 bg-[#111111] text-[#C8A96A] text-xs font-sans flex items-center justify-center">
                3
              </span>
              Payment Method
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <button
                type="button"
                onClick={() => setPaymentMethod('razorpay')}
                className={`p-5 border text-left transition-all ${
                  paymentMethod === 'razorpay'
                    ? 'border-[#111111] bg-[#111111] text-white'
                    : 'border-[#D9D2C5] bg-white hover:border-[#111111]'
                }`}
              >
                <CreditCard
                  className={`w-5 h-5 mb-2.5 ${
                    paymentMethod === 'razorpay' ? 'text-[#C8A96A]' : 'text-[#111111]'
                  }`}
                />
                <p className="text-xs tracking-[0.16em] uppercase font-semibold">
                  Razorpay Online
                </p>
                <p
                  className={`text-[11px] mt-1 ${
                    paymentMethod === 'razorpay' ? 'text-white/70' : 'text-[#6E6A63]'
                  }`}
                >
                  UPI, Cards, NetBanking · Verified on server
                </p>
              </button>

              <button
                type="button"
                onClick={() => setPaymentMethod('cod')}
                className={`p-5 border text-left transition-all ${
                  paymentMethod === 'cod'
                    ? 'border-[#111111] bg-[#111111] text-white'
                    : 'border-[#D9D2C5] bg-white hover:border-[#111111]'
                }`}
              >
                <Banknote
                  className={`w-5 h-5 mb-2.5 ${
                    paymentMethod === 'cod' ? 'text-[#C8A96A]' : 'text-[#111111]'
                  }`}
                />
                <p className="text-xs tracking-[0.16em] uppercase font-semibold">
                  Cash on Delivery
                </p>
                <p
                  className={`text-[11px] mt-1 ${
                    paymentMethod === 'cod' ? 'text-white/70' : 'text-[#6E6A63]'
                  }`}
                >
                  Pay comfortably upon delivery
                </p>
              </button>
            </div>
          </section>
        </div>

        {/* Right Summary */}
        <aside className="lg:col-span-5">
          <div className="bg-white border border-[#E5E0D6] p-6 sm:p-8 space-y-5 sticky top-24">
            <h2 className="font-serif text-2xl text-[#111111] pb-3 border-b border-[#E5E0D6]">
              Order Summary
            </h2>

            <div className="max-h-72 overflow-y-auto space-y-3 pr-1">
              {cart.items.map((item) => (
                <div key={item.id} className="flex items-center gap-3.5">
                  <img
                    src={resolveMediaUrl(item.image)}
                    alt={item.name}
                    className="w-14 h-18 object-cover object-top bg-[#F2EFE9]"
                  />
                  <div className="flex-1 min-w-0">
                    <p className="font-serif text-base text-[#111111] truncate">{item.name}</p>
                    <p className="text-[11px] text-[#6E6A63]">
                      Qty {item.quantity}
                      {item.variant_label ? ` · ${item.variant_label}` : ''}
                    </p>
                  </div>
                  <span className="text-xs font-semibold">{formatPrice(item.line_total)}</span>
                </div>
              ))}
            </div>

            <div className="flex gap-2 pt-3 border-t border-[#E5E0D6]">
              <input
                type="text"
                value={couponCode}
                onChange={(e) => setCouponCode(e.target.value.toUpperCase())}
                placeholder="Coupon code (V3WELCOME)"
                className="flex-1 border border-[#D9D2C5] px-3 py-2 text-xs uppercase focus:outline-none focus:border-[#111111]"
              />
              <button
                type="button"
                onClick={applyCoupon}
                className="px-4 py-2 border border-[#111111] text-[10px] tracking-[0.16em] uppercase hover:bg-[#111111] hover:text-white transition-colors inline-flex items-center gap-1"
              >
                <Tag className="w-3 h-3" /> Apply
              </button>
            </div>

            <div className="space-y-2 text-sm pt-3 border-t border-[#E5E0D6]">
              <div className="flex justify-between text-[#6E6A63]">
                <span>Subtotal</span>
                <span className="text-[#111111]">{formatPrice(cart.subtotal)}</span>
              </div>
              {couponDiscount > 0 && (
                <div className="flex justify-between text-emerald-700 text-xs">
                  <span>Discount ({couponApplied})</span>
                  <span>−{formatPrice(couponDiscount)}</span>
                </div>
              )}
              <div className="flex justify-between text-[#6E6A63]">
                <span>Shipping</span>
                <span>{shippingFee === 0 ? 'Complimentary' : formatPrice(shippingFee)}</span>
              </div>
              <div className="flex justify-between pt-3 border-t border-[#E5E0D6] text-lg font-semibold text-[#111111]">
                <span>Total Payable</span>
                <span>{formatPrice(totalAmount)}</span>
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-4 bg-[#111111] text-white text-[11px] tracking-[0.22em] uppercase font-semibold hover:bg-[#C8A96A] transition-colors flex items-center justify-center gap-2 disabled:opacity-60"
            >
              <Lock className="w-3.5 h-3.5" />
              {submitting
                ? 'Processing…'
                : paymentMethod === 'cod'
                ? 'Place COD Order'
                : `Pay ${formatPrice(totalAmount)}`}
            </button>

            <div className="flex items-center justify-center gap-2 text-[11px] text-[#6E6A63]">
              <ShieldCheck className="w-4 h-4 text-[#C8A96A]" />
              <span>Encrypted checkout · Signature verified</span>
            </div>
          </div>
        </aside>
      </form>

      {/* Clearly labelled Development Mock Payment Modal */}
      {mockPayment && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-[2px] flex items-center justify-center p-4">
          <div className="bg-[#FAF9F6] border border-[#C8A96A] max-w-md w-full p-7 shadow-2xl space-y-5">
            <div className="flex items-start gap-3 bg-amber-50 border border-amber-200 p-3.5 text-xs text-amber-900">
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-amber-700" />
              <div>
                <p className="font-semibold uppercase tracking-wider text-[10px]">
                  Development Mock Payment Mode
                </p>
                <p className="mt-1">
                  Razorpay API credentials are not configured in <code>backend/.env</code>. This
                  sandbox simulates backend verification — no real money is charged.
                </p>
              </div>
            </div>
            <div className="space-y-1 text-center">
              <p className="text-[11px] tracking-[0.2em] uppercase text-[#6E6A63]">
                Order {mockPayment.order.order_number}
              </p>
              <p className="font-serif text-4xl text-[#111111]">
                {formatPrice(mockPayment.amountInr)}
              </p>
            </div>
            <div className="space-y-2.5">
              <button
                type="button"
                disabled={submitting}
                onClick={handleMockSuccess}
                className="w-full py-3.5 bg-[#111111] text-white text-[11px] tracking-[0.2em] uppercase font-semibold hover:bg-emerald-800 transition-colors flex items-center justify-center gap-2"
              >
                <CheckCircle2 className="w-4 h-4" /> Simulate Verified Payment
              </button>
              <button
                type="button"
                disabled={submitting}
                onClick={handleMockFailure}
                className="w-full py-3 border border-rose-300 text-rose-700 text-[11px] tracking-[0.18em] uppercase font-medium hover:bg-rose-50 transition-colors"
              >
                Simulate Failed Payment
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
