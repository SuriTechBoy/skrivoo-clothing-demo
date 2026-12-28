"use client";

import React, { Suspense, useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { ArrowLeft, Check, Heart, ShieldCheck, ShoppingBag, Truck } from "lucide-react";
import { useDemo } from "@/components/DemoProvider";
import { ProductCard } from "@/components/ProductCard";
import { compareStandardSizes } from "@/lib/catalog/size-sort";

function ProductDetailInner() {
  const params = useSearchParams();
  const slug = params.get("slug") || "";
  const paramColour = params.get("colour") || "";
  const { state, ready, addToBag, toggleWishlist } = useDemo();

  const product = useMemo(() => {
    if (!state) return null;
    if (slug) return state.products.find((p) => p.slug === slug || p.styleCode.toLowerCase() === slug.toLowerCase()) || null;
    return state.products.find((p) => p.status === "PUBLISHED" && p.photoVerified) || null;
  }, [state, slug]);

  const colours = useMemo(() => (product ? Array.from(new Set(product.variants.map((v) => v.colour))) : []), [product]);
  const [pickedColour, setPickedColour] = useState<string>("");
  const activeColour = pickedColour && colours.includes(pickedColour) ? pickedColour : paramColour && colours.includes(paramColour) ? paramColour : colours[0] || "";

  const variantsForColour = useMemo(() => {
    if (!product) return [];
    return product.variants.filter((v) => v.colour === activeColour).sort((a, b) => compareStandardSizes(a.size, b.size));
  }, [product, activeColour]);

  const [pickedVarId, setPickedVarId] = useState<string>("");
  const activeVariant =
    variantsForColour.find((v) => v.id === pickedVarId) ||
    variantsForColour.find((v) => v.qtyAvailable > 0) ||
    variantsForColour[0];

  const [activeImg, setActiveImg] = useState<string>("");
  const mediaList = useMemo(() => {
    if (!product) return [];
    const matching = product.media.filter((m) => m.colour.toLowerCase() === activeColour.toLowerCase());
    return matching.length > 0 ? matching : product.media;
  }, [product, activeColour]);

  const mainImage = activeImg && mediaList.some((m) => m.url === activeImg) ? activeImg : mediaList[0]?.url || "/media/brand/skrivoo-logo-black.webp";
  const [justAdded, setJustAdded] = useState(false);

  const related = useMemo(() => {
    if (!state || !product) return [];
    return state.products
      .filter((p) => p.id !== product.id && p.status === "PUBLISHED" && p.photoVerified && p.department === product.department)
      .slice(0, 4);
  }, [state, product]);

  if (!ready) {
    return <div className="mx-auto max-w-[1400px] px-4 py-20 text-center text-sm text-[#525866]">Loading product details…</div>;
  }

  if (!product) {
    return (
      <div className="mx-auto max-w-[900px] px-4 py-24 text-center space-y-4">
        <h1 className="font-anton uppercase text-3xl">Product Not Found</h1>
        <p className="text-sm text-[#525866]">This style may have been archived or removed from your browser demo catalogue.</p>
        <Link href="/men/" className="inline-flex h-10 px-5 items-center rounded-md bg-[#09090B] text-white text-xs font-bold uppercase">Browse Catalogue</Link>
      </div>
    );
  }

  const saved = state?.wishlistIds.includes(product.id);
  const priceInr = Math.round(product.pricePaise / 100);
  const mrpInr = product.compareAtPaise ? Math.round(product.compareAtPaise / 100) : null;
  const discountPct = mrpInr && mrpInr > priceInr ? Math.round(((mrpInr - priceInr) / mrpInr) * 100) : 0;

  return (
    <div className="mx-auto max-w-[1400px] px-4 md:px-8 lg:px-14 py-8 space-y-14">
      <div className="flex items-center gap-2 text-xs text-[#525866]">
        <Link href={`/${product.department.toLowerCase().replace(" ", "-")}/`} className="inline-flex items-center gap-1 hover:text-[#09090B]">
          <ArrowLeft className="w-3.5 h-3.5" /> {product.department}
        </Link>
        <span>/</span>
        <span>{product.category}</span>
        <span>/</span>
        <span className="text-[#09090B] font-semibold truncate">{product.title}</span>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
        {/* Gallery */}
        <div className="lg:col-span-6 space-y-3">
          <div className="aspect-[4/5] rounded-2xl overflow-hidden bg-[#F5F5F5] border border-[#E5E7EB]">
            <img src={mainImage} alt={`${product.title} - ${activeColour}`} className="w-full h-full object-cover object-top" />
          </div>
          {mediaList.length > 1 && (
            <div className="flex gap-2.5 overflow-x-auto pb-1">
              {mediaList.map((m) => (
                <button
                  key={m.id} type="button" onClick={() => setActiveImg(m.url)}
                  className={`w-16 aspect-[4/5] rounded-lg overflow-hidden border-2 shrink-0 ${mainImage === m.url ? "border-[#D90429]" : "border-transparent opacity-75 hover:opacity-100"}`}
                >
                  <img src={m.url} alt="" className="w-full h-full object-cover object-top" />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Info */}
        <div className="lg:col-span-6 space-y-6">
          <div className="space-y-2 border-b border-[#E5E7EB] pb-5">
            <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#D90429]">{product.department} · {product.category} · {product.styleCode}</p>
            <h1 className="font-outfit text-2xl sm:text-3xl font-extrabold text-[#09090B]">{product.title}</h1>
            <div className="flex items-baseline gap-3 pt-1">
              <span className="font-outfit text-2xl font-extrabold tabular-nums">₹{priceInr.toLocaleString("en-IN")}</span>
              {mrpInr && mrpInr > priceInr && (
                <>
                  <span className="text-sm text-[#9CA3AF] line-through tabular-nums">₹{mrpInr.toLocaleString("en-IN")}</span>
                  <span className="text-xs font-bold text-[#16803C]">{discountPct}% OFF</span>
                </>
              )}
            </div>
            <p className="text-[13px] text-[#525866] leading-relaxed pt-1">{product.description}</p>
          </div>

          {/* Colour Selector */}
          <div className="space-y-2">
            <p className="text-xs font-bold uppercase tracking-wider">Colour: <span className="text-[#525866] font-semibold">{activeColour}</span></p>
            <div className="flex flex-wrap gap-2">
              {colours.map((c) => (
                <button
                  key={c} type="button" onClick={() => { setPickedColour(c); setPickedVarId(""); setActiveImg(""); }}
                  className={`h-9 px-3.5 rounded-md text-xs font-semibold border ${activeColour === c ? "bg-[#09090B] text-white border-[#09090B]" : "border-[#D1D5DB] hover:border-[#09090B]"}`}
                >
                  {c}
                </button>
              ))}
            </div>
          </div>

          {/* Size Selector */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <p className="text-xs font-bold uppercase tracking-wider">Size: <span className="text-[#525866] font-semibold">{activeVariant?.size || "—"}</span></p>
              {activeVariant && (
                <span className={`text-xs font-semibold ${activeVariant.qtyAvailable === 0 ? "text-[#B91C1C]" : activeVariant.qtyAvailable <= 2 ? "text-[#B45309]" : "text-[#16803C]"}`}>
                  {activeVariant.qtyAvailable === 0 ? "Sold Out" : `${activeVariant.qtyAvailable} unit(s) in Tirupati stock`}
                </span>
              )}
            </div>
            <div className="flex flex-wrap gap-2">
              {variantsForColour.map((v) => (
                <button
                  key={v.id} type="button" disabled={v.qtyAvailable <= 0}
                  onClick={() => setPickedVarId(v.id)}
                  className={`min-w-[44px] h-10 px-3 rounded-md text-xs font-bold border ${
                    activeVariant?.id === v.id
                      ? "bg-[#09090B] text-white border-[#09090B]"
                      : v.qtyAvailable <= 0
                        ? "bg-[#F3F4F6] text-[#9CA3AF] border-[#E5E7EB] line-through cursor-not-allowed"
                        : "bg-white border-[#D1D5DB] hover:border-[#09090B]"
                  }`}
                >
                  {v.size}
                </button>
              ))}
            </div>
          </div>

          {/* Actions */}
          <div className="flex gap-3 pt-2">
            <button
              type="button"
              data-testid="pdp-add-to-bag"
              disabled={!activeVariant || activeVariant.qtyAvailable <= 0}
              onClick={() => {
                if (!activeVariant) return;
                const res = addToBag(activeVariant.id, 1);
                if (res.ok) { setJustAdded(true); setTimeout(() => setJustAdded(false), 1800); }
              }}
              className="flex-1 h-12 rounded-md bg-[#09090B] text-white text-xs font-bold uppercase tracking-[0.16em] inline-flex items-center justify-center gap-2 hover:bg-[#D90429] disabled:opacity-40"
            >
              {justAdded ? <><Check className="w-4 h-4" /> Added to Bag</> : <><ShoppingBag className="w-4 h-4" /> Add to Bag</>}
            </button>
            <button
              type="button"
              onClick={() => toggleWishlist(product.id)}
              aria-label="Toggle wishlist"
              className="w-12 h-12 rounded-md border border-[#D1D5DB] inline-flex items-center justify-center hover:border-[#D90429]"
            >
              <Heart className={`w-5 h-5 ${saved ? "fill-[#D90429] text-[#D90429]" : ""}`} />
            </button>
          </div>

          <div className="rounded-xl bg-[#F6F7F9] border border-[#E5E7EB] p-4 grid grid-cols-2 gap-3 text-xs">
            <div><span className="text-[#525866] block">Fit</span><strong>{product.fit || "Regular"}</strong></div>
            <div><span className="text-[#525866] block">Fabric / Material</span><strong>{product.fabric || "Premium Blend"}</strong></div>
            <div><span className="text-[#525866] block">SKU</span><strong className="font-mono">{activeVariant?.sku || product.styleCode}</strong></div>
            <div><span className="text-[#525866] block">Barcode</span><strong className="font-mono">{activeVariant?.barcode || "—"}</strong></div>
          </div>

          <div className="space-y-2 text-xs text-[#525866]">
            <p className="flex items-center gap-2"><Truck className="w-4 h-4 text-[#D90429]" /> Pan-India delivery · Free shipping above ₹999 (simulated checkout).</p>
            <p className="flex items-center gap-2"><ShieldCheck className="w-4 h-4 text-[#D90429]" /> Unified stock shared live with SKRIVOO Tirupati Flagship POS.</p>
          </div>
        </div>
      </div>

      {related.length > 0 && (
        <section className="border-t border-[#E5E7EB] pt-10 space-y-5">
          <h2 className="font-anton uppercase text-2xl">More From {product.department}</h2>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {related.map((p) => <ProductCard key={p.id} product={p} />)}
          </div>
        </section>
      )}
    </div>
  );
}

export default function ProductPage() {
  return (
    <Suspense fallback={<div className="py-20 text-center text-sm text-[#525866]">Loading product…</div>}>
      <ProductDetailInner />
    </Suspense>
  );
}
