"use client";
import React from "react";
import Link from "next/link";

export default function AboutPage() {
  return (
    <div className="mx-auto max-w-[960px] px-4 md:px-8 py-12 pb-20 space-y-5">
      <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#D90429]">About SKRIVOO Clothing</p>
      <h1 className="font-anton uppercase text-4xl">Wear the Attitude.</h1>
      <p className="text-sm text-[#374151] leading-relaxed">
        Founded by Shiva in Tirupati, Andhra Pradesh, SKRIVOO delivers contemporary streetwear, tailored menswear, footwear, everyday accessories, and gym wear through our single Tirupati Flagship store and Pan-India online storefront.
      </p>
      <p className="text-xs text-[#525866] leading-relaxed">
        This public Vercel preview runs entirely inside your browser using synthetic sample data — Powered by STIF.AI.
      </p>
      <div className="flex gap-3 pt-2">
        <Link href="/men/" className="h-10 px-5 rounded-md bg-[#09090B] text-white text-xs font-bold uppercase inline-flex items-center">Explore Collection</Link>
        <Link href="/demo-access/" className="h-10 px-5 rounded-md border border-[#D1D5DB] text-xs font-bold uppercase inline-flex items-center">Business Portal</Link>
      </div>
    </div>
  );
}
