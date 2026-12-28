import React from 'react';
import { Link } from 'react-router-dom';
import { Facebook, Instagram, Mail, MessageCircle } from 'lucide-react';
import { BrandLogo } from './BrandLogo';
import { useStore } from '../context/StoreContext';
import { getWhatsAppUrl } from '../utils/format';

export const Footer: React.FC = () => {
  const { settings } = useStore();
  const waUrl = getWhatsAppUrl(
    settings.whatsapp_number,
    'Hello V³, I would like to enquire about your designer collections.'
  );

  return (
    <footer className="bg-[#111111] text-white/85 border-t border-white/10">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-10 pt-16 pb-12">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-10 lg:gap-8">
          {/* Brand */}
          <div className="lg:col-span-4 space-y-5">
            <BrandLogo variant="light" size="lg" showTagline />
            <p className="text-sm text-white/65 leading-relaxed max-w-sm">
              Beyond Ordinary. Define Your Style. V³ (V Cube) curates handwoven silk sarees,
              architectural couture gowns, and contemporary heirloom ensembles for women who dress
              with intention.
            </p>
            <div className="flex items-center gap-3 pt-1">
              <a
                href="https://instagram.com"
                target="_blank"
                rel="noreferrer"
                className="w-9 h-9 border border-white/20 flex items-center justify-center hover:border-[#C8A96A] hover:text-[#C8A96A] transition-colors"
                aria-label="Instagram"
              >
                <Instagram className="w-4 h-4" />
              </a>
              <a
                href="https://facebook.com"
                target="_blank"
                rel="noreferrer"
                className="w-9 h-9 border border-white/20 flex items-center justify-center hover:border-[#C8A96A] hover:text-[#C8A96A] transition-colors"
                aria-label="Facebook"
              >
                <Facebook className="w-4 h-4" />
              </a>
              {waUrl ? (
                <a
                  href={waUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="w-9 h-9 border border-white/20 flex items-center justify-center hover:border-[#C8A96A] hover:text-[#C8A96A] transition-colors"
                  aria-label="WhatsApp"
                >
                  <MessageCircle className="w-4 h-4" />
                </a>
              ) : (
                <Link
                  to="/contact"
                  className="w-9 h-9 border border-white/20 flex items-center justify-center hover:border-[#C8A96A] hover:text-[#C8A96A] transition-colors"
                  aria-label="WhatsApp enquiry"
                >
                  <MessageCircle className="w-4 h-4" />
                </Link>
              )}
              <a
                href={`mailto:${settings.support_email}`}
                className="w-9 h-9 border border-white/20 flex items-center justify-center hover:border-[#C8A96A] hover:text-[#C8A96A] transition-colors"
                aria-label="Email support"
              >
                <Mail className="w-4 h-4" />
              </a>
            </div>
          </div>

          {/* Shop */}
          <div className="lg:col-span-2 space-y-4">
            <h4 className="text-[11px] tracking-[0.22em] uppercase text-[#C8A96A] font-medium">
              Shop
            </h4>
            <ul className="space-y-2.5 text-sm text-white/70">
              <li><Link to="/shop" className="hover:text-white transition-colors">All Designs</Link></li>
              <li><Link to="/shop?new_arrival=true" className="hover:text-white transition-colors">New Arrivals</Link></li>
              <li><Link to="/shop?bestseller=true" className="hover:text-white transition-colors">Best Sellers</Link></li>
              <li><Link to="/collections" className="hover:text-white transition-colors">Collections</Link></li>
              <li><Link to="/shop?category=silk-sarees" className="hover:text-white transition-colors">Silk Sarees</Link></li>
              <li><Link to="/shop?category=couture-gowns" className="hover:text-white transition-colors">Couture Gowns</Link></li>
            </ul>
          </div>

          {/* House of V³ */}
          <div className="lg:col-span-3 space-y-4">
            <h4 className="text-[11px] tracking-[0.22em] uppercase text-[#C8A96A] font-medium">
              Customer Care
            </h4>
            <ul className="space-y-2.5 text-sm text-white/70">
              <li><Link to="/about" className="hover:text-white transition-colors">About V³</Link></li>
              <li><Link to="/contact" className="hover:text-white transition-colors">Customer Support</Link></li>
              <li><Link to="/orders" className="hover:text-white transition-colors">Track Your Order</Link></li>
              <li><Link to="/policies/shipping" className="hover:text-white transition-colors">Shipping Information</Link></li>
              <li><Link to="/policies/returns" className="hover:text-white transition-colors">Return Policy</Link></li>
            </ul>
          </div>

          {/* Legal & Concierge */}
          <div className="lg:col-span-3 space-y-4">
            <h4 className="text-[11px] tracking-[0.22em] uppercase text-[#C8A96A] font-medium">
              Legal & Concierge
            </h4>
            <ul className="space-y-2.5 text-sm text-white/70">
              <li><Link to="/policies/privacy" className="hover:text-white transition-colors">Privacy Policy</Link></li>
              <li><Link to="/policies/terms" className="hover:text-white transition-colors">Terms & Conditions</Link></li>
            </ul>
            <div className="pt-3 border-t border-white/10 text-xs text-white/60 space-y-1">
              <p className="text-white/80 font-medium">Client Concierge</p>
              <p>{settings.support_email}</p>
              <p>Mon – Sat · 10:00 AM – 7:00 PM IST</p>
            </div>
          </div>
        </div>

        <div className="mt-14 pt-6 border-t border-white/10 flex flex-col sm:flex-row items-center justify-between gap-4 text-[11px] tracking-[0.14em] uppercase text-white/50">
          <p>© {new Date().getFullYear()} V³ (V Cube). All Rights Reserved.</p>
          <p>Crafted with timeless restraint · Worldwide Shipping</p>
        </div>
      </div>
    </footer>
  );
};
