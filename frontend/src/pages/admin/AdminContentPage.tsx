import React, { useEffect, useState } from 'react';
import { Trash2 } from 'lucide-react';
import api from '../../services/api';
import { useStore } from '../../context/StoreContext';
import { useToast } from '../../context/ToastContext';
import { Banner, Coupon } from '../../types';
import { formatDate } from '../../utils/format';

export const AdminContentPage: React.FC = () => {
  const { refreshStoreContent } = useStore();
  const { showToast } = useToast();

  const [tab, setTab] = useState<'settings' | 'coupons' | 'banners' | 'subscribers'>('settings');
  const [settings, setSettings] = useState({
    announcement_text: '',
    whatsapp_number: '',
    support_email: '',
    instagram_handle: '',
  });
  const [coupons, setCoupons] = useState<Coupon[]>([]);
  const [newCoupon, setNewCoupon] = useState({
    code: '',
    description: '',
    discount_type: 'percentage',
    discount_value: '10',
    min_order_amount: '2000',
  });
  const [banners, setBanners] = useState<Banner[]>([]);
  const [subscribers, setSubscribers] = useState<Array<{ id: number; email: string; created_at: string }>>([]);

  const loadAll = async () => {
    const [sRes, cRes, bRes, subRes] = await Promise.all([
      api.get('/admin/settings'),
      api.get('/admin/coupons'),
      api.get('/admin/banners'),
      api.get('/admin/subscribers'),
    ]);
    setSettings((prev) => ({ ...prev, ...(sRes.data.settings || {}) }));
    setCoupons(cRes.data.items || []);
    setBanners(bRes.data.items || []);
    setSubscribers(subRes.data.items || []);
  };

  useEffect(() => {
    loadAll();
  }, []);

  const saveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.put('/admin/settings', { settings });
      await refreshStoreContent();
      showToast('Store settings updated live!');
    } catch (err: any) {
      showToast(err.message, 'error');
    }
  };

  const addCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.post('/admin/coupons', {
        ...newCoupon,
        discount_value: Number(newCoupon.discount_value),
        min_order_amount: Number(newCoupon.min_order_amount),
      });
      showToast('Coupon created');
      setNewCoupon({ code: '', description: '', discount_type: 'percentage', discount_value: '10', min_order_amount: '2000' });
      await loadAll();
    } catch (err: any) {
      showToast(err.message, 'error');
    }
  };

  const deleteCoupon = async (id: number) => {
    await api.delete(`/admin/coupons/${id}`);
    showToast('Coupon deleted', 'info');
    await loadAll();
  };

  const updateBanner = async (b: Banner) => {
    await api.put(`/admin/banners/${b.id}`, b);
    await refreshStoreContent();
    showToast('Banner updated live!');
  };

  return (
    <div className="space-y-6">
      <div>
        <p className="text-[11px] tracking-[0.22em] uppercase text-[#A68646]">CMS & Marketing</p>
        <h1 className="font-serif text-3xl sm:text-4xl text-[#111111]">Content Management</h1>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-[#E5E0D6]">
        {[
          { key: 'settings', label: 'Announcement & Settings' },
          { key: 'banners', label: 'Homepage Banners' },
          { key: 'coupons', label: 'Coupons' },
          { key: 'subscribers', label: `Subscribers (${subscribers.length})` },
        ].map((t) => (
          <button
            key={t.key}
            type="button"
            onClick={() => setTab(t.key as any)}
            className={`px-5 py-3 text-[11px] tracking-[0.16em] uppercase font-medium border-b-2 transition-colors ${
              tab === t.key
                ? 'border-[#111111] text-[#111111]'
                : 'border-transparent text-[#6E6A63] hover:text-[#111111]'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* Settings */}
      {tab === 'settings' && (
        <form onSubmit={saveSettings} className="bg-white border border-[#E5E0D6] p-6 sm:p-8 max-w-2xl space-y-4 text-xs">
          <div>
            <label className="block uppercase tracking-wider text-[10px] text-[#6E6A63] mb-1">
              Announcement Bar Message
            </label>
            <input
              type="text"
              value={settings.announcement_text}
              onChange={(e) => setSettings({ ...settings, announcement_text: e.target.value })}
              className="w-full border border-[#D9D2C5] px-3 py-2.5"
            />
          </div>
          <div>
            <label className="block uppercase tracking-wider text-[10px] text-[#6E6A63] mb-1">
              WhatsApp Business Number (country code + digits, e.g. 919876543210)
            </label>
            <input
              type="text"
              placeholder="Leave blank if not configured"
              value={settings.whatsapp_number}
              onChange={(e) => setSettings({ ...settings, whatsapp_number: e.target.value })}
              className="w-full border border-[#D9D2C5] px-3 py-2.5"
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block uppercase tracking-wider text-[10px] text-[#6E6A63] mb-1">Support Email</label>
              <input
                type="email"
                value={settings.support_email}
                onChange={(e) => setSettings({ ...settings, support_email: e.target.value })}
                className="w-full border border-[#D9D2C5] px-3 py-2.5"
              />
            </div>
            <div>
              <label className="block uppercase tracking-wider text-[10px] text-[#6E6A63] mb-1">Instagram Handle</label>
              <input
                type="text"
                value={settings.instagram_handle}
                onChange={(e) => setSettings({ ...settings, instagram_handle: e.target.value })}
                className="w-full border border-[#D9D2C5] px-3 py-2.5"
              />
            </div>
          </div>
          <button type="submit" className="px-7 py-3 bg-[#111111] text-white text-[10px] tracking-[0.2em] uppercase hover:bg-[#C8A96A]">
            Save Settings
          </button>
        </form>
      )}

      {/* Banners */}
      {tab === 'banners' && (
        <div className="space-y-5">
          {banners.map((b, idx) => (
            <div key={b.id} className="bg-white border border-[#E5E0D6] p-6 space-y-4 text-xs">
              <div className="flex justify-between items-center">
                <span className="text-[10px] tracking-[0.2em] uppercase text-[#C8A96A] font-semibold">
                  Placement: {b.placement}
                </span>
                <button
                  type="button"
                  onClick={() => updateBanner(b)}
                  className="px-4 py-2 bg-[#111111] text-white text-[10px] tracking-[0.16em] uppercase hover:bg-[#C8A96A]"
                >
                  Save Banner
                </button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input
                  type="text"
                  value={b.title}
                  onChange={(e) => {
                    const copy = [...banners];
                    copy[idx] = { ...b, title: e.target.value };
                    setBanners(copy);
                  }}
                  placeholder="Title"
                  className="border border-[#D9D2C5] px-3 py-2"
                />
                <input
                  type="text"
                  value={b.subtitle || ''}
                  onChange={(e) => {
                    const copy = [...banners];
                    copy[idx] = { ...b, subtitle: e.target.value };
                    setBanners(copy);
                  }}
                  placeholder="Subtitle"
                  className="border border-[#D9D2C5] px-3 py-2"
                />
                <input
                  type="text"
                  value={b.image_url}
                  onChange={(e) => {
                    const copy = [...banners];
                    copy[idx] = { ...b, image_url: e.target.value };
                    setBanners(copy);
                  }}
                  placeholder="Image URL"
                  className="border border-[#D9D2C5] px-3 py-2 sm:col-span-2"
                />
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Coupons */}
      {tab === 'coupons' && (
        <div className="space-y-6">
          <form onSubmit={addCoupon} className="bg-white border border-[#E5E0D6] p-6 grid grid-cols-1 sm:grid-cols-5 gap-3 items-end text-xs">
            <input type="text" required placeholder="Code (e.g. FESTIVE15)" value={newCoupon.code} onChange={(e) => setNewCoupon({ ...newCoupon, code: e.target.value.toUpperCase() })} className="border border-[#D9D2C5] px-3 py-2 uppercase" />
            <select value={newCoupon.discount_type} onChange={(e) => setNewCoupon({ ...newCoupon, discount_type: e.target.value })} className="border border-[#D9D2C5] px-3 py-2 bg-white">
              <option value="percentage">Percent (%)</option>
              <option value="fixed">Fixed (₹)</option>
            </select>
            <input type="number" required placeholder="Value" value={newCoupon.discount_value} onChange={(e) => setNewCoupon({ ...newCoupon, discount_value: e.target.value })} className="border border-[#D9D2C5] px-3 py-2" />
            <input type="number" required placeholder="Min Order ₹" value={newCoupon.min_order_amount} onChange={(e) => setNewCoupon({ ...newCoupon, min_order_amount: e.target.value })} className="border border-[#D9D2C5] px-3 py-2" />
            <button type="submit" className="py-2.5 bg-[#111111] text-white text-[10px] tracking-[0.18em] uppercase hover:bg-[#C8A96A]">Create Coupon</button>
          </form>

          <div className="bg-white border border-[#E5E0D6] divide-y divide-[#EFECE6]">
            {coupons.map((c) => (
              <div key={c.id} className="p-4 flex items-center justify-between text-xs">
                <div>
                  <p className="font-semibold text-[#111111]">{c.code}</p>
                  <p className="text-[#6E6A63]">
                    {c.discount_type === 'percentage' ? `${c.discount_value}% off` : `₹${c.discount_value} off`} · Min ₹{c.min_order_amount} · Used {c.used_count}x
                  </p>
                </div>
                <button type="button" onClick={() => deleteCoupon(c.id)} className="text-[#9A948A] hover:text-rose-700 p-2">
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Subscribers */}
      {tab === 'subscribers' && (
        <div className="bg-white border border-[#E5E0D6] divide-y divide-[#EFECE6] max-w-2xl">
          {subscribers.map((s) => (
            <div key={s.id} className="p-4 flex items-center justify-between text-xs">
              <span className="font-medium text-[#111111]">{s.email}</span>
              <span className="text-[#6E6A63]">{formatDate(s.created_at)}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
