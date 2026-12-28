import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Package } from 'lucide-react';
import api from '../services/api';
import { Order } from '../types';
import { useToast } from '../context/ToastContext';
import {
  formatDate,
  formatPrice,
  formatStatusLabel,
  getStatusBadgeStyle,
  resolveMediaUrl,
} from '../utils/format';

export const OrdersPage: React.FC = () => {
  const { showToast } = useToast();
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);

  const loadOrders = async () => {
    setLoading(true);
    try {
      const { data } = await api.get<{ items: Order[] }>('/orders');
      setOrders(data.items || []);
    } catch (err: any) {
      showToast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadOrders();
  }, []);

  const handleCancel = async (orderId: number) => {
    if (!window.confirm('Are you sure you wish to cancel this order?')) return;
    try {
      await api.put(`/orders/${orderId}/cancel`);
      showToast('Order cancelled successfully', 'info');
      await loadOrders();
    } catch (err: any) {
      showToast(err.message, 'error');
    }
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-10 py-12 lg:py-16 space-y-8">
      <div>
        <p className="text-[11px] tracking-[0.24em] uppercase text-[#A68646]">Order History</p>
        <h1 className="font-serif text-4xl sm:text-5xl text-[#111111]">My Orders</h1>
      </div>

      {loading ? (
        <div className="space-y-4">
          <div className="h-36 skeleton" />
          <div className="h-36 skeleton" />
        </div>
      ) : orders.length === 0 ? (
        <div className="py-20 text-center bg-white border border-dashed border-[#D9D2C5] space-y-4">
          <Package className="w-11 h-11 mx-auto text-[#C8A96A]" strokeWidth={1.3} />
          <p className="font-serif text-3xl text-[#111111]">No orders placed yet</p>
          <p className="text-sm text-[#6E6A63]">Your curated purchases and tracking updates will appear here.</p>
          <Link
            to="/shop"
            className="inline-block px-8 py-3 bg-[#111111] text-white text-[11px] tracking-[0.2em] uppercase"
          >
            Start Shopping
          </Link>
        </div>
      ) : (
        <div className="space-y-5">
          {orders.map((order) => (
            <div key={order.id} className="bg-white border border-[#E5E0D6] p-6 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-[#EFECE6]">
                <div className="space-y-0.5">
                  <p className="text-xs font-semibold text-[#111111]">{order.order_number}</p>
                  <p className="text-[11px] text-[#6E6A63]">Placed on {formatDate(order.created_at)}</p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className={`px-2.5 py-1 text-[10px] tracking-[0.14em] uppercase border font-medium ${getStatusBadgeStyle(
                      order.status
                    )}`}
                  >
                    {formatStatusLabel(order.status)}
                  </span>
                  <span
                    className={`px-2.5 py-1 text-[10px] tracking-[0.14em] uppercase border font-medium ${getStatusBadgeStyle(
                      order.payment_status
                    )}`}
                  >
                    {formatStatusLabel(order.payment_status)}
                  </span>
                </div>
              </div>

              <div className="flex flex-wrap gap-3">
                {order.items.slice(0, 4).map((item) => (
                  <div key={item.id} className="flex items-center gap-3 pr-4">
                    <img
                      src={resolveMediaUrl(item.product_image)}
                      alt={item.product_name}
                      className="w-12 h-16 object-cover object-top bg-[#F2EFE9]"
                    />
                    <div className="text-xs">
                      <p className="font-serif text-base text-[#111111] line-clamp-1">{item.product_name}</p>
                      <p className="text-[#6E6A63]">Qty {item.quantity} · {formatPrice(item.unit_price)}</p>
                    </div>
                  </div>
                ))}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-4 pt-3 border-t border-[#EFECE6]">
                <div>
                  <span className="text-xs text-[#6E6A63] mr-2">Total:</span>
                  <span className="text-base font-semibold text-[#111111]">
                    {formatPrice(order.total_amount)}
                  </span>
                  {order.tracking_number && (
                    <span className="ml-4 text-[11px] text-[#6E6A63]">
                      Tracking: <strong className="text-[#111111]">{order.tracking_number}</strong>
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-3">
                  {['pending', 'confirmed', 'processing'].includes(order.status) && (
                    <button
                      type="button"
                      onClick={() => handleCancel(order.id)}
                      className="text-[11px] tracking-[0.14em] uppercase text-rose-700 hover:underline"
                    >
                      Cancel Order
                    </button>
                  )}
                  <Link
                    to={`/orders/${order.id}`}
                    className="inline-flex items-center gap-1.5 text-[11px] tracking-[0.18em] uppercase font-semibold text-[#111111] hover:text-[#C8A96A]"
                  >
                    View Details <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
