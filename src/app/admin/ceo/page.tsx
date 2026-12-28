"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid,
  AreaChart, Area, PieChart, Pie, Cell,
} from "recharts";
import {
  AlertTriangle, ArrowUpRight, BarChart3, Boxes, CreditCard, Factory,
  FileBarChart, LayoutDashboard, Moon, Package, Receipt, RotateCcw,
  ShoppingCart, Sparkles, Store, Sun, TrendingUp, Users, Wallet,
} from "lucide-react";
import { useDemo } from "@/components/DemoProvider";
import { computeCeoMetrics } from "@/lib/demo-db/analytics";
import { runBrowserBusinessAi } from "@/lib/demo-db/ai";
import type { DatasetMode } from "@/lib/demo-db/schema";

type CeoModule =
  | "executive" | "revenue" | "profit" | "waterfall" | "channels" | "departments"
  | "payments" | "top_products" | "sourcing" | "inventory" | "customers" | "orders"
  | "returns" | "expenses" | "alerts" | "ai" | "snapshots";

const CEO_MODULES: { id: CeoModule; num: string; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: "executive", num: "01", label: "Executive Pulse", icon: LayoutDashboard },
  { id: "revenue", num: "02", label: "Revenue Trends", icon: TrendingUp },
  { id: "profit", num: "03", label: "Profitability", icon: Wallet },
  { id: "waterfall", num: "04", label: "Profit Waterfall", icon: BarChart3 },
  { id: "channels", num: "05", label: "Online vs POS", icon: Store },
  { id: "departments", num: "06", label: "Department Mix", icon: Package },
  { id: "payments", num: "07", label: "Payment Mix", icon: CreditCard },
  { id: "top_products", num: "08", label: "Top Products", icon: ArrowUpRight },
  { id: "sourcing", num: "09", label: "Mfg vs Wholesale", icon: Factory },
  { id: "inventory", num: "10", label: "Inventory Health", icon: Boxes },
  { id: "customers", num: "11", label: "Retention", icon: Users },
  { id: "orders", num: "12", label: "Recent Orders", icon: ShoppingCart },
  { id: "returns", num: "13", label: "Returns & Refunds", icon: RotateCcw },
  { id: "expenses", num: "14", label: "Expenses Ledger", icon: Receipt },
  { id: "alerts", num: "15", label: "Alerts Hub", icon: AlertTriangle },
  { id: "ai", num: "16", label: "Business AI", icon: Sparkles },
  { id: "snapshots", num: "17", label: "IST Snapshot", icon: FileBarChart },
];

const PIE_COLORS = ["#D90429", "#09090B", "#D4B483", "#16803C", "#2563EB"];
const fmtInr = (paise: number) => `₹${Math.round(paise / 100).toLocaleString("en-IN")}`;
const fmtCompact = (inr: number) => (Math.abs(inr) >= 100000 ? `₹${(inr / 100000).toFixed(1)}L` : `₹${Math.round(inr).toLocaleString("en-IN")}`);

