"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { Check, Copy, Tag } from "lucide-react";
import { useDemo } from "@/components/DemoProvider";
import { ProductCard } from "@/components/ProductCard";

export default function OffersPage() {
  const { state, ready, toast } = useDemo();
  const [copiedCode, setCopiedCode] = useState<string | null>(null);

  const coupons = state?.coupons || [];
  const discountedProducts = useMemo(() => {
    if (!state) return [];
    const list = state.products.filter(
      (p) => p.status === "PUBLISHED" && p.photoVerified && p.compareAtPaise && p.compareAtPaise > p.pricePaise
    );
    return list.length > 0 ? list.slice(0, 12) : state.products.filter((p) => p.status === "PUBLISHED" && p.photoVerified).slice(0, 8);
  }, [state]);

  const copyCode = async (code: string) => {
    try {
      await navigator.clipboard.writeText(code);
    } catch {
      // clipboard blocked in some headless modes
    }
    setCopiedCode(code);
    toast(`Copied coupon ${code}`);
    setTimeout(() => setCopiedCode(null), 1800);
  };

  return (
    <div className="mx-auto max-w-[1600px] px-4 md:px-8 lg:px-14 py-10 pb-20 space-y-10">
      <div className="border-b border-[#E5E7EB] pb-5">
        <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#D90429]">Client Demonstration — Active Offers</p>
        <h1 className="font-anton uppercase text-3xl sm:text-4xl mt-1">Offers &amp; Coupons</h1>
        <p className="text-[13px] text-[#525866] mt-1">Apply these active demo codes at checkout. Calculated in integer paise.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {coupons.map((c) => {
          const discLabel = c.type === "PERCENT" ? `${c.value}% OFF` : `₹${Math.round(c.value / 100).toLocaleString("en-IN")} FLAT OFF`;
          const minInr = Math.round(c.minOrderPaise / 100).toLocaleString("en-IN");
          return (
            <div key={c.code} className="rounded-2xl border border-[#E5E7EB] bg-[#09090B] text-white p-6 flex flex-col justify-between gap-4">
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-widest text-[#D4B483]">
                    <Tag className="w-3.5 h-3.5" /> {c.active ? "Active Demo Offer" : "Inactive"}
                  </span>
                  <span className="px-2.5 py-0.5 rounded bg-[#D90429] text-[11px] font-bold">{discLabel}</span>
                </div>
                <p className="font-anton text-3xl tracking-wider">{c.code}</p>
                <p className="text-xs text-white/80">{c.description} · Minimum order ₹{minInr}</p>
                <p className="text-[11px] text-white/55">{c.expiresAt ? `Valid until ${c.expiresAt}` : "No expiry during client demonstration"}</p>
              </div>
              <div className="flex gap-2.5">
                <button
                  type="button"
                  onClick={() => void copyCode(c.code)}
                  className="h-10 px-4 rounded-lg bg-white text-[#09090B] text-xs font-bold uppercase inline-flex items-center gap-1.5 hover:bg-[#D4B483]"
                >
                  {copiedCode === c.code ? <><Check className="w-3.5 h-3.5" /> Copied</> : <><Copy className="w-3.5 h-3.5" /> Copy Code</>}
                </button>
                <Link href="/checkout/" className="h-10 px-4 rounded-lg border border-white/25 text-white text-xs font-bold uppercase inline-flex items-center hover:border-white">
                  Go to Checkout
                </Link>
              </div>
            </div>
          );
        })}
      </div>

      <section className="space-y-5">
        <h2 className="font-anton uppercase text-2xl">Eligible Drop Picks</h2>
        {!ready ? (
          <div className="py-12 text-center text-sm text-[#525866]">Loading offers…</div>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
            {discountedProducts.map((p) => <ProductCard key={p.id} product={p} />)}
          </div>
        )}
      </section>
    </div>
  );
}
