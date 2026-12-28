"use client";

import React from "react";
import Link from "next/link";
import { ArrowLeft, BarChart3, Calculator, Compass, LayoutDashboard, MessageSquare, ShieldCheck, X } from "lucide-react";

const PORTAL_OPTIONS = [
  {
    href: "/admin/ceo/",
    title: "CEO Dashboard",
    desc: "Business intelligence, financial performance, profit insights and executive analytics.",
    icon: BarChart3,
    accent: "bg-[#D4B483] text-[#09090B]",
    badge: "17 Modules",
  },
  {
    href: "/admin/",
    title: "Admin Dashboard",
    desc: "Products, stock, customers, orders, campaigns and Tirupati operations.",
    icon: LayoutDashboard,
    accent: "bg-[#09090B] text-white",
    badge: "Operations",
  },
  {
    href: "/pos/",
    title: "Employee POS",
    desc: "Counter billing, barcode scanning, split payments and thermal/A4 invoices.",
    icon: Calculator,
    accent: "bg-[#D90429] text-white",
    badge: "Live Sync",
  },
  {
    href: "/whatsapp-sim/",
    title: "WhatsApp Simulator",
    desc: "Customer conversations, AI recommendations and automated order alerts.",
    icon: MessageSquare,
    accent: "bg-[#075E54] text-white",
    badge: "Simulated",
  },
  {
    href: "/demo-access/",
    title: "Demo Launcher",
    desc: "Explore all demonstration modules, Live Stock Sync and Reset Demo Data.",
    icon: Compass,
    accent: "bg-[#374151] text-white",
    badge: "All Tools",
  },
];

export function StaffPortalModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  if (!open) return null;
  return (
    <div role="dialog" aria-modal="true" aria-label="SKRIVOO Business Portal" className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="fixed inset-0 bg-black/75 backdrop-blur-sm" aria-hidden="true" onClick={onClose} />
      <div className="relative z-10 w-full max-w-xl bg-white text-[#111318] rounded-2xl shadow-2xl border border-[#E5E7EB] overflow-hidden font-inter">
        <div className="px-6 py-5 bg-[#09090B] text-white flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <img src="/media/brand/skrivoo-logo-white.webp" alt="SKRIVOO" className="h-9 w-auto object-contain" />
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-[#D4B483]">SKRIVOO</p>
              <h2 className="font-outfit text-lg font-bold leading-tight">Business Portal</h2>
            </div>
          </div>
          <button type="button" onClick={onClose} aria-label="Close portal modal" className="w-9 h-9 rounded-full flex items-center justify-center text-white/75 hover:bg-white/10 hover:text-white">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-1">
            <p className="text-[14px] font-semibold text-[#111318]">Choose your demonstration role.</p>
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#DCFCE7] text-[#166534] text-[10px] font-bold uppercase tracking-wider">
              <ShieldCheck className="w-3 h-3" /> Client demonstration — sample data
            </span>
          </div>

          <div className="space-y-2.5">
            {PORTAL_OPTIONS.map((opt) => {
              const Icon = opt.icon;
              return (
                <Link
                  key={opt.href}
                  href={opt.href}
                  onClick={onClose}
                  className="group flex items-center gap-4 p-3.5 rounded-xl border border-[#E5E7EB] hover:border-[#09090B] hover:bg-[#F9FAFB] transition-all"
                >
                  <span className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 ${opt.accent}`}>
                    <Icon className="w-5 h-5" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <p className="font-outfit text-[15px] font-bold text-[#111318] group-hover:text-[#D90429]">{opt.title}</p>
                      <span className="px-2 py-0.5 rounded bg-[#F3F4F6] text-[#525866] text-[10px] font-bold uppercase tracking-wider">
                        {opt.badge}
                      </span>
                    </div>
                    <p className="text-[12px] text-[#525866] mt-0.5">{opt.desc}</p>
                  </div>
                </Link>
              );
            })}
          </div>

          <div className="pt-2 border-t border-[#E5E7EB] flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#525866]">
            <span>No username, password, or OTP required. Browser-local sample data only.</span>
            <Link href="/" onClick={onClose} className="inline-flex items-center gap-1 font-bold text-[#111318] hover:text-[#D90429]">
              <ArrowLeft className="w-3.5 h-3.5" /> Back to Store
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
