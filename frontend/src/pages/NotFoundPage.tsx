import React from 'react';
import { Link } from 'react-router-dom';

export const NotFoundPage: React.FC = () => (
  <div className="min-h-[65vh] flex flex-col items-center justify-center px-4 text-center space-y-5">
    <p className="text-[11px] tracking-[0.28em] uppercase text-[#C8A96A]">404</p>
    <h1 className="font-serif text-5xl text-[#111111]">Page Not Found</h1>
    <p className="text-sm text-[#6E6A63] max-w-md">
      The page you are looking for has moved or no longer exists.
    </p>
    <Link
      to="/"
      className="px-8 py-3 bg-[#111111] text-white text-[11px] tracking-[0.22em] uppercase hover:bg-[#C8A96A] transition-colors"
    >
      Return Home
    </Link>
  </div>
);
