"use client";

import React from "react";
import Link from "next/link";
import { Heart, Trash2 } from "lucide-react";
import { useDemo } from "@/components/DemoProvider";
import { ProductCard } from "@/components/ProductCard";

export default function WishlistPage() {
  const { state, toggleWishlist } = useDemo();
  const saved = state ? state.products.filter((p) => state.wishlistIds.includes(p.id)) : [];

  return (
    <div className="mx-auto max-w-[1400px] px-4 md:px-8 lg:px-14 py-10 space-y-6">
      <div className="border-b border-[#E5E7EB] pb-4 flex items-center justify-between">
        <div>
          <h1 className="font-anton uppercase text-3xl flex items-center gap-2"><Heart className="w-6 h-6 text-[#D90429]" /> Wishlist</h1>
          <p className="text-xs text-[#525866] mt-1">{saved.length} saved style(s) in your browser demo</p>
        </div>
        <Link href="/men/" className="text-xs font-bold uppercase tracking-wider text-[#D90429] hover:underline">Continue Shopping</Link>
      </div>

      {saved.length === 0 ? (
        <div className="py-20 text-center space-y-3 rounded-2xl border border-dashed border-[#D1D5DB]">
          <p className="font-outfit font-bold text-lg">Your wishlist is empty</p>
          <p className="text-xs text-[#525866]">Tap the heart icon on any style to save it here.</p>
          <Link href="/men/" className="inline-flex h-10 px-5 items-center rounded-md bg-[#09090B] text-white text-xs font-bold uppercase">Explore Men</Link>
        </div>
      ) : (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
          {saved.map((p) => (
            <div key={p.id} className="relative">
              <ProductCard product={p} />
              <button
                type="button" onClick={() => toggleWishlist(p.id)}
                className="mt-2 w-full h-8 rounded-md border border-[#E5E7EB] text-[11px] font-semibold inline-flex items-center justify-center gap-1 hover:border-[#B91C1C] hover:text-[#B91C1C]"
              >
                <Trash2 className="w-3.5 h-3.5" /> Remove
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
