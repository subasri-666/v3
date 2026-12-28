import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { MessageCircle, Package, ShoppingBag, Sparkles, X } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { getWhatsAppUrl } from '../utils/format';

export const WhatsAppWidget: React.FC = () => {
  const { settings } = useStore();
  const [open, setOpen] = useState(false);
  const waNumber = settings.whatsapp_number || import.meta.env.VITE_WHATSAPP_NUMBER || '';

  const enquiries = [
    {
      label: 'General Styling Enquiry',
      icon: Sparkles,
      message: 'Hello V³ Atelier, I would love assistance exploring your collections.',
    },
    {
      label: 'Product Enquiry',
      icon: ShoppingBag,
      message: `Hello V³, I have a question about a design I am viewing: ${window.location.href}`,
    },
    {
      label: 'Order Support',
      icon: Package,
      message: 'Hello V³, I would like assistance regarding an existing order.',
    },
  ];

  return (
    <div className="fixed bottom-5 right-5 z-40">
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: 12, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.95 }}
            className="mb-3 w-72 bg-[#FAF9F6] border border-[#E5E0D6] shadow-2xl overflow-hidden"
          >
            <div className="bg-[#111111] text-white px-4 py-3.5 flex items-center justify-between">
              <div>
                <p className="font-serif text-lg leading-none">V³ WhatsApp Concierge</p>
                <p className="text-[10px] tracking-[0.16em] uppercase text-[#C8A96A] mt-1">
                  Personal Styling Support
                </p>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="text-white/70 hover:text-white"
                aria-label="Close WhatsApp concierge"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-4 space-y-2.5">
              {waNumber ? (
                enquiries.map(({ label, icon: Icon, message }) => (
                  <a
                    key={label}
                    href={getWhatsAppUrl(waNumber, message)}
                    target="_blank"
                    rel="noreferrer"
                    className="flex items-center gap-3 p-2.5 border border-[#E5E0D6] bg-white hover:border-[#C8A96A] hover:text-[#111111] text-xs font-medium text-[#333333] transition-colors"
                  >
                    <Icon className="w-4 h-4 text-[#C8A96A] shrink-0" />
                    <span>{label}</span>
                  </a>
                ))
              ) : (
                <div className="space-y-3 text-xs text-[#6E6A63] leading-relaxed">
                  <p>
                    WhatsApp business number is not yet configured. Set{' '}
                    <code className="text-[11px] bg-[#F2EFE9] px-1">WHATSAPP_BUSINESS_NUMBER</code>{' '}
                    in <code className="text-[11px] bg-[#F2EFE9] px-1">.env</code> or Admin Settings.
                  </p>
                  <Link
                    to="/contact"
                    onClick={() => setOpen(false)}
                    className="block text-center bg-[#111111] text-white py-2.5 text-[10px] tracking-[0.2em] uppercase hover:bg-[#C8A96A] transition-colors"
                  >
                    Message via Contact Form
                  </Link>
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-label="Open WhatsApp Concierge"
        className="w-13 h-13 rounded-full bg-[#111111] border border-[#C8A96A]/70 text-white shadow-xl flex items-center justify-center hover:bg-[#C8A96A] transition-all duration-300"
      >
        {open ? <X className="w-5 h-5" /> : <MessageCircle className="w-5 h-5" />}
      </button>
    </div>
  );
};
