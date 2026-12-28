"use client";

import React from "react";
import Link from "next/link";
import { MapPin, MessageCircle, ShieldCheck, Truck } from "lucide-react";

export default function SupportPage() {
  return (
    <div className="mx-auto max-w-[1100px] px-4 md:px-8 py-12 space-y-8">
      <div className="border-b border-[#E5E7EB] pb-4">
        <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#D90429]">SKRIVOO Care · Tirupati Flagship</p>
        <h1 className="font-anton uppercase text-3xl mt-1">Customer Support</h1>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <div className="rounded-xl border border-[#E5E7EB] p-5 space-y-2">
          <MapPin className="w-5 h-5 text-[#D90429]" />
          <h2 className="font-outfit font-bold">Flagship Store Location</h2>
          <p className="text-xs text-[#525866] leading-relaxed">SKRIVOO Tirupati Flagship, Andhra Pradesh. Single active physical retail store & counter billing hub. Open 10:00 AM – 9:30 PM IST (demo).</p>
        </div>
        <div className="rounded-xl border border-[#E5E7EB] p-5 space-y-2">
          <Truck className="w-5 h-5 text-[#D90429]" />
          <h2 className="font-outfit font-bold">Pan-India Online Delivery</h2>
          <p className="text-xs text-[#525866] leading-relaxed">Dispatched from Tirupati to Hyderabad, Bengaluru, Chennai, Mumbai, Delhi & 19,000+ pin codes. Free shipping above ₹999.</p>
        </div>
        <div className="rounded-xl border border-[#E5E7EB] p-5 space-y-2">
          <MessageCircle className="w-5 h-5 text-[#16803C]" />
          <h2 className="font-outfit font-bold">WhatsApp Assistant (Simulated)</h2>
          <p className="text-xs text-[#525866] leading-relaxed">Try English, Telugu, Tenglish, or Hindi queries, consent controls (STOP/START), and order receipts inside our WhatsApp Studio.</p>
          <Link href="/whatsapp-sim/" className="inline-flex text-xs font-bold text-[#16803C] hover:underline">Open WhatsApp Simulator →</Link>
        </div>
        <div className="rounded-xl border border-[#E5E7EB] p-5 space-y-2">
          <ShieldCheck className="w-5 h-5 text-[#D90429]" />
          <h2 className="font-outfit font-bold">Public Client Demonstration Notice</h2>
          <p className="text-xs text-[#525866] leading-relaxed">All payments, orders, customer profiles, and business KPIs in this preview are synthetic sample data stored solely inside your browser.</p>
        </div>
      </div>
    </div>
  );
}
