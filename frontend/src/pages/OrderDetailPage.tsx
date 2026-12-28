import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, CheckCircle2, Truck } from 'lucide-react';
import api from '../services/api';
import { Order } from '../types';
import {
  formatDate,
  formatPrice,
  formatStatusLabel,
  getStatusBadgeStyle,
  resolveMediaUrl,
} from '../utils/format';

const STEPS = ['pending', 'confirmed', 'processing', 'shipped', 'delivered'];

export const OrderDetailPage: React.FC = () => {
  const { orderId } = useParams<{ orderId: string }>();
  const [order, setOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!orderId) return;
    api
      .get<Order>(`/orders/${orderId}`)
      .then(({ data }) => setOrder(data))
      .finally(() => setLoading(false));
  }, [orderId]);

  if (loading) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-16">
        <div className="h-64 skeleton" />
      </div>
    );
  }

  if (!order) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-24 text-center space-y-4">
        <h1 className="font-serif text-4xl">Order not found</h1>
        <Link to="/orders" className="underline">Back to My Orders</Link>
      </div>
    );
  }

  const currentIdx = STEPS.indexOf(order.status);

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-10 py-12 lg:py-16 space-y-8">
      <Link
        to="/orders"
        className="inline-flex items-center gap-2 text-[11px] tracking-[0.2em] uppercase text-[#6E6A63] hover:text-[#111111]"
      >
        <ArrowLeft className="w-3.5 h-3.5" /> Back to My Orders
      </Link>

      <div className="bg-white border border-[#E5E0D6] p-6 sm:p-8 space-y-6">
        <div className="flex flex-wrap items-start justify-between gap-4 pb-5 border-b border-[#E5E0D6]">
          <div>
            <p className="text-[11px] tracking-[0.2em] uppercase text-[#A68646]">Order Summary</p>
            <h1 className="font-serif text-3xl text-[#111111]">{order.order_number}</h1>
            <p className="text-xs text-[#6E6A63] mt-1">Placed {formatDate(order.created_at)}</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <span className={`px-3 py-1 text-[10px] tracking-[0.14em] uppercase border ${getStatusBadgeStyle(order.status)}`}>
              {formatStatusLabel(order.status)}
            </span>
            <span className={`px-3 py-1 text-[10px] tracking-[0.14em] uppercase border ${getStatusBadgeStyle(order.payment_status)}`}>
              {formatStatusLabel(order.payment_status)}
            </span>
          </div>
        </div>

        {/* Tracking Timeline */}
        {currentIdx >= 0 && (
          <div className="py-4">
            <div className="flex items-center justify-between relative">
              <div className="absolute inset-x-0 top-3.5 h-0.5 bg-[#E5E0D6]" />
              {STEPS.map((st, idx) => {
                const done = idx <= currentIdx;
                return (
                  <div key={st} className="relative z-10 flex flex-col items-center gap-2">
                    <div
                      className={`w-7 h-7 rounded-full flex items-center justify-center border ${
                        done
                          ? 'bg-[#111111] border-[#111111] text-[#C8A96A]'
                          : 'bg-white border-[#D9D2C5] text-[#B8B2A6]'
                      }`}
                    >
                      <CheckCircle2 className="w-4 h-4" />
                    </div>
                    <span className="text-[9px] sm:text-[10px] tracking-[0.14em] uppercase text-[#5C5852]">
                      {st}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {order.tracking_number && (
          <div className="bg-[#FAF9F6] border border-[#E5E0D6] p-4 flex items-center gap-3 text-xs">
            <Truck className="w-4 h-4 text-[#C8A96A]" />
            <span>
              Shipped via <strong>{order.courier_name || 'Express Courier'}</strong> · Tracking ID:{' '}
              <strong>{order.tracking_number}</strong>
            </span>
          </div>
        )}

        {/* Items */}
        <div className="divide-y divide-[#EFECE6]">
          {order.items.map((item) => (
            <div key={item.id} className="py-4 flex items-center gap-4">
              <img
                src={resolveMediaUrl(item.product_image)}
                alt={item.product_name}
                className="w-16 h-20 object-cover object-top bg-[#F2EFE9]"
              />
              <div className="flex-1">
                <p className="font-serif text-lg text-[#111111]">{item.product_name}</p>
                <p className="text-xs text-[#6E6A63]">
                  Qty {item.quantity}
                  {item.variant_label ? ` · ${item.variant_label}` : ''}
                </p>
              </div>
              <span className="text-sm font-semibold">{formatPrice(item.line_total)}</span>
            </div>
          ))}
        </div>

        {/* Address & Totals */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 pt-5 border-t border-[#E5E0D6] text-xs">
          <div className="space-y-1 text-[#5C5852]">
            <p className="text-[10px] tracking-[0.2em] uppercase text-[#111111] font-semibold mb-2">
              Shipping Address
            </p>
            <p className="font-semibold text-[#111111]">{order.customer_name}</p>
            <p>{order.shipping_address_line1}</p>
            {order.shipping_address_line2 && <p>{order.shipping_address_line2}</p>}
            <p>
              {order.shipping_city}, {order.shipping_state} {order.shipping_postal_code}
            </p>
            <p>{order.shipping_country}</p>
            <p>{order.customer_phone}</p>
          </div>
          <div className="space-y-2">
            <div className="flex justify-between text-[#6E6A63]">
              <span>Subtotal</span>
              <span>{formatPrice(order.subtotal)}</span>
            </div>
            {order.discount_amount > 0 && (
              <div className="flex justify-between text-emerald-700">
                <span>Discount ({order.coupon_code})</span>
                <span>−{formatPrice(order.discount_amount)}</span>
              </div>
            )}
            <div className="flex justify-between text-[#6E6A63]">
              <span>Shipping</span>
              <span>{order.shipping_fee === 0 ? 'Complimentary' : formatPrice(order.shipping_fee)}</span>
            </div>
            <div className="flex justify-between pt-2 border-t border-[#E5E0D6] text-base font-semibold text-[#111111]">
              <span>Total</span>
              <span>{formatPrice(order.total_amount)}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
