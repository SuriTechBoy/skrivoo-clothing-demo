"use client";

import React, { useState } from "react";
import Link from "next/link";
import { ArrowRight, BarChart3, MessageCircle, RefreshCw, RotateCcw, ShoppingBag, ShieldCheck, Store } from "lucide-react";
import { useDemo } from "@/components/DemoProvider";

const PORTALS = [
  { href: "/admin/ceo/", title: "CEO Dashboard", desc: "17 executive modules, Dark & Light themes, Profit Waterfall, Demo Business Data & Current Store Data.", icon: BarChart3, accent: "bg-[#09090B] text-white" },
  { href: "/admin/", title: "Admin Dashboard", desc: "All products, 5-step product wizard, inventory, receiving, orders, expenses, loyalty & campaigns.", icon: ShieldCheck, accent: "bg-[#D90429] text-white" },
  { href: "/pos/", title: "Employee POS", desc: "Counter billing terminal, barcode lookup, split payments (Cash/UPI/Card) & printable PDF invoices.", icon: Store, accent: "bg-[#111827] text-white" },
  { href: "/whatsapp-sim/", title: "WhatsApp Simulator", desc: "3-pane WhatsApp Studio, EN/TE/Tenglish/HI AI, STOP/START consent, human takeover & demo clock.", icon: MessageCircle, accent: "bg-[#16803C] text-white" },
  { href: "/live-sync/", title: "Live Stock Sync Demo", desc: "Interactive 3 → POS 2 → Online 1 → 0 Sold Out cross-tab sync demonstration.", icon: RefreshCw, accent: "bg-[#92400E] text-white" },
  { href: "/", title: "Customer Storefront", desc: "2-second continuous-video dynamic hero runway, Founder's Edit, verified catalog & checkout.", icon: ShoppingBag, accent: "bg-[#F3F4F6] text-[#09090B]" },
];

export default function DemoAccessPage() {
  const { resetAllDemoData } = useDemo();
  const [confirming, setConfirming] = useState(false);

  return (
    <div className="mx-auto max-w-[1200px] px-4 md:px-8 py-12 space-y-8">
      <div className="text-center space-y-3 max-w-2xl mx-auto">
        <img src="/media/brand/skrivoo-logo-black.webp" alt="SKRIVOO" className="h-12 w-auto mx-auto object-contain" />
        <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-[#D90429]">Client Demonstration — Sample Data</p>
        <h1 className="font-anton uppercase text-4xl sm:text-5xl">SKRIVOO Business Portal</h1>
        <p className="text-sm text-[#525866]">
          Instant passwordless access for client walkthroughs. Zero usernames, zero OTPs, zero backend connections — every action persists safely inside your browser&apos;s IndexedDB.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {PORTALS.map((p) => (
          <Link key={p.href} href={p.href} className="group rounded-2xl border border-[#E5E7EB] bg-white p-5 hover:border-[#09090B] hover:shadow-lg transition-all flex flex-col justify-between gap-4">
            <div className="space-y-3">
              <div className={`w-11 h-11 rounded-xl inline-flex items-center justify-center ${p.accent}`}>
                <p.icon className="w-5 h-5" />
              </div>
              <h2 className="font-outfit font-bold text-lg">{p.title}</h2>
              <p className="text-xs text-[#525866] leading-relaxed">{p.desc}</p>
            </div>
            <span className="text-xs font-bold uppercase tracking-wider inline-flex items-center gap-1 group-hover:text-[#D90429]">
              Launch <ArrowRight className="w-3.5 h-3.5" />
            </span>
          </Link>
        ))}
      </div>

      <div className="rounded-2xl border border-[#E5E7EB] bg-[#F6F7F9] p-6 flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1 max-w-xl">
          <h3 className="font-outfit font-bold text-base">Reset This Browser&apos;s Demonstration Data</h3>
          <p className="text-xs text-[#525866]">
            Clears your browser&apos;s IndexedDB orders, POS bills, custom products, and WhatsApp chats and reloads the original synthetic SKRIVOO baseline. Does not affect other visitors.
          </p>
        </div>
        {!confirming ? (
          <button type="button" data-testid="reset-demo-trigger" onClick={() => setConfirming(true)} className="h-10 px-4 rounded-md border border-[#B91C1C] text-[#B91C1C] text-xs font-bold uppercase inline-flex items-center gap-1.5 hover:bg-[#FEE2E2]">
            <RotateCcw className="w-3.5 h-3.5" /> Reset Demo Data
          </button>
        ) : (
          <div className="flex gap-2">
            <button type="button" onClick={() => setConfirming(false)} className="h-10 px-4 rounded-md border border-[#D1D5DB] bg-white text-xs font-bold">Cancel</button>
            <button
              type="button" data-testid="reset-demo-confirm"
              onClick={async () => { await resetAllDemoData(); setConfirming(false); }}
              className="h-10 px-4 rounded-md bg-[#B91C1C] text-white text-xs font-bold uppercase"
            >
              Confirm Reset
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
