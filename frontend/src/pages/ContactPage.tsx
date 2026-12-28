import React, { useState } from 'react';
import { Clock, Mail, MapPin, MessageCircle } from 'lucide-react';
import api from '../services/api';
import { useStore } from '../context/StoreContext';
import { useToast } from '../context/ToastContext';
import { getWhatsAppUrl } from '../utils/format';

export const ContactPage: React.FC = () => {
  const { settings } = useStore();
  const { showToast } = useToast();
  const [form, setForm] = useState({ name: '', email: '', phone: '', subject: '', message: '' });
  const [sending, setSending] = useState(false);

  const waUrl = getWhatsAppUrl(
    settings.whatsapp_number,
    'Hello V³ Concierge, I have a styling or order enquiry.'
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSending(true);
    try {
      const { data } = await api.post('/content/contact', form);
      showToast(data.message || 'Message received!');
      setForm({ name: '', email: '', phone: '', subject: '', message: '' });
    } catch (err: any) {
      showToast(err.message, 'error');
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-10 py-14 lg:py-20">
      <div className="text-center max-w-2xl mx-auto mb-14 space-y-2">
        <p className="text-[11px] tracking-[0.26em] uppercase text-[#A68646]">Client Concierge</p>
        <h1 className="font-serif text-4xl sm:text-5xl text-[#111111]">Contact Us</h1>
        <p className="text-sm text-[#6E6A63]">
          Private styling guidance, bespoke blouse tailoring, or order assistance — we are here for you.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
        <div className="lg:col-span-5 space-y-6">
          <div className="bg-white border border-[#E5E0D6] p-7 space-y-6">
            <div className="flex gap-4">
              <Mail className="w-5 h-5 text-[#C8A96A] shrink-0 mt-0.5" />
              <div>
                <h3 className="text-xs tracking-[0.18em] uppercase font-semibold text-[#111111]">Email</h3>
                <p className="text-sm text-[#5C5852] mt-1">{settings.support_email}</p>
              </div>
            </div>
            <div className="flex gap-4">
              <Clock className="w-5 h-5 text-[#C8A96A] shrink-0 mt-0.5" />
              <div>
                <h3 className="text-xs tracking-[0.18em] uppercase font-semibold text-[#111111]">Hours</h3>
                <p className="text-sm text-[#5C5852] mt-1">Monday – Saturday · 10:00 AM – 7:00 PM IST</p>
              </div>
            </div>
            <div className="flex gap-4">
              <MapPin className="w-5 h-5 text-[#C8A96A] shrink-0 mt-0.5" />
              <div>
                <h3 className="text-xs tracking-[0.18em] uppercase font-semibold text-[#111111]">Atelier</h3>
                <p className="text-sm text-[#5C5852] mt-1">V³ (V Cube) Design Studio · India & Worldwide Shipping</p>
              </div>
            </div>
            {waUrl && (
              <a
                href={waUrl}
                target="_blank"
                rel="noreferrer"
                className="w-full py-3 bg-[#111111] text-white text-[11px] tracking-[0.2em] uppercase flex items-center justify-center gap-2 hover:bg-[#C8A96A] transition-colors"
              >
                <MessageCircle className="w-4 h-4" /> Chat On WhatsApp
              </a>
            )}
          </div>
        </div>

        <form onSubmit={handleSubmit} className="lg:col-span-7 bg-white border border-[#E5E0D6] p-7 sm:p-9 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <input
              type="text"
              required
              placeholder="Full Name *"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              className="border border-[#D9D2C5] px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#111111]"
            />
            <input
              type="email"
              required
              placeholder="Email Address *"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              className="border border-[#D9D2C5] px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#111111]"
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <input
              type="tel"
              placeholder="Phone (optional)"
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
              className="border border-[#D9D2C5] px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#111111]"
            />
            <input
              type="text"
              required
              placeholder="Subject *"
              value={form.subject}
              onChange={(e) => setForm({ ...form, subject: e.target.value })}
              className="border border-[#D9D2C5] px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#111111]"
            />
          </div>
          <textarea
            required
            rows={5}
            placeholder="How may we assist you? *"
            value={form.message}
            onChange={(e) => setForm({ ...form, message: e.target.value })}
            className="w-full border border-[#D9D2C5] px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#111111]"
          />
          <button
            type="submit"
            disabled={sending}
            className="px-9 py-3.5 bg-[#111111] text-white text-[11px] tracking-[0.22em] uppercase font-semibold hover:bg-[#C8A96A] transition-colors"
          >
            {sending ? 'Sending…' : 'Send Message'}
          </button>
        </form>
      </div>
    </div>
  );
};