export default function CeoDashboardPage() {
  const { state, ready } = useDemo();
  const [dark, setDark] = useState<boolean>(() => {
    if (typeof window === "undefined") return true;
    try {
      return localStorage.getItem("skrivoo_ceo_theme") !== "light";
    } catch {
      return true;
    }
  });
  const [mode, setMode] = useState<DatasetMode>("SAMPLE_12M");
  const [windowPreset, setWindowPreset] = useState<"all" | "last_month" | "this_month">("all");
  const [activeMod, setActiveMod] = useState<CeoModule>("executive");
  const [aiQuery, setAiQuery] = useState("");
  const [aiOut, setAiOut] = useState<ReturnType<typeof runBrowserBusinessAi> | null>(null);

  const toggleTheme = () => {
    setDark((d) => {
      const next = !d;
      try { localStorage.setItem("skrivoo_ceo_theme", next ? "dark" : "light"); } catch {}
      return next;
    });
  };

  const metrics = useMemo(() => (state ? computeCeoMetrics(state, mode, windowPreset) : null), [state, mode, windowPreset]);

  const cardCls = dark ? "bg-[#12151C] border border-white/10" : "bg-white border border-[#E5E7EB]";
  const subTxt = dark ? "text-[#94A3B8]" : "text-[#525866]";

  if (!ready || !state || !metrics) {
    return <div className="py-24 text-center text-sm text-[#525866]">Loading SKRIVOO CEO Intelligence…</div>;
  }

  const askQuickAi = (q: string) => {
    setAiQuery(q);
    setAiOut(runBrowserBusinessAi(state, q, mode));
  };

  return (
    <div suppressHydrationWarning className={`min-h-screen transition-colors ${dark ? "bg-[#090B10] text-white" : "bg-[#F6F7F9] text-[#111318]"}`}>
      <div className="flex">
        {/* 17-Module Sidebar */}
        <aside className={`hidden lg:flex flex-col sticky top-0 h-screen w-[256px] shrink-0 border-r ${dark ? "bg-[#0E1118] border-white/10" : "bg-white border-[#E5E7EB]"}`}>
          <div className={`h-[66px] px-4 border-b flex items-center justify-between ${dark ? "border-white/10" : "border-[#E5E7EB]"}`}>
            <Link href="/" className="flex items-center gap-2">
              <img src={dark ? "/media/brand/skrivoo-logo-white.webp" : "/media/brand/skrivoo-logo-black.webp"} alt="SKRIVOO" className="h-7 w-auto object-contain" />
              <span className="text-[10px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded bg-[#D90429] text-white">CEO</span>
            </Link>
          </div>
          <nav className="flex-1 overflow-y-auto p-3 space-y-1">
            {CEO_MODULES.map((m) => (
              <button
                key={m.id} type="button" onClick={() => setActiveMod(m.id)}
                className={`w-full h-9 px-3 rounded-lg text-[13px] font-semibold flex items-center gap-2.5 transition-colors ${
                  activeMod === m.id ? "bg-[#D90429] text-white" : dark ? "text-[#CBD5E1] hover:bg-white/5" : "text-[#374151] hover:bg-[#F3F4F6]"
                }`}
              >
                <m.icon className="w-4 h-4 shrink-0" />
                <span className="truncate">{m.label}</span>
                <span className="ml-auto text-[10px] opacity-55 font-mono">{m.num}</span>
              </button>
            ))}
          </nav>
          <div className={`p-3 border-t text-[11px] space-y-2 ${dark ? "border-white/10" : "border-[#E5E7EB]"}`}>
            <div className="flex gap-1.5">
              <Link href="/admin/" className={`flex-1 h-8 rounded-md border flex items-center justify-center font-bold ${dark ? "border-white/15 hover:bg-white/5" : "border-[#D1D5DB] hover:bg-[#F3F4F6]"}`}>Admin</Link>
              <Link href="/pos/" className={`flex-1 h-8 rounded-md border flex items-center justify-center font-bold ${dark ? "border-white/15 hover:bg-white/5" : "border-[#D1D5DB] hover:bg-[#F3F4F6]"}`}>POS</Link>
            </div>
            <p className={`text-center ${subTxt}`}>Tirupati Flagship · IST</p>
          </div>
        </aside>

        {/* Main Workspace */}
        <main className="flex-1 min-w-0 p-4 md:p-6 lg:p-8 space-y-6">
          {/* Header */}
          <header className="flex flex-wrap items-end justify-between gap-4 border-b pb-5" style={{ borderColor: dark ? "rgba(255,255,255,0.1)" : "#E5E7EB" }}>
            <div>
              <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#D90429]">Executive Intelligence · Client Demonstration</p>
              <h1 className="font-outfit font-extrabold text-2xl sm:text-3xl mt-1">{metrics.datasetLabel}</h1>
              <p className={`text-xs mt-0.5 ${subTxt}`}>{metrics.windowLabel} · Single Tirupati Flagship + Pan-India Online · Asia/Kolkata (IST)</p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <div className={`inline-flex rounded-lg border overflow-hidden ${dark ? "border-white/15 bg-[#12151C]" : "border-[#D1D5DB] bg-white"}`}>
                <button type="button" data-testid="ceo-mode-demo" onClick={() => setMode("SAMPLE_12M")} className={`px-3 py-2 text-xs font-bold ${mode === "SAMPLE_12M" ? "bg-[#D90429] text-white" : ""}`}>Demo Business Data</button>
                <button type="button" data-testid="ceo-mode-live" onClick={() => setMode("LIVE_LOCAL")} className={`px-3 py-2 text-xs font-bold ${mode === "LIVE_LOCAL" ? "bg-[#16803C] text-white" : ""}`}>Current Store Data</button>
              </div>
              {mode === "SAMPLE_12M" && (
                <select value={windowPreset} onChange={(e) => setWindowPreset(e.target.value as typeof windowPreset)} className={`h-9 rounded-lg border px-2.5 text-xs font-semibold ${dark ? "bg-[#12151C] border-white/15 text-white" : "bg-white border-[#D1D5DB]"}`}>
                  <option value="all">Full 12 Months</option>
                  <option value="last_month">Last Full Month</option>
                  <option value="this_month">Month to Date</option>
                </select>
              )}
              <button type="button" data-testid="ceo-theme-toggle" onClick={toggleTheme} aria-label="Toggle CEO theme" className={`h-9 w-9 rounded-lg border inline-flex items-center justify-center ${dark ? "border-white/15 bg-[#12151C]" : "border-[#D1D5DB] bg-white"}`}>
                {dark ? <Sun className="w-4 h-4 text-[#D4B483]" /> : <Moon className="w-4 h-4" />}
              </button>
            </div>
          </header>

          {/* Mobile module pills */}
          <div className="flex lg:hidden gap-1.5 overflow-x-auto pb-1">
            {CEO_MODULES.slice(0, 8).map((m) => (
              <button key={m.id} type="button" onClick={() => setActiveMod(m.id)} className={`shrink-0 px-3 py-1.5 rounded-full text-[11px] font-bold ${activeMod === m.id ? "bg-[#D90429] text-white" : cardCls}`}>{m.label}</button>
            ))}
          </div>

          {/* 4 Dominant Hero KPIs (Phase 8.1 Hierarchy) */}
          <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
            {[
              { label: "Net Revenue", val: fmtInr(metrics.netRevenuePaise), meta: `${metrics.activePaidOrders} paid orders (${metrics.totalOrders} total incl. cancelled)`, accent: "#D90429" },
              { label: "Gross Profit", val: fmtInr(metrics.grossProfitPaise), meta: `${metrics.grossMarginPct}% gross margin`, accent: "#16803C" },
              { label: "Est. Net Profit", val: fmtInr(metrics.estimatedNetProfitPaise), meta: `${metrics.netMarginPct}% net margin after OpEx`, accent: "#D4B483" },
              { label: "Average Order Value", val: fmtInr(metrics.aovPaise), meta: `Online ${fmtInr(metrics.onlineRevenuePaise)} · POS ${fmtInr(metrics.offlineRevenuePaise)}`, accent: "#2563EB" },
            ].map((k) => (
              <div key={k.label} className={`rounded-2xl p-5 space-y-2 ${cardCls}`}>
                <div className="flex items-center justify-between">
                  <p className={`text-xs font-bold uppercase tracking-wider ${subTxt}`}>{k.label}</p>
                  <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: k.accent }} />
                </div>
                <p className="font-outfit font-extrabold text-3xl sm:text-4xl tabular-nums tracking-tight">{k.val}</p>
                <p className={`text-xs ${subTxt}`}>{k.meta}</p>
              </div>
            ))}
          </section>

          {/* Business AI Quick Bar */}
          <section className={`rounded-2xl p-4 space-y-3 ${cardCls}`}>
            <form onSubmit={(e) => { e.preventDefault(); if (aiQuery.trim()) askQuickAi(aiQuery); }} className="flex flex-wrap gap-2">
              <div className="flex-1 min-w-[220px] relative">
                <Sparkles className="w-4 h-4 text-[#D90429] absolute left-3 top-1/2 -translate-y-1/2" />
                <input value={aiQuery} onChange={(e) => setAiQuery(e.target.value)} placeholder={`Ask SKRIVOO Business AI about ${metrics.datasetLabel}…`} className={`w-full h-10 rounded-lg border pl-9 pr-3 text-xs ${dark ? "bg-[#090B10] border-white/15 text-white" : "bg-[#F6F7F9] border-[#D1D5DB]"}`} />
              </div>
              <button type="submit" className="h-10 px-4 rounded-lg bg-[#D90429] text-white text-xs font-bold">Ask AI</button>
              <button type="button" onClick={() => askQuickAi("What is our net profit?")} className={`h-10 px-3 rounded-lg border text-xs font-semibold ${dark ? "border-white/15" : "border-[#D1D5DB]"}`}>Profit?</button>
              <button type="button" onClick={() => askQuickAi("Inventory health?")} className={`h-10 px-3 rounded-lg border text-xs font-semibold ${dark ? "border-white/15" : "border-[#D1D5DB]"}`}>Stock?</button>
            </form>
            {aiOut && (
              <div className={`rounded-xl p-3.5 text-xs space-y-2 ${dark ? "bg-white/5" : "bg-[#F6F7F9]"}`}>
                <p className="font-bold text-sm">{aiOut.headline}</p>
                <p className={subTxt}>{aiOut.summary}</p>
              </div>
            )}
          </section>

          {/* Charts Row: Revenue Trend + Profit Waterfall */}
          <section className="grid grid-cols-1 xl:grid-cols-12 gap-5">
            <div className={`xl:col-span-7 rounded-2xl p-5 ${cardCls}`}>
              <div className="mb-4">
                <h2 className="font-outfit font-bold text-lg">Revenue &amp; Profit Trend</h2>
                <p className={`text-xs ${subTxt}`}>Monthly net sales vs estimated profit ({metrics.datasetLabel})</p>
              </div>
              <div className="h-[290px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={metrics.monthlySeries}>
                    <CartesianGrid strokeDasharray="3 3" stroke={dark ? "rgba(255,255,255,0.08)" : "#E5E7EB"} />
                    <XAxis dataKey="month" tick={{ fill: dark ? "#94A3B8" : "#525866", fontSize: 11 }} />
                    <YAxis tickFormatter={fmtCompact} tick={{ fill: dark ? "#94A3B8" : "#525866", fontSize: 11 }} />
                    <Tooltip formatter={(v) => `₹${Number(v).toLocaleString("en-IN")}`} />
                    <Area type="monotone" dataKey="netSalesInr" name="Net Sales" stroke="#D90429" fill="#D90429" fillOpacity={0.18} strokeWidth={2.5} />
                    <Area type="monotone" dataKey="netProfitInr" name="Est. Net Profit" stroke="#16803C" fill="#16803C" fillOpacity={0.16} strokeWidth={2} />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className={`xl:col-span-5 rounded-2xl p-5 ${cardCls}`}>
              <div className="mb-4">
                <h2 className="font-outfit font-bold text-lg">Profit Waterfall</h2>
                <p className={`text-xs ${subTxt}`}>From Gross Sales to Estimated Net Profit</p>
              </div>
              <div className="h-[290px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={metrics.waterfall} layout="vertical" margin={{ left: 10, right: 16 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke={dark ? "rgba(255,255,255,0.08)" : "#E5E7EB"} />
                    <XAxis type="number" tickFormatter={fmtCompact} tick={{ fill: dark ? "#94A3B8" : "#525866", fontSize: 10 }} />
                    <YAxis type="category" dataKey="step" width={115} tick={{ fill: dark ? "#CBD5E1" : "#374151", fontSize: 11 }} />
                    <Tooltip formatter={(v) => `₹${Number(v).toLocaleString("en-IN")}`} />
                    <Bar dataKey="amountInr" radius={[0, 6, 6, 0]}>
                      {metrics.waterfall.map((w, i) => (
                        <Cell key={i} fill={w.type === "negative" ? "#B91C1C" : w.type === "final" ? "#16803C" : w.type === "total" ? "#D4B483" : "#2563EB"} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </section>

          {/* Dept & Payment Mix + Sourcing Split */}
          <section className="grid grid-cols-1 lg:grid-cols-3 gap-5">
            <div className={`rounded-2xl p-5 ${cardCls}`}>
              <h2 className="font-outfit font-bold text-base mb-3">Department Sales Mix</h2>
              <div className="h-[220px]">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={metrics.departmentSales} dataKey="revenueInr" nameKey="department" innerRadius={48} outerRadius={80} paddingAngle={2}>
                      {metrics.departmentSales.map((_, idx) => <Cell key={idx} fill={PIE_COLORS[idx % PIE_COLORS.length]} />)}
                    </Pie>
                    <Tooltip formatter={(v) => `₹${Number(v).toLocaleString("en-IN")}`} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="grid grid-cols-2 gap-1.5 text-xs mt-2">
                {metrics.departmentSales.map((d, idx) => (
                  <div key={d.department} className="flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: PIE_COLORS[idx % PIE_COLORS.length] }} />
                    <span className="truncate">{d.department}: {fmtCompact(d.revenueInr)}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className={`rounded-2xl p-5 space-y-3 ${cardCls}`}>
              <h2 className="font-outfit font-bold text-base">Payment Methods</h2>
              <div className="space-y-2.5 text-xs">
                {metrics.paymentMethods.length === 0 ? <p className={subTxt}>No paid orders in this window yet.</p> : metrics.paymentMethods.map((pm) => (
                  <div key={pm.method} className="flex items-center justify-between border-b pb-2" style={{ borderColor: dark ? "rgba(255,255,255,0.08)" : "#F3F4F6" }}>
                    <span className="font-semibold">{pm.method} <span className={subTxt}>({pm.orders} orders)</span></span>
                    <span className="font-extrabold tabular-nums">{fmtCompact(pm.revenueInr)}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className={`rounded-2xl p-5 space-y-3 ${cardCls}`}>
              <h2 className="font-outfit font-bold text-base">Manufacturing vs Wholesale</h2>
              <div className="space-y-3 text-xs">
                <div className={`rounded-xl p-3 ${dark ? "bg-white/5" : "bg-[#F6F7F9]"}`}>
                  <p className="font-bold text-[#16803C]">Own Manufacturing</p>
                  <p className="text-lg font-extrabold tabular-nums mt-0.5">{fmtInr(metrics.sourcing.ownRevenuePaise)}</p>
                  <p className={subTxt}>{metrics.sourcing.ownUnits} units · {metrics.sourcing.ownMarginPct}% gross margin</p>
                </div>
                <div className={`rounded-xl p-3 ${dark ? "bg-white/5" : "bg-[#F6F7F9]"}`}>
                  <p className="font-bold text-[#D4B483]">External Wholesale</p>
                  <p className="text-lg font-extrabold tabular-nums mt-0.5">{fmtInr(metrics.sourcing.extRevenuePaise)}</p>
                  <p className={subTxt}>{metrics.sourcing.extUnits} units · {metrics.sourcing.extMarginPct}% gross margin</p>
                </div>
              </div>
            </div>
          </section>

          {/* Top Products with Photos & Alerts */}
          <section className="grid grid-cols-1 xl:grid-cols-12 gap-5">
            <div className={`xl:col-span-8 rounded-2xl p-5 ${cardCls}`}>
              <h2 className="font-outfit font-bold text-base mb-3">Top Performing Products</h2>
              <div className="space-y-2.5">
                {metrics.topProducts.length === 0 ? <p className={`text-xs ${subTxt}`}>Complete a simulated online or POS sale to populate top sellers for Current Store Data.</p> : metrics.topProducts.slice(0, 6).map((p) => (
                  <div key={p.styleCode} className="flex items-center gap-3 border-b pb-2.5 text-xs" style={{ borderColor: dark ? "rgba(255,255,255,0.08)" : "#F3F4F6" }}>
                    <img src={p.imageUrl} alt={p.title} className="w-10 h-12 rounded object-cover bg-[#F3F4F6] shrink-0" />
                    <div className="flex-1 min-w-0">
                      <p className="font-bold truncate">{p.title}</p>
                      <p className={subTxt}>{p.department} · {p.units} units sold · {p.marginPct}% margin</p>
                    </div>
                    <span className="font-extrabold tabular-nums">{fmtInr(p.revenuePaise)}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className={`xl:col-span-4 rounded-2xl p-5 space-y-3 ${cardCls}`}>
              <h2 className="font-outfit font-bold text-base">Executive Alerts &amp; Inventory</h2>
              <div className="space-y-2 text-xs">
                <div className="rounded-lg bg-[#FEE2E2]/15 border border-[#EF4444]/30 p-3">
                  <p className="font-bold text-[#EF4444]">{metrics.outOfStockSkus} Out-of-Stock SKUs</p>
                  <p className={subTxt}>Review in Admin → Smart Inventory.</p>
                </div>
                <div className="rounded-lg bg-[#FEF3C7]/15 border border-[#F59E0B]/30 p-3">
                  <p className="font-bold text-[#F59E0B]">{metrics.lowStockSkus} Low-Stock SKUs</p>
                  <p className={subTxt}>{metrics.inventoryUnits} total units available in Tirupati.</p>
                </div>
                <div className={`rounded-lg p-3 ${dark ? "bg-white/5" : "bg-[#F6F7F9]"}`}>
                  <p className="font-bold">Inventory Valuation</p>
                  <p className={subTxt}>Cost: {fmtInr(metrics.inventoryCostValuePaise)} · Retail: {fmtInr(metrics.inventoryRetailValuePaise)}</p>
                </div>
                <div className={`rounded-lg p-3 ${dark ? "bg-white/5" : "bg-[#F6F7F9]"}`}>
                  <p className="font-bold">Customer Retention</p>
                  <p className={subTxt}>New: {metrics.newCustomers} · Returning: {metrics.returningCustomers}</p>
                </div>
              </div>
            </div>
          </section>

          {/* Recent Transactions */}
          <section className={`rounded-2xl p-5 overflow-x-auto ${cardCls}`}>
            <h2 className="font-outfit font-bold text-base mb-3">Recent Transactions ({metrics.datasetLabel})</h2>
            <table className="w-full text-xs text-left">
              <thead className={subTxt}>
                <tr className="border-b" style={{ borderColor: dark ? "rgba(255,255,255,0.1)" : "#E5E7EB" }}>
                  <th className="py-2 pr-3">Order</th><th className="py-2 pr-3">Channel</th><th className="py-2 pr-3">City</th><th className="py-2 pr-3">Status</th><th className="py-2 text-right">Amount</th>
                </tr>
              </thead>
              <tbody>
                {metrics.recentOrders.length === 0 ? (
                  <tr><td colSpan={5} className={`py-6 text-center ${subTxt}`}>No orders yet in Current Store Data.</td></tr>
                ) : metrics.recentOrders.map((o) => (
                  <tr key={o.orderNumber} className="border-b" style={{ borderColor: dark ? "rgba(255,255,255,0.06)" : "#F3F4F6" }}>
                    <td className="py-2 pr-3 font-mono font-bold">{o.orderNumber}</td>
                    <td className="py-2 pr-3">{o.channel}</td>
                    <td className="py-2 pr-3">{o.city}</td>
                    <td className="py-2 pr-3">{o.status}</td>
                    <td className="py-2 text-right font-bold tabular-nums">{fmtInr(o.netSalesPaise)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>
        </main>
      </div>
    </div>
  );
}
