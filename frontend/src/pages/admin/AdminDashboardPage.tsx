import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  CheckCircle2,
  Clock,
  DollarSign,
  Mail,
  Package,
  ShoppingBag,
  Users,
} from 'lucide-react';
import api from '../../services/api';
import { Order } from '../../types';
import {
  formatDate,
  formatPrice,
  formatStatusLabel,
  getStatusBadgeStyle,
} from '../../utils/format';

interface DashboardData {
  metrics: {
    total_revenue: number;
    total_orders: number;
    total_products: number;
    total_customers: number;
    pending_orders: number;
    delivered_orders: number;
    low_stock_count: number;
    subscribers_count: number;
  };
  sales_chart: Array<{ date: string; revenue: number; orders: number }>;
  category_breakdown: Array<{ name: string; count: number }>;
  recent_orders: Order[];
}

export const AdminDashboardPage: React.FC = () => {
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get<DashboardData>('/admin/dashboard')
      .then(({ data }) => setData(data))
      .finally(() => setLoading(false));
  }, []);

  if (loading || !data) {
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="h-28 skeleton" />
          ))}
        </div>
        <div className="h-72 skeleton" />
      </div>
    );
  }

  const m = data.metrics;
  const maxRev = Math.max(1, ...data.sales_chart.map((d) => d.revenue));

  const kpis = [
    { label: 'Total Revenue', value: formatPrice(m.total_revenue), icon: DollarSign, accent: true },
    { label: 'Total Orders', value: m.total_orders, icon: ShoppingBag },
    { label: 'Total Products', value: m.total_products, icon: Package },
    { label: 'Total Customers', value: m.total_customers, icon: Users },
    { label: 'Pending Orders', value: m.pending_orders, icon: Clock },
    { label: 'Delivered Orders', value: m.delivered_orders, icon: CheckCircle2 },
  ];

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[11px] tracking-[0.22em] uppercase text-[#A68646]">Atelier Analytics</p>
          <h1 className="font-serif text-3xl sm:text-4xl text-[#111111]">Dashboard Overview</h1>
        </div>
        <div className="flex items-center gap-3 text-xs text-[#6E6A63]">
          <span className="inline-flex items-center gap-1.5 bg-white border border-[#E5E0D6] px-3 py-1.5">
            <Mail className="w-3.5 h-3.5 text-[#C8A96A]" /> {m.subscribers_count} subscribers
          </span>
          {m.low_stock_count > 0 && (
            <span className="bg-amber-50 text-amber-800 border border-amber-200 px-3 py-1.5 font-medium">
              {m.low_stock_count} low stock items
            </span>
          )}
        </div>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
        {kpis.map(({ label, value, icon: Icon, accent }) => (
          <div
            key={label}
            className={`p-6 border flex items-start justify-between ${
              accent
                ? 'bg-[#111111] text-white border-[#111111]'
                : 'bg-white text-[#111111] border-[#E5E0D6]'
            }`}
          >
            <div className="space-y-1.5">
              <p
                className={`text-[10px] tracking-[0.2em] uppercase ${
                  accent ? 'text-[#C8A96A]' : 'text-[#6E6A63]'
                }`}
              >
                {label}
              </p>
              <p className="font-serif text-3xl sm:text-4xl font-medium">{value}</p>
            </div>
            <Icon className={`w-5 h-5 ${accent ? 'text-[#C8A96A]' : 'text-[#9A948A]'}`} />
          </div>
        ))}
      </div>

      {/* Sales Analytics Chart + Category Breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8 bg-white border border-[#E5E0D6] p-6 space-y-5">
          <div className="flex items-center justify-between">
            <h2 className="font-serif text-2xl text-[#111111]">7-Day Sales Revenue</h2>
            <span className="text-[11px] uppercase tracking-wider text-[#6E6A63]">INR</span>
          </div>
          <div className="h-56 flex items-end gap-3 sm:gap-5 pt-4">
            {data.sales_chart.map((d) => {
              const pct = Math.max(4, Math.round((d.revenue / maxRev) * 100));
              return (
                <div key={d.date} className="flex-1 flex flex-col items-center gap-2 h-full justify-end group">
                  <div className="text-[10px] text-[#6E6A63] opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap">
                    {formatPrice(d.revenue)}
                  </div>
                  <div className="w-full bg-[#F2EFE9] flex items-end h-[80%]">
                    <div
                      className="w-full bg-[#111111] group-hover:bg-[#C8A96A] transition-colors"
                      style={{ height: `${d.revenue > 0 ? pct : 3}%` }}
                    />
                  </div>
                  <span className="text-[10px] text-[#6E6A63] whitespace-nowrap">{d.date}</span>
                </div>
              );
            })}
          </div>
        </div>

        <div className="lg:col-span-4 bg-white border border-[#E5E0D6] p-6 space-y-5">
          <h2 className="font-serif text-2xl text-[#111111]">Catalogue Mix</h2>
          <div className="space-y-4">
            {data.category_breakdown.map((cat) => {
              const pct = m.total_products > 0 ? Math.round((cat.count / m.total_products) * 100) : 0;
              return (
                <div key={cat.name} className="space-y-1.5">
                  <div className="flex justify-between text-xs">
                    <span className="font-medium text-[#111111]">{cat.name}</span>
                    <span className="text-[#6E6A63]">{cat.count} ({pct}%)</span>
                  </div>
                  <div className="h-1.5 bg-[#EFECE6]">
                    <div className="h-full bg-[#C8A96A]" style={{ width: `${pct}%` }} />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Recent Orders */}
      <div className="bg-white border border-[#E5E0D6] p-6 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="font-serif text-2xl text-[#111111]">Recent Orders</h2>
          <Link to="/admin/orders" className="text-[11px] tracking-[0.18em] uppercase text-[#A68646] hover:text-[#111111]">
            Manage All
          </Link>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-[#E5E0D6] text-[10px] tracking-[0.16em] uppercase text-[#6E6A63]">
                <th className="py-3 pr-4">Order</th>
                <th className="py-3 pr-4">Customer</th>
                <th className="py-3 pr-4">Date</th>
                <th className="py-3 pr-4">Status</th>
                <th className="py-3 pr-4">Payment</th>
                <th className="py-3 text-right">Amount</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EFECE6]">
              {data.recent_orders.map((o) => (
                <tr key={o.id} className="hover:bg-[#FAF9F6]">
                  <td className="py-3.5 pr-4 font-semibold text-[#111111]">{o.order_number}</td>
                  <td className="py-3.5 pr-4">{o.customer_name}</td>
                  <td className="py-3.5 pr-4 text-[#6E6A63]">{formatDate(o.created_at)}</td>
                  <td className="py-3.5 pr-4">
                    <span className={`px-2 py-0.5 border text-[10px] uppercase ${getStatusBadgeStyle(o.status)}`}>
                      {formatStatusLabel(o.status)}
                    </span>
                  </td>
                  <td className="py-3.5 pr-4">
                    <span className={`px-2 py-0.5 border text-[10px] uppercase ${getStatusBadgeStyle(o.payment_status)}`}>
                      {formatStatusLabel(o.payment_status)}
                    </span>
                  </td>
                  <td className="py-3.5 text-right font-semibold">{formatPrice(o.total_amount)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
