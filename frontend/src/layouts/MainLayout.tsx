import React from 'react';
import { Outlet } from 'react-router-dom';
import { AnnouncementBar } from '../components/AnnouncementBar';
import { Navbar } from '../components/Navbar';
import { Footer } from '../components/Footer';
import { SearchOverlay } from '../components/SearchOverlay';
import { CartDrawer } from '../components/CartDrawer';
import { WhatsAppWidget } from '../components/WhatsAppWidget';

export const MainLayout: React.FC = () => {
  return (
    <div className="min-h-screen flex flex-col bg-[#FAF9F6] text-[#333333]">
      <AnnouncementBar />
      <Navbar />
      <main className="flex-1">
        <Outlet />
      </main>
      <Footer />
      <SearchOverlay />
      <CartDrawer />
      <WhatsAppWidget />
    </div>
  );
};
