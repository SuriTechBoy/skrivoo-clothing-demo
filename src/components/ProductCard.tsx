"use client";

import React from "react";
import Link from "next/link";
import { Heart } from "lucide-react";
import type { DemoProduct } from "@/lib/demo-db/schema";
import { useDemo } from "./DemoProvider";

export function ProductCard({ product }: { product: DemoProduct }) {
  const { state, toggleWishlist } = useDemo();
  const saved = Boolean(state?.wishlistIds.includes(product.id));
  const primary = product.media[0];
  const imgUrl = primary?.url || "/media/brand/skrivoo-logo-black.webp";
  const colour = primary?.colour || product.variants[0]?.colour || "";
  const totalStock = product.variants.reduce((a, b) => a + Math.max(0, b.qtyAvailable), 0);
  const href = `/product/?slug=${encodeURIComponent(product.slug)}${colour ? `&colour=${encodeURIComponent(colour)}` : ""}`;

  return (
    <div className="group bg-white border border-[#E5E7EB] hover:border-[#09090B] transition-colors rounded-xl overflow-hidden flex flex-col">
      <div className="relative aspect-[4/5] bg-[#F5F5F5] overflow-hidden">
        <Link href={href} className="block w-full h-full">
          <img src={imgUrl} alt={product.title} loading="lazy" className="w-full h-full object-cover object-top group-hover:scale-[1.03] transition-transform duration-500" />
        </Link>
        <button
          type="button"
          onClick={() => toggleWishlist(product.id)}
          aria-label={saved ? "Remove from wishlist" : "Add to wishlist"}
          className="absolute top-2.5 right-2.5 w-8 h-8 rounded-full bg-white/95 shadow flex items-center justify-center hover:scale-105 transition-transform"
        >
          <Heart className={`w-4 h-4 ${saved ? "fill-[#D90429] text-[#D90429]" : "text-[#111318]"}`} />
        </button>
        {totalStock === 0 && (
          <span className="absolute bottom-2.5 left-2.5 px-2 py-0.5 rounded bg-[#09090B]/90 text-white text-[10px] font-bold uppercase">Sold Out</span>
        )}
      </div>
      <div className="p-3 flex-1 flex flex-col justify-between gap-1.5">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-wider text-[#525866]">{product.category}</p>
          <Link href={href} className="font-outfit text-[14px] font-bold text-[#111318] hover:text-[#D90429] block truncate">{product.title}</Link>
        </div>
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-baseline gap-2 tabular-nums">
            <span className="text-[14px] font-extrabold text-[#111318]">₹{Math.round(product.pricePaise / 100).toLocaleString("en-IN")}</span>
            {product.compareAtPaise && product.compareAtPaise > product.pricePaise && (
              <span className="text-[11px] text-[#6B7280] line-through">₹{Math.round(product.compareAtPaise / 100).toLocaleString("en-IN")}</span>
            )}
          </div>
          <span className={`text-[10px] font-bold ${totalStock === 0 ? "text-[#B91C1C]" : "text-[#16803C]"}`}>
            {totalStock === 0 ? "0 left" : `${totalStock} qty`}
          </span>
        </div>
      </div>
    </div>
  );
}
