import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, Minus, Plus, ShoppingBag, Tag, Trash2 } from 'lucide-react';
import { useCart } from '../context/CartContext';
import { useToast } from '../context/ToastContext';
import api from '../services/api';
import { formatPrice, resolveMediaUrl } from '../utils/format';

export const CartPage: React.FC = () => {
  const { cart, updateQuantity, removeItem } = useCart();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [couponInput, setCouponInput] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState<{
    code: string;
    description?: string;
    discount_amount: number;
  } | null>(null);
  const [applying, setApplying] = useState(false);

  const handleApplyCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!couponInput.trim()) return;
    setApplying(true);
    try {
      const { data } = await api.post('/orders/validate-coupon', {
        code: couponInput.trim(),
        subtotal: cart.subtotal,
      });
      setAppliedCoupon(data);
      showToast(`Coupon ${data.code} applied!`);
    } catch (err: any) {
      setAppliedCoupon(null);
      showToast(err.message, 'error');
    } finally {
      setApplying(false);
    }
  };

  if (cart.items.length === 0) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-24 text-center space-y-5">
        <ShoppingBag className="w-12 h-12 mx-auto text-[#C8A96A]" strokeWidth={1.3} />
        <h1 className="font-serif text-4xl text-[#111111]">Your Shopping Bag Is Empty</h1>
        <p className="text-sm text-[#6E6A63] max-w-md mx-auto">
          Discover our curated collection of handwoven silk sarees, architectural couture gowns, and
          festive ensembles.
        </p>
        <Link
          to="/shop"
          className="inline-flex items-center gap-2 px-8 py-3.5 bg-[#111111] text-white text-[11px] tracking-[0.2em] uppercase hover:bg-[#C8A96A] transition-colors"
        >
          Explore Collection <ArrowRight className="w-4 h-4" />
        </Link>
      </div>
    );
  }

  const discount = appliedCoupon ? appliedCoupon.discount_amount : 0;
  const discountedSubtotal = Math.max(0, cart.subtotal - discount);
  const shipping = discountedSubtotal >= cart.free_shipping_threshold ? 0 : 149;
  const finalTotal = discountedSubtotal + shipping;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-10 py-12 lg:py-16">
      <div className="mb-10">
        <p className="text-[11px] tracking-[0.24em] uppercase text-[#A68646]">Review Selection</p>
        <h1 className="font-serif text-4xl sm:text-5xl text-[#111111]">
          Shopping Bag ({cart.item_count})
        </h1>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
        {/* Items List */}
        <div className="lg:col-span-8 bg-white border border-[#E5E0D6] divide-y divide-[#E5E0D6]">
          {cart.items.map((item) => (
            <div key={item.id} className="p-5 sm:p-6 flex flex-col sm:flex-row gap-5">
              <Link
                to={`/product/${item.slug}`}
                className="w-24 h-32 bg-[#F2EFE9] overflow-hidden shrink-0"
              >
                <img
                  src={resolveMediaUrl(item.image)}
                  alt={item.name}
                  className="w-full h-full object-cover object-top"
                />
              </Link>
              <div className="flex-1 flex flex-col justify-between gap-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="space-y-1">
                    <Link
                      to={`/product/${item.slug}`}
                      className="font-serif text-2xl text-[#111111] hover:text-[#C8A96A] transition-colors"
                    >
                      {item.name}
                    </Link>
                    {item.variant_label && (
                      <p className="text-xs text-[#6E6A63]">Option: {item.variant_label}</p>
                    )}
                    <div className="flex items-baseline gap-2 pt-1">
                      <span className="text-sm font-semibold">{formatPrice(item.unit_price)}</span>
                      {item.original_price > item.unit_price && (
                        <span className="text-xs text-[#6E6A63] line-through">
                          {formatPrice(item.original_price)}
                        </span>
                      )}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => removeItem(item.id)}
                    className="p-2 text-[#9A948A] hover:text-rose-700"
                    aria-label="Remove item"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>

                <div className="flex items-center justify-between">
                  <div className="inline-flex items-center border border-[#D9D2C5]">
                    <button
                      type="button"
                      onClick={() => updateQuantity(item.id, item.quantity - 1)}
                      className="w-9 h-9 flex items-center justify-center hover:bg-[#111111] hover:text-white transition-colors"
                    >
                      <Minus className="w-3.5 h-3.5" />
                    </button>
                    <span className="w-10 text-center text-sm font-medium">{item.quantity}</span>
                    <button
                      type="button"
                      onClick={() => updateQuantity(item.id, item.quantity + 1)}
                      className="w-9 h-9 flex items-center justify-center hover:bg-[#111111] hover:text-white transition-colors"
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <span className="text-lg font-semibold text-[#111111]">
                    {formatPrice(item.line_total)}
                  </span>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Summary */}
        <aside className="lg:col-span-4 space-y-6">
          <div className="bg-white border border-[#E5E0D6] p-6 space-y-5">
            <h2 className="font-serif text-2xl text-[#111111] pb-3 border-b border-[#E5E0D6]">
              Order Summary
            </h2>

            <form onSubmit={handleApplyCoupon} className="space-y-2">
              <label className="text-[10px] tracking-[0.2em] uppercase text-[#6E6A63] flex items-center gap-1.5">
                <Tag className="w-3 h-3 text-[#C8A96A]" /> Promo Code
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={couponInput}
                  onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
                  placeholder="V3WELCOME"
                  className="flex-1 border border-[#D9D2C5] px-3 py-2 text-xs uppercase focus:outline-none focus:border-[#111111]"
                />
                <button
                  type="submit"
                  disabled={applying}
                  className="px-4 py-2 bg-[#111111] text-white text-[10px] tracking-[0.16em] uppercase hover:bg-[#C8A96A] transition-colors"
                >
                  Apply
                </button>
              </div>
              {appliedCoupon && (
                <p className="text-[11px] text-emerald-700">
                  {appliedCoupon.code} applied (−{formatPrice(appliedCoupon.discount_amount)})
                </p>
              )}
              <p className="text-[10px] text-[#6E6A63]">
                Try <span className="font-semibold text-[#111111]">V3WELCOME</span> or{' '}
                <span className="font-semibold text-[#111111]">GOLD1500</span>
              </p>
            </form>

            <div className="space-y-2.5 text-sm pt-2 border-t border-[#E5E0D6]">
              <div className="flex justify-between text-[#6E6A63]">
                <span>Total MRP</span>
                <span>{formatPrice(cart.total_mrp)}</span>
              </div>
              {cart.product_savings > 0 && (
                <div className="flex justify-between text-emerald-700 text-xs">
                  <span>Product Discount</span>
                  <span>−{formatPrice(cart.product_savings)}</span>
                </div>
              )}
              <div className="flex justify-between text-[#111111]">
                <span>Subtotal</span>
                <span className="font-medium">{formatPrice(cart.subtotal)}</span>
              </div>
              {discount > 0 && (
                <div className="flex justify-between text-emerald-700">
                  <span>Coupon ({appliedCoupon?.code})</span>
                  <span>−{formatPrice(discount)}</span>
                </div>
              )}
              <div className="flex justify-between text-[#6E6A63]">
                <span>Shipping</span>
                <span>{shipping === 0 ? 'Complimentary' : formatPrice(shipping)}</span>
              </div>
              <div className="flex justify-between pt-3 border-t border-[#E5E0D6] text-lg font-semibold text-[#111111]">
                <span>Final Total</span>
                <span>{formatPrice(finalTotal)}</span>
              </div>
            </div>

            <button
              type="button"
              onClick={() =>
                navigate('/checkout', {
                  state: { couponCode: appliedCoupon?.code || '' },
                })
              }
              className="w-full py-3.5 bg-[#111111] text-white text-[11px] tracking-[0.22em] uppercase font-semibold hover:bg-[#C8A96A] transition-colors flex items-center justify-center gap-2"
            >
              Proceed To Checkout <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </aside>
      </div>
    </div>
  );
};
