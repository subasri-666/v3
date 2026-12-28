import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';

export const AboutPage: React.FC = () => (
  <div className="bg-[#FAF9F6]">
    <section className="relative h-[55vh] min-h-[380px] flex items-center justify-center bg-[#111111] overflow-hidden">
      <img
        src="/images/atelier-mono.jpg"
        alt="V³ Atelier"
        className="absolute inset-0 w-full h-full object-cover opacity-50"
      />
      <div className="relative z-10 text-center px-4 space-y-3">
        <p className="text-[11px] tracking-[0.28em] uppercase text-[#C8A96A]">Our Story</p>
        <h1 className="font-serif text-5xl sm:text-6xl text-white font-light">
          About V<sup>3</sup> (V Cube)
        </h1>
        <p className="text-sm sm:text-base text-white/80 max-w-lg mx-auto">
          Beyond Ordinary. Define Your Style.
        </p>
      </div>
    </section>

    <section className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-10 py-20 space-y-16">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-12 items-center">
        <div className="space-y-5">
          <p className="text-[11px] tracking-[0.26em] uppercase text-[#A68646]">Philosophy</p>
          <h2 className="font-serif text-4xl text-[#111111] leading-tight">
            Where Heritage Craft Meets Quiet Modernity
          </h2>
          <p className="text-sm text-[#4D4944] leading-relaxed">
            Founded with a singular vision to elevate Indian heritage drapery and contemporary
            eveningwear into timeless global luxury, V³ stands for three enduring pillars:
            <strong> Vision, Versatility, and Value</strong>.
          </p>
          <p className="text-sm text-[#4D4944] leading-relaxed">
            We partner directly with master handloom weavers across Kanchipuram and Varanasi while
            sculpting modern silhouettes in our design studio. Every piece is produced in small,
            intentional runs — ensuring exclusivity and heirloom durability.
          </p>
          <Link
            to="/shop"
            className="inline-flex items-center gap-2 px-7 py-3 bg-[#111111] text-white text-[11px] tracking-[0.22em] uppercase hover:bg-[#C8A96A] transition-colors"
          >
            Explore Our Craft <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
        <div className="aspect-[3/4] bg-[#F2EFE9] overflow-hidden">
          <img
            src="/images/signature-lookbook.jpg"
            alt="V³ craftsmanship"
            className="w-full h-full object-cover"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 pt-10 border-t border-[#E5E0D6] text-center">
        {[
          { num: '140+', label: 'Artisan Hours Per Heirloom Saree' },
          { num: '100%', label: 'Authenticated Pure Silk & Weaves' },
          { num: 'Global', label: 'Insured Worldwide Concierge Delivery' },
        ].map((s) => (
          <div key={s.label} className="bg-white border border-[#E5E0D6] p-8 space-y-2">
            <p className="font-serif text-4xl text-[#111111]">{s.num}</p>
            <p className="text-xs tracking-[0.12em] uppercase text-[#6E6A63]">{s.label}</p>
          </div>
        ))}
      </div>
    </section>
  </div>
);
