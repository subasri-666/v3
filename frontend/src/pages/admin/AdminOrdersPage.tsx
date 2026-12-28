import React, { useEffect, useState } from 'react';
import api from '../../services/api';
import { Order } from '../../types';
import { useToast } from '../../context/ToastContext';
import {
  formatDate,
  formatPrice,
  formatStatusLabel,
  getStatusBadgeStyle,
} from '../../utils/format';

const STATUSES = ['pending', 'confirmed', 'processing', 'shipped', 'delivered', 'cancelled', 'refunded'];

export const AdminOrdersPage: React.FC = () => {
  const { showToast } = useToast();
  const [orders, setOrders] = useState<Order[]>([]);
  const [filter, setFilter] = useState('all');
  const [selected, setSelected] = useState<Order | null>(null);
  const [editStatus, setEditStatus] = useState('');
  const [tracking, setTracking] = useState('');
  const [courier, setCourier] = useState('');

  const loadOrders = async () => {
    const { data } = await api.get<{ items: Order[] }>('/admin/orders', {
      params: { status_filter: filter },
    });
    setOrders(data.items || []);
  };

  useEffect(() => {
    loadOrders();
  }, [filter]);

  const openOrder = (o: Order) => {
    setSelected(o);
    setEditStatus(o.status);
    setTracking(o.tracking_number || '');
    setCourier(o.courier_name || '');
  };

  const handleSave = async () => {
    if (!selected) return;
    try {
      await api.put(`/admin/orders/${selected.id}/status`, {
        status: editStatus,
        tracking_number: tracking,
        courier_name: courier,
      });
      showToast('Order updated');
      setSelected(null);
      await loadOrders();
    } catch (err: any) {
      showToast(err.message, 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[11px] tracking-[0.22em] uppercase text-[#A68646]">Fulfillment</p>
          <h1 className="font-serif text-3xl sm:text-4xl text-[#111111]">Order Management</h1>
        </div>
        <select
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
          className="bg-white border border-[#D9D2C5] px-3 py-2 text-xs uppercase tracking-wider"
        >
          <option value="all">All Statuses</option>
          {STATUSES.map((s) => (
            <option key={s} value={s}>
              {formatStatusLabel(s)}
            </option>
          ))}
        </select>
      </div>

      <div className="bg-white border border-[#E5E0D6] overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead>
            <tr className="border-b border-[#E5E0D6] text-[10px] tracking-[0.16em] uppercase text-[#6E6A63] bg-[#FAF9F6]">
              <th className="py-3.5 px-4">Order</th>
              <th className="py-3.5 px-4">Customer</th>
              <th className="py-3.5 px-4">Date</th>
              <th className="py-3.5 px-4">Status</th>
              <th className="py-3.5 px-4">Payment</th>
              <th className="py-3.5 px-4 text-right">Total</th>
              <th className="py-3.5 px-4 text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#EFECE6]">
            {orders.map((o) => (
              <tr key={o.id} className="hover:bg-[#FAF9F6]">
                <td className="py-3.5 px-4 font-semibold">{o.order_number}</td>
                <td className="py-3.5 px-4">
                  <p className="font-medium text-[#111111]">{o.customer_name}</p>
                  <p className="text-[10px] text-[#6E6A63]">{o.customer_email}</p>
                </td>
                <td className="py-3.5 px-4 text-[#6E6A63]">{formatDate(o.created_at)}</td>
                <td className="py-3.5 px-4">
                  <span className={`px-2 py-0.5 border text-[10px] uppercase ${getStatusBadgeStyle(o.status)}`}>
                    {formatStatusLabel(o.status)}
                  </span>
                </td>
                <td className="py-3.5 px-4">
                  <span className={`px-2 py-0.5 border text-[10px] uppercase ${getStatusBadgeStyle(o.payment_status)}`}>
                    {formatStatusLabel(o.payment_status)}
                  </span>
                </td>
                <td className="py-3.5 px-4 text-right font-semibold">{formatPrice(o.total_amount)}</td>
                <td className="py-3.5 px-4 text-right">
                  <button
                    type="button"
                    onClick={() => openOrder(o)}
                    className="px-3 py-1.5 border border-[#111111] text-[10px] tracking-[0.14em] uppercase hover:bg-[#111111] hover:text-white transition-colors"
                  >
                    Manage
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {selected && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white border border-[#E5E0D6] max-w-lg w-full p-6 sm:p-8 space-y-5">
            <h2 className="font-serif text-3xl text-[#111111]">Order {selected.order_number}</h2>
            <div className="text-xs text-[#5C5852] space-y-1 bg-[#FAF9F6] p-4 border border-[#E5E0D6]">
              <p className="font-semibold text-[#111111]">{selected.customer_name} · {selected.customer_phone}</p>
              <p>{selected.shipping_address_line1}, {selected.shipping_city}, {selected.shipping_state} {selected.shipping_postal_code}</p>
              <p className="pt-1">Method: <strong>{selected.payment_method.toUpperCase()}</strong> · Total: <strong>{formatPrice(selected.total_amount)}</strong></p>
            </div>
            <div className="space-y-3 text-xs">
              <div>
                <label className="block text-[10px] tracking-wider uppercase text-[#6E6A63] mb-1">Order Status</label>
                <select value={editStatus} onChange={(e) => setEditStatus(e.target.value)} className="w-full border border-[#D9D2C5] px-3 py-2 bg-white">
                  {STATUSES.map((s) => <option key={s} value={s}>{formatStatusLabel(s)}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-[10px] tracking-wider uppercase text-[#6E6A63] mb-1">Courier Name</label>
                <input type="text" placeholder="BlueDart Luxury / DHL" value={courier} onChange={(e) => setCourier(e.target.value)} className="w-full border border-[#D9D2C5] px-3 py-2" />
              </div>
              <div>
                <label className="block text-[10px] tracking-wider uppercase text-[#6E6A63] mb-1">Tracking Number</label>
                <input type="text" placeholder="Tracking ID" value={tracking} onChange={(e) => setTracking(e.target.value)} className="w-full border border-[#D9D2C5] px-3 py-2" />
              </div>
            </div>
            <div className="flex justify-end gap-3 pt-3 border-t border-[#E5E0D6]">
              <button type="button" onClick={() => setSelected(null)} className="px-4 py-2 border border-[#D9D2C5] text-xs">Close</button>
              <button type="button" onClick={handleSave} className="px-6 py-2 bg-[#111111] text-white text-[10px] tracking-[0.18em] uppercase hover:bg-[#C8A96A]">Update Order</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
