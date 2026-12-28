"use client";

import React from "react";
import Link from "next/link";
import { ArrowRight, Minus, Plus, ShoppingBag, Trash2 } from "lucide-react";
import { useDemo } from "@/components/DemoProvider";
import { calculateCartPricing } from "@/lib/demo-db/pricing";

export default function BagPage() {
  const { state, updateBagQty, removeFromBag } = useDemo();
  const cart = state?.cart || [];
  const pricing = calculateCartPricing({
    lines: cart.map((c) => ({ pricePaise: c.pricePaise, qty: c.qty })),
    coupons: state?.coupons || [],
  });
  const subtotalPaise = pricing.subtotalPaise;
  const shippingPaise = pricing.shippingPaise;

  return (
    <div className="mx-auto max-w-[1200px] px-4 md:px-8 py-10 space-y-6">
      <div className="border-b border-[#E5E7EB] pb-4 flex items-end justify-between">
        <div>
          <h1 className="font-anton uppercase text-3xl flex items-center gap-2"><ShoppingBag className="w-6 h-6 text-[#D90429]" /> Shopping Bag</h1>
          <p className="text-xs text-[#525866] mt-1">{cart.reduce((a, b) => a + b.qty, 0)} item(s) · Tirupati unified stock</p>
        </div>
        <Link href="/men/" className="text-xs font-bold uppercase tracking-wider hover:text-[#D90429]">Continue Shopping</Link>
      </div>

      {cart.length === 0 ? (
        <div className="py-20 text-center space-y-3 rounded-2xl border border-dashed border-[#D1D5DB]">
          <p className="font-outfit font-bold text-lg">Your bag is empty</p>
          <p className="text-xs text-[#525866]">Add streetwear pieces or use the Founder&apos;s Edit to fill your bag.</p>
          <Link href="/men/" className="inline-flex h-10 px-5 items-center rounded-md bg-[#09090B] text-white text-xs font-bold uppercase">Shop Now</Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div className="lg:col-span-8 space-y-3">
            {cart.map((c) => (
              <div key={c.variantId} className="rounded-xl border border-[#E5E7EB] p-4 flex gap-4 bg-white">
                <Link href={`/product/?slug=${encodeURIComponent(c.slug)}&colour=${encodeURIComponent(c.colour)}`} className="w-20 aspect-[4/5] rounded-lg overflow-hidden bg-[#F5F5F5] shrink-0">
                  <img src={c.imageUrl} alt={c.title} className="w-full h-full object-cover object-top" />
                </Link>
                <div className="flex-1 min-w-0 flex flex-col justify-between">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <Link href={`/product/?slug=${encodeURIComponent(c.slug)}&colour=${encodeURIComponent(c.colour)}`} className="font-outfit font-bold text-sm hover:text-[#D90429]">{c.title}</Link>
                      <p className="text-xs text-[#525866] mt-0.5">{c.colour} · Size {c.size} · {c.styleCode}</p>
                    </div>
                    <p className="font-bold text-sm tabular-nums">₹{Math.round((c.pricePaise * c.qty) / 100).toLocaleString("en-IN")}</p>
                  </div>
                  <div className="flex items-center justify-between pt-2">
                    <div className="inline-flex items-center border border-[#D1D5DB] rounded-md">
                      <button type="button" onClick={() => updateBagQty(c.variantId, c.qty - 1)} className="w-8 h-8 inline-flex items-center justify-center"><Minus className="w-3.5 h-3.5" /></button>
                      <span className="w-8 text-center text-xs font-bold tabular-nums">{c.qty}</span>
                      <button type="button" onClick={() => updateBagQty(c.variantId, c.qty + 1)} className="w-8 h-8 inline-flex items-center justify-center"><Plus className="w-3.5 h-3.5" /></button>
                    </div>
                    <button type="button" onClick={() => removeFromBag(c.variantId)} className="text-xs text-[#B91C1C] inline-flex items-center gap-1 hover:underline">
                      <Trash2 className="w-3.5 h-3.5" /> Remove
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>

          <div className="lg:col-span-4">
            <div className="rounded-2xl border border-[#E5E7EB] bg-[#F6F7F9] p-5 space-y-4">
              <h2 className="font-outfit font-bold text-base">Order Summary</h2>
              <div className="space-y-2 text-xs">
                <div className="flex justify-between"><span>Subtotal</span><span className="font-semibold tabular-nums">₹{Math.round(subtotalPaise / 100).toLocaleString("en-IN")}</span></div>
                <div className="flex justify-between"><span>Shipping (Pan-India)</span><span className="font-semibold">{shippingPaise === 0 ? "FREE" : `₹${shippingPaise / 100}`}</span></div>
                <div className="border-t border-[#D1D5DB] pt-2 flex justify-between text-sm font-extrabold"><span>Estimated Total</span><span className="tabular-nums">₹{Math.round((subtotalPaise + shippingPaise) / 100).toLocaleString("en-IN")}</span></div>
              </div>
              <p className="text-[11px] text-[#525866]">Apply coupons <strong>AFTERDARK10</strong> or <strong>SHIVA200</strong> & redeem loyalty points at checkout.</p>
              <Link href="/checkout/" className="w-full h-11 rounded-md bg-[#09090B] text-white text-xs font-bold uppercase tracking-wider inline-flex items-center justify-center gap-2 hover:bg-[#D90429]">
                Proceed to Checkout <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
