"use client";

import React from "react";
import Link from "next/link";
import { RefreshCw, ShoppingBag, Store } from "lucide-react";
import { useDemo } from "@/components/DemoProvider";

export default function LiveSyncPage() {
  const { state, adjustStock, posSale, quickOnlineBuy } = useDemo();

  const target = (() => {
    if (!state) return null;
    for (const p of state.products) {
      const v = p.variants.find((x) => x.id === state.syncDemoVariantId);
      if (v) return { product: p, variant: v };
    }
    const p = state.products.find((x) => x.photoVerified) || state.products[0];
    return p && p.variants[0] ? { product: p, variant: p.variants[0] } : null;
  })();

  if (!target) {
    return <div className="py-20 text-center text-sm text-[#525866]">Loading Live Sync Demo…</div>;
  }

  const { product, variant } = target;
  const img = product.media[0]?.url || "/media/brand/skrivoo-logo-black.webp";
  const qty = variant.qtyAvailable;

  return (
    <div className="mx-auto max-w-[1150px] px-4 md:px-8 py-12 space-y-8">
      <div className="border-b border-[#E5E7EB] pb-4 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#D90429]">BroadcastChannel + IndexedDB Unified Inventory</p>
          <h1 className="font-anton uppercase text-3xl sm:text-4xl mt-1">Live Stock Sync Demo</h1>
          <p className="text-xs text-[#525866] mt-1">Open this page in two browser tabs side by side: watch stock drop <strong>3 → 2 → 1 → 0 Sold Out</strong> instantaneously in both tabs.</p>
        </div>
        <div className="flex gap-2">
          <Link href="/pos/" className="h-9 px-4 rounded-md border border-[#D1D5DB] text-xs font-bold uppercase inline-flex items-center">Open POS Tab</Link>
          <Link href={`/product/?slug=${encodeURIComponent(product.slug)}`} className="h-9 px-4 rounded-md border border-[#D1D5DB] text-xs font-bold uppercase inline-flex items-center">Open Product Page</Link>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-center rounded-2xl border border-[#E5E7EB] bg-white p-6">
        <div className="md:col-span-4 aspect-[4/5] rounded-xl overflow-hidden bg-[#F5F5F5]">
          <img src={img} alt={product.title} className="w-full h-full object-cover object-top" />
        </div>
        <div className="md:col-span-8 space-y-5">
          <div>
            <p className="text-xs font-mono text-[#525866]">{variant.sku} · Barcode {variant.barcode}</p>
            <h2 className="font-outfit font-extrabold text-2xl mt-1">{product.title}</h2>
            <p className="text-sm text-[#525866]">{variant.colour} · Size {variant.size} · ₹{Math.round(product.pricePaise / 100).toLocaleString("en-IN")}</p>
          </div>

          <div className="rounded-xl bg-[#09090B] text-white p-5 flex items-center justify-between">
            <div>
              <p className="text-[11px] uppercase tracking-wider text-white/70">Shared Tirupati Available Stock</p>
              <p data-testid="sync-stock-value" className={`font-anton text-5xl mt-1 tabular-nums ${qty === 0 ? "text-[#EF4444]" : qty === 1 ? "text-[#F59E0B]" : "text-[#22C55E]"}`}>
                {qty} {qty === 0 ? "· SOLD OUT" : "LEFT"}
              </p>
            </div>
            <RefreshCw className="w-8 h-8 text-[#D4B483]" />
          </div>

          <div className="flex flex-wrap gap-2.5">
            <button
              type="button" data-testid="sync-set-3"
              onClick={() => adjustStock({ variantId: variant.id, delta: 3 - qty, type: "SYNC_DEMO", reason: "Reset Live Sync demo variant to 3 units" })}
              className="h-10 px-4 rounded-md border border-[#111318] text-xs font-bold uppercase hover:bg-[#F3F4F6]"
            >
              Set Stock = 3
            </button>
            <button
              type="button" data-testid="sync-pos-sell" disabled={qty <= 0}
              onClick={() => posSale({ lines: [{ variantId: variant.id, qty: 1 }], discountPaise: 0, paymentSplits: [{ method: "UPI", amountPaise: product.pricePaise }], idempotencyKey: `sync_pos_${Date.now()}` })}
              className="h-10 px-4 rounded-md bg-[#111827] text-white text-xs font-bold uppercase inline-flex items-center gap-1.5 disabled:opacity-40"
            >
              <Store className="w-3.5 h-3.5" /> Sell 1 via POS
            </button>
            <button
              type="button" data-testid="sync-online-buy" disabled={qty <= 0}
              onClick={() => quickOnlineBuy({ variantId: variant.id, qty: 1 })}
              className="h-10 px-4 rounded-md bg-[#D90429] text-white text-xs font-bold uppercase inline-flex items-center gap-1.5 disabled:opacity-40"
            >
              <ShoppingBag className="w-3.5 h-3.5" /> Buy 1 Online
            </button>
          </div>
        </div>
      </div>

      <section className="rounded-xl border border-[#E5E7EB] p-5 space-y-2">
        <h3 className="font-outfit font-bold text-sm">Recent Sync Movements</h3>
        <div className="space-y-1.5 max-h-56 overflow-y-auto text-xs">
          {state?.stockMovements.slice(0, 10).map((m) => (
            <div key={m.id} className="flex items-center justify-between border-b border-[#F3F4F6] pb-1.5">
              <span><strong>{m.type}</strong> · {m.sku} — {m.reason}</span>
              <span className={`font-mono font-bold ${m.delta >= 0 ? "text-[#16803C]" : "text-[#B91C1C]"}`}>
                {m.prevQty} → {m.newQty} ({m.delta >= 0 ? "+" : ""}{m.delta})
              </span>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
