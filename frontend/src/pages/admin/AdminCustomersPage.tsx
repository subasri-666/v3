import React, { useEffect, useState } from 'react';
import api from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { formatDate, formatPrice } from '../../utils/format';

interface CustomerRow {
  id: number;
  full_name: string;
  email: string;
  phone?: string;
  role: string;
  is_active: boolean;
  order_count: number;
  total_spent: number;
  created_at: string;
}

export const AdminCustomersPage: React.FC = () => {
  const { showToast } = useToast();
  const [customers, setCustomers] = useState<CustomerRow[]>([]);

  const load = async () => {
    const { data } = await api.get<{ items: CustomerRow[] }>('/admin/customers');
    setCustomers(data.items || []);
  };

  useEffect(() => {
    load();
  }, []);

  const toggleActive = async (id: number) => {
    try {
      await api.put(`/admin/customers/${id}/toggle-active`);
      showToast('Account status updated');
      await load();
    } catch (err: any) {
      showToast(err.message, 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <p className="text-[11px] tracking-[0.22em] uppercase text-[#A68646]">Clientele</p>
        <h1 className="font-serif text-3xl sm:text-4xl text-[#111111]">Customers</h1>
      </div>

      <div className="bg-white border border-[#E5E0D6] overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead>
            <tr className="border-b border-[#E5E0D6] text-[10px] tracking-[0.16em] uppercase text-[#6E6A63] bg-[#FAF9F6]">
              <th className="py-3.5 px-4">Customer</th>
              <th className="py-3.5 px-4">Phone</th>
              <th className="py-3.5 px-4">Role</th>
              <th className="py-3.5 px-4">Orders</th>
              <th className="py-3.5 px-4">Total Spent</th>
              <th className="py-3.5 px-4">Joined</th>
              <th className="py-3.5 px-4 text-right">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#EFECE6]">
            {customers.map((c) => (
              <tr key={c.id} className="hover:bg-[#FAF9F6]">
                <td className="py-3.5 px-4">
                  <p className="font-semibold text-[#111111]">{c.full_name}</p>
                  <p className="text-[10px] text-[#6E6A63]">{c.email}</p>
                </td>
                <td className="py-3.5 px-4 text-[#5C5852]">{c.phone || '—'}</td>
                <td className="py-3.5 px-4 uppercase text-[10px] tracking-wider">{c.role}</td>
                <td className="py-3.5 px-4">{c.order_count}</td>
                <td className="py-3.5 px-4 font-semibold">{formatPrice(c.total_spent)}</td>
                <td className="py-3.5 px-4 text-[#6E6A63]">{formatDate(c.created_at)}</td>
                <td className="py-3.5 px-4 text-right">
                  {c.role === 'admin' ? (
                    <span className="text-[10px] uppercase tracking-wider text-[#C8A96A] font-semibold">Protected</span>
                  ) : (
                    <button
                      type="button"
                      onClick={() => toggleActive(c.id)}
                      className={`px-3 py-1 border text-[10px] uppercase ${
                        c.is_active
                          ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                          : 'bg-rose-50 text-rose-800 border-rose-200'
                      }`}
                    >
                      {c.is_active ? 'Active' : 'Suspended'}
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};
