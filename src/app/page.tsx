"use client";

import React, { useMemo } from "react";
import Link from "next/link";
import { ArrowRight, MapPin, Truck, ShieldCheck, RefreshCw } from "lucide-react";
import { HeroRunway } from "@/components/HeroRunway";
import { FoundersEdit } from "@/components/FoundersEdit";
import { ProductCard } from "@/components/ProductCard";
import { useDemo } from "@/components/DemoProvider";

const DEPT_CARDS = [
  { name: "Men", href: "/men/", desc: "Shirts, Oversized Tees, Jackets & Cargos", img: "/media/client-catalog/menswear/28a-racing-jacket-black-and-red.webp" },
  { name: "Footwear", href: "/footwear/", desc: "Sneakers, Loafers, Boots & Formal Shoes", img: "/media/client-catalog/footwear/01a-sneakers-white.webp" },
  { name: "Accessories", href: "/accessories/", desc: "Watches, Perfumes, Caps & Wallets", img: "/media/client-catalog/accessories/01a-watches-matte-black.webp" },
  { name: "Gym Wear", href: "/gym-wear/", desc: "Compression Tops, Pump Covers & Shorts", img: "/media/client-catalog/gymwear/01a-compression-top-black.webp" },
];

export default function HomePage() {
  const { state } = useDemo();

  const verifiedProducts = useMemo(
    () => (state ? state.products.filter((p) => p.status === "PUBLISHED" && p.photoVerified) : []),
    [state]
  );

  const newArrivals = useMemo(
    () => verifiedProducts.filter((p) => p.isNewArrival).slice(0, 8),
    [verifiedProducts]
  );

  const featuredPicks = useMemo(
    () => verifiedProducts.filter((p) => p.isBestseller).slice(0, 8),
    [verifiedProducts]
  );

  const fallbackGrid = verifiedProducts.slice(0, 8);
  const arrivalsDisplay = newArrivals.length >= 4 ? newArrivals : fallbackGrid;
  const featuredDisplay = featuredPicks.length >= 4 ? featuredPicks : verifiedProducts.slice(8, 16);

  return (
    <div className="bg-white text-[#09090B]">
      {/* 1. Full-Width 2-Second Continuous-Video Interactive Founder Runway */}
      <HeroRunway />

      {/* 2. Shop by Department */}
      <section className="mx-auto max-w-[1600px] px-4 md:px-8 lg:px-14 py-14">
        <div className="flex items-end justify-between gap-4 mb-7">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#D90429]">Collections</p>
            <h2 className="font-anton uppercase text-3xl sm:text-4xl mt-1">Shop by Department</h2>
          </div>
          <Link href="/men/" className="text-[12px] font-bold uppercase tracking-wider inline-flex items-center gap-1 hover:text-[#D90429]">
            View All <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {DEPT_CARDS.map((d) => (
            <Link key={d.name} href={d.href} className="group relative aspect-[3/4] rounded-xl overflow-hidden bg-[#111318] block">
              <img
                src={d.img}
                alt={d.name}
                onError={(e) => { (e.currentTarget as HTMLImageElement).src = "/media/brand/skrivoo-logo-white.webp"; }}
                className="w-full h-full object-cover object-top transition-transform duration-500 group-hover:scale-105"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/25 to-transparent" />
              <div className="absolute inset-x-0 bottom-0 p-4 text-white">
                <h3 className="font-anton uppercase text-xl sm:text-2xl tracking-wide">{d.name}</h3>
                <p className="text-[11px] text-white/80 mt-0.5 line-clamp-1">{d.desc}</p>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* 3. New Arrivals */}
      <section className="mx-auto max-w-[1600px] px-4 md:px-8 lg:px-14 pb-16">
        <div className="flex items-end justify-between gap-4 mb-7 border-t border-[#E5E7EB] pt-12">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#D90429]">Just Landed</p>
            <h2 className="font-anton uppercase text-3xl sm:text-4xl mt-1">New Arrivals</h2>
          </div>
          <Link href="/men/" className="text-[12px] font-bold uppercase tracking-wider inline-flex items-center gap-1 hover:text-[#D90429]">
            Shop Drops <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
        {arrivalsDisplay.length === 0 ? (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {[0, 1, 2, 3].map((i) => <div key={i} className="aspect-[3/4] rounded-xl bg-[#F3F4F6] animate-pulse" />)}
          </div>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
            {arrivalsDisplay.map((p) => <ProductCard key={p.id} product={p} />)}
          </div>
        )}
      </section>

      {/* 4. The Founder's Edit (Verified Exact / Similar Style labels) */}
      <FoundersEdit />

      {/* 5. Featured Picks */}
      <section className="mx-auto max-w-[1600px] px-4 md:px-8 lg:px-14 py-16">
        <div className="flex items-end justify-between gap-4 mb-7">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#D90429]">Most Wanted</p>
            <h2 className="font-anton uppercase text-3xl sm:text-4xl mt-1">Featured Picks</h2>
          </div>
          <Link href="/live-sync/" className="text-[12px] font-bold uppercase tracking-wider text-[#D90429] hover:underline inline-flex items-center gap-1">
            Live Stock Sync Demo <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
          {featuredDisplay.map((p) => <ProductCard key={p.id} product={p} />)}
        </div>
      </section>

      {/* 6. Tirupati Flagship Store & Pan-India Delivery Band */}
      <section className="bg-[#F6F7F9] border-t border-[#E5E7EB]">
        <div className="mx-auto max-w-[1600px] px-4 md:px-8 lg:px-14 py-14 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-6 space-y-3">
            <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#D90429]">One Flagship · Pan-India Shipping</p>
            <h2 className="font-anton uppercase text-3xl sm:text-4xl">SKRIVOO Tirupati Flagship</h2>
            <p className="text-[14px] text-[#525866] leading-relaxed max-w-xl">
              Visit our single flagship clothing destination in Tirupati, Andhra Pradesh — backed by one unified inventory shared across the physical POS counter and our Pan-India online storefront.
            </p>
            <div className="pt-2 flex flex-wrap gap-3">
              <Link href="/demo-access/" className="h-10 px-5 rounded-md bg-[#09090B] text-white text-xs font-bold uppercase tracking-wider inline-flex items-center gap-2 hover:bg-[#D90429]">
                Explore Business Demo <ArrowRight className="w-3.5 h-3.5" />
              </Link>
              <Link href="/support/" className="h-10 px-5 rounded-md border border-[#111318]/25 text-xs font-bold uppercase tracking-wider inline-flex items-center">
                Store Support
              </Link>
            </div>
          </div>
          <div className="lg:col-span-6 grid grid-cols-2 gap-3.5">
            {[
              { icon: MapPin, title: "Tirupati Flagship", text: "Single physical retail store & counter billing in Andhra Pradesh." },
              { icon: Truck, title: "Pan-India Delivery", text: "Online orders ship nationwide across Hyderabad, Bengaluru, Chennai & beyond." },
              { icon: RefreshCw, title: "Unified Stock Sync", text: "Every POS bill & online order updates one shared inventory immediately." },
              { icon: ShieldCheck, title: "Client Demo Sandbox", text: "Safe synthetic sample data stored strictly in your browser." },
            ].map((item) => (
              <div key={item.title} className="rounded-xl bg-white border border-[#E5E7EB] p-4 space-y-1.5">
                <item.icon className="w-5 h-5 text-[#D90429]" />
                <p className="font-outfit font-bold text-sm">{item.title}</p>
                <p className="text-[12px] text-[#525866] leading-snug">{item.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
