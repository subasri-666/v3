import React from 'react';
import { useParams } from 'react-router-dom';

const POLICIES: Record<string, { title: string; body: string[] }> = {
  shipping: {
    title: 'Shipping Information',
    body: [
      'Complimentary luxury shipping is provided on all domestic orders above ₹2,999. Standard shipping is ₹149 for orders below this threshold.',
      'In-stock pieces dispatch within 2–4 business days in signature V³ archival packaging. Custom-tailored blouses require an additional 5–7 business days.',
      'Worldwide express shipping is available via DHL and BlueDart Luxury partners with full tracking.',
    ],
  },
  returns: {
    title: 'Return & Exchange Policy',
    body: [
      'Unworn items in original packaging with intact tags may be requested for exchange within 7 days of delivery.',
      'Because heirloom silk sarees and bespoke tailored ensembles are finished to order, minor weave variations are celebrated marks of authentic handloom artistry.',
      'To initiate a return or exchange, contact concierge@vcube.studio with your order number.',
    ],
  },
  privacy: {
    title: 'Privacy Policy',
    body: [
      'V³ respects your privacy. Personal details collected during account creation and checkout are used solely to fulfill orders, provide concierge support, and share optional previews.',
      'Passwords are encrypted using bcrypt hashing, and online payments are processed securely via Razorpay. We never store your card numbers or sell personal data.',
    ],
  },
  terms: {
    title: 'Terms & Conditions',
    body: [
      'All designs, photography, trademarks, and brand assets under V³ (V Cube) remain the intellectual property of the house.',
      'Prices are listed in INR inclusive of applicable taxes unless stated otherwise for international duties.',
      'Orders may be cancelled prior to shipment directly through your My Orders dashboard.',
    ],
  },
};

export const PolicyPage: React.FC = () => {
  const { type } = useParams<{ type: string }>();
  const policy = POLICIES[type || 'shipping'] || POLICIES.shipping;

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-16 lg:py-24 space-y-6">
      <p className="text-[11px] tracking-[0.26em] uppercase text-[#A68646]">House Policies</p>
      <h1 className="font-serif text-4xl sm:text-5xl text-[#111111]">{policy.title}</h1>
      <div className="space-y-4 pt-4 border-t border-[#E5E0D6] text-sm text-[#4D4944] leading-relaxed">
        {policy.body.map((para, i) => (
          <p key={i}>{para}</p>
        ))}
      </div>
    </div>
  );
};
