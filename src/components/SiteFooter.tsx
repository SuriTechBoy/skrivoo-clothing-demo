"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Lock, MapPin, Truck } from "lucide-react";
import { StaffPortalModal } from "./StaffPortalModal";

export function SiteFooter() {
  const pathname = usePathname();
  const [portalOpen, setPortalOpen] = useState(false);

  if (pathname?.startsWith("/admin") || pathname?.startsWith("/pos") || pathname?.startsWith("/whatsapp-sim")) {
    return null;
  }

  return (
    <>
      <footer className="bg-[#09090B] text-white border-t border-white/10">
        <div className="mx-auto max-w-[1600px] px-4 md:px-8 lg:px-14 pt-14 pb-24">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-10">
            <div className="space-y-4">
              <img src="/media/brand/skrivoo-logo-white.webp" alt="SKRIVOO" className="h-12 w-auto object-contain" />
              <p className="text-[13px] text-[#A3A3A3] leading-relaxed max-w-xs">
                Contemporary streetwear, menswear, footwear, accessories and gym wear. Client demonstration — sample data.
              </p>
              <div className="space-y-1.5 text-[12px] text-[#D4D4D8]">
                <p className="inline-flex items-center gap-1.5"><MapPin className="w-3.5 h-3.5 text-[#D90429]" /> SKRIVOO Tirupati Flagship (AP)</p>
                <p className="inline-flex items-center gap-1.5"><Truck className="w-3.5 h-3.5 text-[#D4B483]" /> Pan-India Online Delivery</p>
              </div>
            </div>

            <div className="space-y-2.5 text-[13px]">
              <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#D4B483] mb-3">Shop</p>
              <Link href="/men/" className="block text-[#D4D4D8] hover:text-white">Men</Link>
              <Link href="/footwear/" className="block text-[#D4D4D8] hover:text-white">Footwear</Link>
              <Link href="/accessories/" className="block text-[#D4D4D8] hover:text-white">Accessories</Link>
              <Link href="/gym-wear/" className="block text-[#D4D4D8] hover:text-white">Gym Wear</Link>
              <Link href="/new-arrivals/" className="block text-[#D4D4D8] hover:text-white">New Arrivals</Link>
              <Link href="/offers/" className="block text-[#D4D4D8] hover:text-white">Offers &amp; Coupons</Link>
            </div>

            <div className="space-y-2.5 text-[13px]">
              <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#D4B483] mb-3">Explore Demo</p>
              <Link href="/account/" className="block text-[#D4D4D8] hover:text-white">Orders &amp; Loyalty</Link>
              <Link href="/live-sync/" className="block text-[#D4D4D8] hover:text-white">Live Stock Sync Demo</Link>
              <Link href="/whatsapp-sim/" className="block text-[#D4D4D8] hover:text-white">WhatsApp Simulator</Link>
              <Link href="/support/" className="block text-[#D4D4D8] hover:text-white">Support Desk</Link>
              <Link href="/stores/" className="block text-[#D4D4D8] hover:text-white">Tirupati Store</Link>
              <Link href="/about/" className="block text-[#D4D4D8] hover:text-white">About SKRIVOO</Link>
            </div>

            <div className="space-y-3 flex flex-col justify-between">
              <div className="space-y-2">
                <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#D4B483]">Business Portal</p>
                <p className="text-[12px] text-[#A3A3A3]">
                  Explore CEO Executive BI, Admin Operations, Counter POS &amp; WhatsApp AI — no login required.
                </p>
              </div>
              <div className="space-y-2.5">
                <button
                  type="button"
                  data-testid="footer-staff-login"
                  onClick={() => setPortalOpen(true)}
                  className="w-full h-11 px-5 rounded-lg bg-[#D4B483] text-[#09090B] text-[12px] font-bold uppercase tracking-[0.14em] inline-flex items-center justify-center gap-2 hover:bg-[#E5C99A] transition-colors"
                >
                  <Lock className="w-4 h-4" /> Staff Login
                </button>
                <p className="text-[11px] text-[#A3A3A3] text-center">
                  Powered by <strong className="text-white">STIF.AI</strong>
                </p>
              </div>
            </div>
          </div>

          <div className="mt-10 pt-5 border-t border-white/10 flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#A3A3A3]">
            <span>© {new Date().getFullYear()} SKRIVOO CLOTHING. Public client demonstration — browser-local sample data only.</span>
            <span>No real payments or messages are sent.</span>
          </div>
        </div>
      </footer>
      <StaffPortalModal open={portalOpen} onClose={() => setPortalOpen(false)} />
    </>
  );
}
