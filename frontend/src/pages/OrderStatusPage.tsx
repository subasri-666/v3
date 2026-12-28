import React, { useEffect, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { AlertCircle, CheckCircle2, Package } from 'lucide-react';
import api from '../services/api';
import { Order } from '../types';
import { formatPrice, formatStatusLabel } from '../utils/format';

export const OrderStatusPage: React.FC = () => {
  const { orderId } = useParams<{ orderId: string }>();
  const [searchParams] = useSearchParams();
  const result = searchParams.get('result') || 'success';
  const isMock = searchParams.get('mock') === 'true';
  const [order, setOrder] = useState<Order | null>(null);

  useEffect(() => {
    if (!orderId) return;
    api
      .get<Order>(`/orders/${orderId}`)
      .then(({ data }) => setOrder(data))
      .catch(() => {});
  }, [orderId]);

  const success = result === 'success';

  return (
    <div className="max-w-2xl mx-auto px-4 py-16 sm:py-24">
      <div className="bg-white border border-[#E5E0D6] p-8 sm:p-12 text-center space-y-6">
        {success ? (
          <CheckCircle2 className="w-14 h-14 mx-auto text-emerald-700" strokeWidth={1.4} />
        ) : (
          <AlertCircle className="w-14 h-14 mx-auto text-rose-700" strokeWidth={1.4} />
        )}

        <div className="space-y-2">
          <p className="text-[11px] tracking-[0.26em] uppercase text-[#A68646]">
            {success ? 'Thank You For Choosing V³' : 'Payment Incomplete'}
          </p>
          <h1 className="font-serif text-4xl text-[#111111]">
            {success ? 'Order Confirmed' : 'Payment Was Not Completed'}
          </h1>
          <p className="text-sm text-[#6E6A63] max-w-md mx-auto">
            {success
              ? 'Your handcrafted selection is now being prepared at the V³ atelier.'
              : 'Your order is saved with pending payment status. No funds were captured.'}
          </p>
        </div>

        {isMock && (
          <div className="bg-amber-50 border border-amber-200 text-amber-900 text-xs px-4 py-2.5">
            Simulated in <strong>Development Mock Payment Mode</strong> — not a real bank charge.
          </div>
        )}

        {order && (
          <div className="text-left bg-[#FAF9F6] border border-[#E5E0D6] p-5 space-y-2 text-xs">
            <div className="flex justify-between">
              <span className="text-[#6E6A63]">Order Number</span>
              <span className="font-semibold text-[#111111]">{order.order_number}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#6E6A63]">Order Status</span>
              <span className="font-medium text-[#111111]">{formatStatusLabel(order.status)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#6E6A63]">Payment Status</span>
              <span className="font-medium text-[#111111]">
                {formatStatusLabel(order.payment_status)}
              </span>
            </div>
            <div className="flex justify-between pt-2 border-t border-[#E5E0D6] text-sm font-semibold">
              <span>Total</span>
              <span>{formatPrice(order.total_amount)}</span>
            </div>
          </div>
        )}

        <div className="flex flex-col sm:flex-row gap-3 justify-center pt-2">
          <Link
            to="/orders"
            className="inline-flex items-center justify-center gap-2 px-7 py-3 bg-[#111111] text-white text-[11px] tracking-[0.2em] uppercase hover:bg-[#C8A96A] transition-colors"
          >
            <Package className="w-4 h-4" /> View My Orders
          </Link>
          <Link
            to="/shop"
            className="inline-flex items-center justify-center px-7 py-3 border border-[#111111] text-[#111111] text-[11px] tracking-[0.2em] uppercase hover:bg-[#F2EFE9] transition-colors"
          >
            Continue Shopping
          </Link>
        </div>
      </div>
    </div>
  );
};
