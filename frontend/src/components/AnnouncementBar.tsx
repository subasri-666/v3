import React from 'react';
import { useStore } from '../context/StoreContext';

export const AnnouncementBar: React.FC = () => {
  const { settings } = useStore();
  const message =
    settings.announcement_text ||
    'WELCOME TO V³ – DISCOVER SOMETHING EXTRAORDINARY.';

  return (
    <div className="bg-[#111111] text-white text-[10px] sm:text-[11px] tracking-[0.22em] uppercase overflow-hidden border-b border-white/10">
      <div className="py-2.5 flex items-center justify-center md:hidden px-4 text-center">
        <span className="truncate font-medium">{message}</span>
      </div>
      <div className="hidden md:flex py-2.5">
        <div className="animate-marquee flex items-center gap-16 whitespace-nowrap">
          {Array.from({ length: 4 }).map((_, idx) => (
            <span key={idx} className="inline-flex items-center gap-16 font-medium">
              <span>{message}</span>
              <span className="w-1 h-1 rounded-full bg-[#C8A96A]" />
              <span>USE CODE <span className="text-[#C8A96A]">V3WELCOME</span> FOR 10% OFF YOUR FIRST ORDER</span>
              <span className="w-1 h-1 rounded-full bg-[#C8A96A]" />
            </span>
          ))}
        </div>
      </div>
    </div>
  );
};
