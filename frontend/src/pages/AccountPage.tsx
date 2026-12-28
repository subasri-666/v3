import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Heart, LogOut, MapPin, Package, ShieldCheck, Trash2, User } from 'lucide-react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { Address } from '../types';

export const AccountPage: React.FC = () => {
  const { user, isAdmin, logout, refreshUser } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [fullName, setFullName] = useState(user?.full_name || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [saving, setSaving] = useState(false);

  const [addresses, setAddresses] = useState<Address[]>([]);
  const [newAddr, setNewAddr] = useState({
    label: 'Home',
    full_name: user?.full_name || '',
    phone: user?.phone || '',
    address_line1: '',
    city: '',
    state: '',
    postal_code: '',
    country: 'India',
    is_default: true,
  });

  const loadAddresses = async () => {
    try {
      const { data } = await api.get<Address[]>('/addresses');
      setAddresses(data || []);
    } catch {}
  };

  useEffect(() => {
    setFullName(user?.full_name || '');
    setPhone(user?.phone || '');
    loadAddresses();
  }, [user]);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await api.put('/auth/me', { full_name: fullName, phone });
      await refreshUser();
      showToast('Profile updated');
    } catch (err: any) {
      showToast(err.message, 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleAddAddress = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.post('/addresses', newAddr);
      showToast('Address saved');
      setNewAddr({
        label: 'Home',
        full_name: user?.full_name || '',
        phone: user?.phone || '',
        address_line1: '',
        city: '',
        state: '',
        postal_code: '',
        country: 'India',
        is_default: false,
      });
      await loadAddresses();
    } catch (err: any) {
      showToast(err.message, 'error');
    }
  };

  const handleDeleteAddress = async (id: number) => {
    await api.delete(`/addresses/${id}`);
    showToast('Address deleted', 'info');
    await loadAddresses();
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-10 py-12 lg:py-16 space-y-10">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[#E5E0D6] pb-6">
        <div>
          <p className="text-[11px] tracking-[0.24em] uppercase text-[#A68646]">Member Concierge</p>
          <h1 className="font-serif text-4xl sm:text-5xl text-[#111111]">
            Hello, {user?.full_name?.split(' ')[0]}
          </h1>
        </div>
        <div className="flex flex-wrap gap-3">
          {isAdmin && (
            <Link
              to="/admin"
              className="px-5 py-2.5 bg-[#C8A96A] text-[#111111] text-[11px] tracking-[0.18em] uppercase font-semibold inline-flex items-center gap-2"
            >
              <ShieldCheck className="w-4 h-4" /> Admin Console
            </Link>
          )}
          <button
            type="button"
            onClick={() => {
              logout();
              navigate('/');
            }}
            className="px-5 py-2.5 border border-[#111111] text-[11px] tracking-[0.18em] uppercase font-medium hover:bg-[#111111] hover:text-white transition-colors inline-flex items-center gap-2"
          >
            <LogOut className="w-3.5 h-3.5" /> Sign Out
          </button>
        </div>
      </div>

      {/* Quick links */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Link
          to="/orders"
          className="bg-white border border-[#E5E0D6] p-6 hover:border-[#C8A96A] transition-colors flex items-center gap-4"
        >
          <Package className="w-6 h-6 text-[#C8A96A]" />
          <div>
            <p className="font-serif text-xl text-[#111111]">My Orders</p>
            <p className="text-xs text-[#6E6A63]">Track shipments & history</p>
          </div>
        </Link>
        <Link
          to="/wishlist"
          className="bg-white border border-[#E5E0D6] p-6 hover:border-[#C8A96A] transition-colors flex items-center gap-4"
        >
          <Heart className="w-6 h-6 text-[#C8A96A]" />
          <div>
            <p className="font-serif text-xl text-[#111111]">Wishlist</p>
            <p className="text-xs text-[#6E6A63]">View saved designs</p>
          </div>
        </Link>
        <Link
          to="/shop"
          className="bg-white border border-[#E5E0D6] p-6 hover:border-[#C8A96A] transition-colors flex items-center gap-4"
        >
          <User className="w-6 h-6 text-[#C8A96A]" />
          <div>
            <p className="font-serif text-xl text-[#111111]">Continue Shopping</p>
            <p className="text-xs text-[#6E6A63]">Explore new arrivals</p>
          </div>
        </Link>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Profile Form */}
        <form
          onSubmit={handleSaveProfile}
          className="lg:col-span-5 bg-white border border-[#E5E0D6] p-6 sm:p-8 space-y-4 h-fit"
        >
          <h2 className="font-serif text-2xl text-[#111111]">Profile Information</h2>
          <div>
            <label className="block text-[10px] tracking-[0.18em] uppercase text-[#6E6A63] mb-1">
              Full Name
            </label>
            <input
              type="text"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="w-full border border-[#D9D2C5] px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#111111]"
            />
          </div>
          <div>
            <label className="block text-[10px] tracking-[0.18em] uppercase text-[#6E6A63] mb-1">
              Email
            </label>
            <input
              type="email"
              disabled
              value={user?.email || ''}
              className="w-full border border-[#E5E0D6] bg-[#F6F4EF] px-3.5 py-2.5 text-sm text-[#6E6A63]"
            />
          </div>
          <div>
            <label className="block text-[10px] tracking-[0.18em] uppercase text-[#6E6A63] mb-1">
              Phone Number
            </label>
            <input
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="w-full border border-[#D9D2C5] px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#111111]"
            />
          </div>
          <button
            type="submit"
            disabled={saving}
            className="w-full py-3 bg-[#111111] text-white text-[11px] tracking-[0.2em] uppercase font-semibold hover:bg-[#C8A96A] transition-colors"
          >
            {saving ? 'Saving…' : 'Save Changes'}
          </button>
        </form>

        {/* Saved Addresses */}
        <div className="lg:col-span-7 bg-white border border-[#E5E0D6] p-6 sm:p-8 space-y-6">
          <h2 className="font-serif text-2xl text-[#111111] flex items-center gap-2">
            <MapPin className="w-5 h-5 text-[#C8A96A]" /> Saved Addresses
          </h2>

          {addresses.length > 0 && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {addresses.map((a) => (
                <div key={a.id} className="border border-[#E5E0D6] p-4 text-xs space-y-1 relative">
                  <button
                    type="button"
                    onClick={() => handleDeleteAddress(a.id)}
                    className="absolute top-3 right-3 text-[#9A948A] hover:text-rose-700"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                  <p className="text-[10px] tracking-[0.18em] uppercase text-[#C8A96A] font-semibold">
                    {a.label}
                  </p>
                  <p className="font-semibold text-[#111111]">{a.full_name}</p>
                  <p className="text-[#5C5852]">{a.address_line1}</p>
                  <p className="text-[#5C5852]">
                    {a.city}, {a.state} {a.postal_code}
                  </p>
                  <p className="text-[#6E6A63]">{a.phone}</p>
                </div>
              ))}
            </div>
          )}

          <form onSubmit={handleAddAddress} className="pt-4 border-t border-[#E5E0D6] grid grid-cols-1 sm:grid-cols-2 gap-3">
            <p className="sm:col-span-2 text-[10px] tracking-[0.2em] uppercase font-semibold text-[#111111]">
              Add New Address
            </p>
            <input
              type="text"
              required
              placeholder="Label (Home / Studio)"
              value={newAddr.label}
              onChange={(e) => setNewAddr({ ...newAddr, label: e.target.value })}
              className="border border-[#D9D2C5] px-3 py-2 text-xs"
            />
            <input
              type="text"
              required
              placeholder="Recipient Name"
              value={newAddr.full_name}
              onChange={(e) => setNewAddr({ ...newAddr, full_name: e.target.value })}
              className="border border-[#D9D2C5] px-3 py-2 text-xs"
            />
            <input
              type="tel"
              required
              placeholder="Phone"
              value={newAddr.phone}
              onChange={(e) => setNewAddr({ ...newAddr, phone: e.target.value })}
              className="border border-[#D9D2C5] px-3 py-2 text-xs"
            />
            <input
              type="text"
              required
              placeholder="Postal Code"
              value={newAddr.postal_code}
              onChange={(e) => setNewAddr({ ...newAddr, postal_code: e.target.value })}
              className="border border-[#D9D2C5] px-3 py-2 text-xs"
            />
            <input
              type="text"
              required
              placeholder="Street Address"
              value={newAddr.address_line1}
              onChange={(e) => setNewAddr({ ...newAddr, address_line1: e.target.value })}
              className="sm:col-span-2 border border-[#D9D2C5] px-3 py-2 text-xs"
            />
            <input
              type="text"
              required
              placeholder="City"
              value={newAddr.city}
              onChange={(e) => setNewAddr({ ...newAddr, city: e.target.value })}
              className="border border-[#D9D2C5] px-3 py-2 text-xs"
            />
            <input
              type="text"
              required
              placeholder="State"
              value={newAddr.state}
              onChange={(e) => setNewAddr({ ...newAddr, state: e.target.value })}
              className="border border-[#D9D2C5] px-3 py-2 text-xs"
            />
            <button
              type="submit"
              className="sm:col-span-2 py-2.5 bg-[#111111] text-white text-[10px] tracking-[0.2em] uppercase hover:bg-[#C8A96A] transition-colors"
            >
              Save Address
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};
