"use client";
import React from "react";
import Link from "next/link";
import { MapPin, Truck } from "lucide-react";

export default function StoresPage() {
  return (
    <div className="mx-auto max-w-[1000px] px-4 md:px-8 py-12 pb-20 space-y-6">
      <h1 className="font-anton uppercase text-3xl">SKRIVOO Store Location</h1>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <div className="rounded-2xl border border-[#E5E7EB] p-6 space-y-2">
          <MapPin className="w-5 h-5 text-[#D90429]" />
          <h2 className="font-outfit font-bold text-lg">SKRIVOO Tirupati Flagship</h2>
          <p className="text-xs text-[#525866] leading-relaxed">Our single active physical retail store &amp; POS billing counter located in Tirupati, Andhra Pradesh. Open 10:00 AM – 9:30 PM IST (demo).</p>
        </div>
        <div className="rounded-2xl border border-[#E5E7EB] p-6 space-y-2">
          <Truck className="w-5 h-5 text-[#D90429]" />
          <h2 className="font-outfit font-bold text-lg">Pan-India Online Delivery</h2>
          <p className="text-xs text-[#525866] leading-relaxed">Online orders ship nationwide from Tirupati — including Hyderabad, Bengaluru, Chennai, Mumbai &amp; Delhi. There is no physical Hyderabad branch.</p>
          <Link href="/men/" className="inline-flex text-xs font-bold text-[#D90429] hover:underline pt-1">Shop Online →</Link>
        </div>
      </div>
    </div>
  );
}
