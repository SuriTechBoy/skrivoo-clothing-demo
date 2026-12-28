"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";
import {
  ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid,
  AreaChart, Area, PieChart, Pie, Cell,
} from "recharts";
import {
  BarChart3, Boxes, CreditCard, Download, Factory, FileBarChart,
  LayoutDashboard, Lightbulb, Megaphone, MessageSquare, Moon, Package,
  RotateCcw, Settings, ShoppingCart, Sparkles, Sun, TrendingUp,
  Truck, UserCheck, Users, Wallet,
} from "lucide-react";
import { useDemo } from "@/components/DemoProvider";
import { computeCeoMetrics } from "@/lib/demo-db/analytics";
import { runBrowserBusinessAi } from "@/lib/demo-db/ai";
import type { DatasetMode } from "@/lib/demo-db/schema";

export type CeoModule =
  | "overview" | "sales" | "income_profit" | "expenses" | "products"
  | "inventory" | "manufacturing" | "wholesale" | "customers" | "orders_returns"
  | "payments" | "marketing" | "whatsapp" | "staff" | "insights"
  | "reports" | "settings";

const CEO_MODULES: { id: CeoModule; num: string; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: "overview", num: "01", label: "Business Overview", icon: LayoutDashboard },
  { id: "sales", num: "02", label: "Sales Analytics", icon: BarChart3 },
  { id: "income_profit", num: "03", label: "Income and Profit", icon: TrendingUp },
  { id: "expenses", num: "04", label: "Expenses", icon: Wallet },
  { id: "products", num: "05", label: "Product Performance", icon: Package },
  { id: "inventory", num: "06", label: "Inventory Intelligence", icon: Boxes },
  { id: "manufacturing", num: "07", label: "Manufacturing", icon: Factory },
  { id: "wholesale", num: "08", label: "Wholesale Procurement", icon: Truck },
  { id: "customers", num: "09", label: "Customer Analytics", icon: Users },
  { id: "orders_returns", num: "10", label: "Orders and Returns", icon: ShoppingCart },
  { id: "payments", num: "11", label: "Payment Analytics", icon: CreditCard },
  { id: "marketing", num: "12", label: "Marketing Performance", icon: Megaphone },
  { id: "whatsapp", num: "13", label: "WhatsApp Analytics", icon: MessageSquare },
  { id: "staff", num: "14", label: "Staff Performance", icon: UserCheck },
  { id: "insights", num: "15", label: "Business Insights", icon: Lightbulb },
  { id: "reports", num: "16", label: "Financial Reports", icon: FileBarChart },
  { id: "settings", num: "17", label: "Business Settings", icon: Settings },
];

const PIE_COLORS = ["#D90429", "#09090B", "#D4B483", "#16803C", "#2563EB"];
const fmtInr = (paise: number) => `₹${Math.round(paise / 100).toLocaleString("en-IN")}`;
const fmtCompact = (inr: number) => (Math.abs(inr) >= 100000 ? `₹${(inr / 100000).toFixed(1)}L` : `₹${Math.round(inr).toLocaleString("en-IN")}`);

export default function CeoDashboardPage() {
  const { state, ready, resetAllDemoData } = useDemo();
  const [dark, setDark] = useState<boolean>(() => {
    if (typeof window === "undefined") return true;
    try { return localStorage.getItem("skrivoo_ceo_theme") !== "light"; } catch { return true; }
  });
  const [mode, setMode] = useState<DatasetMode>("SAMPLE_12M");
  const [windowPreset, setWindowPreset] = useState<"all" | "last_month" | "this_month">("all");
  const [activeMod, setActiveMod] = useState<CeoModule>("overview");
  const [aiQuery, setAiQuery] = useState("");
  const [aiOut, setAiOut] = useState<ReturnType<typeof runBrowserBusinessAi> | null>(null);
  const [expFilter, setExpFilter] = useState("ALL");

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
  const rowBorder = dark ? "rgba(255,255,255,0.08)" : "#F3F4F6";

  if (!ready || !state || !metrics) {
    return <div className="py-24 text-center text-sm text-[#525866]">Loading SKRIVOO CEO Intelligence…</div>;
  }

  const activeMeta = CEO_MODULES.find((m) => m.id === activeMod) || CEO_MODULES[0]!;
  const allVars = state.products.flatMap((p) => p.variants.map((v) => ({ p, v })));
  const ownStyles = state.products.filter((p) => p.sourcing === "own");
  const extStyles = state.products.filter((p) => p.sourcing === "external");
  const totalWaMsgs = state.waThreads.reduce((a, b) => a + b.messages.length, 0);
  const optedIn = state.waThreads.filter((t) => t.optedIn).length;
  const optedOut = state.waThreads.length - optedIn;
  const expCategories = Array.from(new Set(metrics.expensesList.map((e) => e.category))).sort();
  const filteredExpenses = expFilter === "ALL" ? metrics.expensesList : metrics.expensesList.filter((e) => e.category === expFilter);

  const exportCsv = () => {
    const header = "Metric,Value\n";
    const rows = [
      ["Dataset", metrics.datasetLabel],
      ["Window", metrics.windowLabel],
      ["Paid Orders", metrics.activePaidOrders],
      ["Net Revenue (INR)", Math.round(metrics.netRevenuePaise / 100)],
      ["Gross Profit (INR)", Math.round(metrics.grossProfitPaise / 100)],
      ["Est Net Profit (INR)", Math.round(metrics.estimatedNetProfitPaise / 100)],
      ["Operating Expenses (INR)", Math.round(metrics.operatingExpensesPaise / 100)],
      ["Total Expenses (INR)", Math.round(metrics.totalExpensesPaise / 100)],
      ["AOV (INR)", Math.round(metrics.aovPaise / 100)],
    ];
    const blob = new Blob([header + rows.map((r) => `"${r[0]}","${r[1]}"`).join("\n")], { type: "text/csv;charset=utf-8;" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `skrivoo-ceo-${mode.toLowerCase()}.csv`;
    a.click();
  };

  const exportPdf = () => {
    const doc = new jsPDF();
    doc.setFontSize(14);
    doc.text(`SKRIVOO CEO Report — ${metrics.datasetLabel}`, 14, 16);
    doc.setFontSize(9);
    doc.text(`Window: ${metrics.windowLabel} | Single Store: Tirupati Flagship (IST)`, 14, 22);
    autoTable(doc, {
      startY: 28,
      head: [["KPI", "Value"]],
      body: [
        ["Active Paid Orders", String(metrics.activePaidOrders)],
        ["Net Revenue", fmtInr(metrics.netRevenuePaise)],
        ["Gross Profit", `${fmtInr(metrics.grossProfitPaise)} (${metrics.grossMarginPct}%)`],
        ["Est. Net Profit", `${fmtInr(metrics.estimatedNetProfitPaise)} (${metrics.netMarginPct}%)`],
        ["Operating Expenses", fmtInr(metrics.operatingExpensesPaise)],
        ["Online / POS Revenue", `${fmtInr(metrics.onlineRevenuePaise)} / ${fmtInr(metrics.offlineRevenuePaise)}`],
        ["Own Mfg / Wholesale Margin", `${metrics.sourcing.ownMarginPct}% / ${metrics.sourcing.extMarginPct}%`],
      ],
    });
    doc.save(`skrivoo-ceo-${mode.toLowerCase()}.pdf`);
  };

  const askQuickAi = (q: string) => {
    setAiQuery(q);
    setAiOut(runBrowserBusinessAi(state, q, mode));
  };

  return (
    <div suppressHydrationWarning className={`min-h-screen transition-colors overflow-x-clip ${dark ? "bg-[#090B10] text-white sk-dark-scroll" : "bg-[#F6F7F9] text-[#111318]"}`}>
      <div className="flex">
        {/* 17-Module Sidebar */}
        <aside className={`hidden lg:flex flex-col sticky top-0 h-screen w-[262px] shrink-0 border-r ${dark ? "bg-[#0E1118] border-white/10" : "bg-white border-[#E5E7EB]"}`}>
          <div className={`h-[66px] px-4 border-b flex items-center justify-between ${dark ? "border-white/10" : "border-[#E5E7EB]"}`}>
            <Link href="/" className="flex items-center gap-2">
              <img src={dark ? "/media/brand/skrivoo-logo-white.webp" : "/media/brand/skrivoo-logo-black.webp"} alt="SKRIVOO" className="h-7 w-auto object-contain" />
              <span className="text-[10px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded bg-[#D90429] text-white">CEO</span>
            </Link>
          </div>
          <nav aria-label="CEO Modules" className="flex-1 overflow-y-auto sk-no-scrollbar p-3 space-y-1">
            {CEO_MODULES.map((m) => (
              <button
                key={m.id}
                type="button"
                data-ceo-module={m.id}
                onClick={() => setActiveMod(m.id)}
                className={`w-full h-9 px-3 rounded-lg text-[12.5px] font-semibold flex items-center gap-2.5 transition-colors ${
                  activeMod === m.id ? "bg-[#D90429] text-white" : dark ? "text-[#CBD5E1] hover:bg-white/5" : "text-[#374151] hover:bg-[#F3F4F6]"
                }`}
              >
                <m.icon className="w-4 h-4 shrink-0" />
                <span className="truncate">{m.label}</span>
                <span className="ml-auto text-[10px] opacity-60 font-mono">{m.num}</span>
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

        {/* Main Workspace (div, NOT nested <main> — BUG-011 fixed!) */}
        <div className="flex-1 min-w-0 p-4 md:p-6 lg:p-8 space-y-6">
          <header className="flex flex-wrap items-end justify-between gap-4 border-b pb-5" style={{ borderColor: dark ? "rgba(255,255,255,0.1)" : "#E5E7EB" }}>
            <div>
              <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#D90429]">Module {activeMeta.num} / 17 · {metrics.datasetLabel}</p>
              <h1 data-testid="ceo-module-heading" className="font-outfit font-extrabold text-2xl sm:text-3xl mt-1">{activeMeta.label}</h1>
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

          {/* Mobile horizontal module pills (scrollbar hidden cleanly — BUG-012 fixed!) */}
          <div className="flex lg:hidden gap-1.5 overflow-x-auto sk-no-scrollbar pb-1 -mx-1 px-1">
            {CEO_MODULES.map((m) => (
              <button key={m.id} type="button" onClick={() => setActiveMod(m.id)} className={`shrink-0 px-3 py-1.5 rounded-full text-[11px] font-bold ${activeMod === m.id ? "bg-[#D90429] text-white" : cardCls}`}>{m.num} · {m.label}</button>
            ))}
          </div>

          {/* ================= 01. BUSINESS OVERVIEW ================= */}
          {activeMod === "overview" && (
            <div className="space-y-6">
              <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
                {[
                  { label: "Net Revenue", val: fmtInr(metrics.netRevenuePaise), meta: `${metrics.activePaidOrders} paid orders (${metrics.totalOrders} total)`, accent: "#D90429" },
                  { label: "Gross Profit", val: fmtInr(metrics.grossProfitPaise), meta: `${metrics.grossMarginPct}% gross margin`, accent: "#16803C" },
                  { label: "Est. Net Profit", val: fmtInr(metrics.estimatedNetProfitPaise), meta: `${metrics.netMarginPct}% net margin after OpEx`, accent: "#D4B483" },
                  { label: "Average Order Value", val: fmtInr(metrics.aovPaise), meta: `Online ${fmtInr(metrics.onlineRevenuePaise)} · POS ${fmtInr(metrics.offlineRevenuePaise)}`, accent: "#2563EB" },
                ].map((k) => (
                  <div key={k.label} className={`rounded-2xl p-5 space-y-2 ${cardCls}`}>
                    <div className="flex items-center justify-between"><p className={`text-xs font-bold uppercase tracking-wider ${subTxt}`}>{k.label}</p><span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: k.accent }} /></div>
                    <p className="font-outfit font-extrabold text-3xl sm:text-4xl tabular-nums">{k.val}</p>
                    <p className={`text-xs ${subTxt}`}>{k.meta}</p>
                  </div>
                ))}
              </section>

              <section className={`rounded-2xl p-4 space-y-3 ${cardCls}`}>
                <form onSubmit={(e) => { e.preventDefault(); if (aiQuery.trim()) askQuickAi(aiQuery); }} className="flex flex-wrap gap-2">
                  <div className="flex-1 min-w-[200px] relative">
                    <Sparkles className="w-4 h-4 text-[#D90429] absolute left-3 top-1/2 -translate-y-1/2" />
                    <input value={aiQuery} onChange={(e) => setAiQuery(e.target.value)} placeholder={`Ask SKRIVOO Business AI about ${metrics.datasetLabel}…`} className={`w-full h-10 rounded-lg border pl-9 pr-3 text-xs ${dark ? "bg-[#090B10] border-white/15 text-white" : "bg-[#F6F7F9] border-[#D1D5DB]"}`} />
                  </div>
                  <button type="submit" className="h-10 px-4 rounded-lg bg-[#D90429] text-white text-xs font-bold">Ask AI</button>
                  <button type="button" onClick={() => askQuickAi("Daily business briefing")} className={`h-10 px-3 rounded-lg border text-xs font-semibold ${dark ? "border-white/15" : "border-[#D1D5DB]"}`}>Briefing</button>
                  <button type="button" onClick={() => askQuickAi("What should I restock?")} className={`h-10 px-3 rounded-lg border text-xs font-semibold ${dark ? "border-white/15" : "border-[#D1D5DB]"}`}>Restock?</button>
                </form>
                {aiOut && <div className={`rounded-xl p-3.5 text-xs space-y-1 ${dark ? "bg-white/5" : "bg-[#F6F7F9]"}`}><p className="font-bold text-sm">{aiOut.headline}</p><p className={subTxt}>{aiOut.summary}</p></div>}
              </section>

              <section className="grid grid-cols-1 xl:grid-cols-12 gap-5">
                <div className={`xl:col-span-7 rounded-2xl p-5 ${cardCls}`}>
                  <h2 className="font-outfit font-bold text-lg mb-3">Revenue &amp; Profit Trend</h2>
                  <div className="h-[280px]"><ResponsiveContainer width="100%" height="100%"><AreaChart data={metrics.monthlySeries}><CartesianGrid strokeDasharray="3 3" stroke={rowBorder} /><XAxis dataKey="month" tick={{ fill: dark ? "#94A3B8" : "#525866", fontSize: 11 }} /><YAxis tickFormatter={fmtCompact} tick={{ fill: dark ? "#94A3B8" : "#525866", fontSize: 11 }} /><Tooltip formatter={(v) => `₹${Number(v).toLocaleString("en-IN")}`} /><Area type="monotone" dataKey="netSalesInr" name="Net Sales" stroke="#D90429" fill="#D90429" fillOpacity={0.18} strokeWidth={2.5} /><Area type="monotone" dataKey="netProfitInr" name="Est. Net Profit" stroke="#16803C" fill="#16803C" fillOpacity={0.16} strokeWidth={2} /></AreaChart></ResponsiveContainer></div>
                </div>
                <div className={`xl:col-span-5 rounded-2xl p-5 ${cardCls}`}>
                  <h2 className="font-outfit font-bold text-lg mb-3">Profit Waterfall</h2>
                  <div className="h-[280px]"><ResponsiveContainer width="100%" height="100%"><BarChart data={metrics.waterfall} layout="vertical" margin={{ left: 8, right: 16 }}><CartesianGrid strokeDasharray="3 3" stroke={rowBorder} /><XAxis type="number" tickFormatter={fmtCompact} tick={{ fill: dark ? "#94A3B8" : "#525866", fontSize: 10 }} /><YAxis type="category" dataKey="step" width={110} tick={{ fill: dark ? "#CBD5E1" : "#374151", fontSize: 11 }} /><Tooltip formatter={(v) => `₹${Number(v).toLocaleString("en-IN")}`} /><Bar dataKey="amountInr" radius={[0, 6, 6, 0]}>{metrics.waterfall.map((w, i) => <Cell key={i} fill={w.type === "negative" ? "#B91C1C" : w.type === "final" ? "#16803C" : w.type === "total" ? "#D4B483" : "#2563EB"} />)}</Bar></BarChart></ResponsiveContainer></div>
                </div>
              </section>
            </div>
          )}

          {/* ================= 02. SALES ANALYTICS ================= */}
          {activeMod === "sales" && (
            <div className="space-y-6">
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                {[
                  ["Online Revenue", fmtInr(metrics.onlineRevenuePaise), `${metrics.onlineOrders} orders`],
                  ["Tirupati POS Revenue", fmtInr(metrics.offlineRevenuePaise), `${metrics.offlineOrders} bills`],
                  ["Total Units Sold", String(metrics.unitsSold), "Across 4 departments"],
                  ["AOV (Paid Orders)", fmtInr(metrics.aovPaise), `${metrics.activePaidOrders} active paid`],
                ].map(([l, v, s]) => <div key={l} className={`rounded-2xl p-5 ${cardCls}`}><p className={`text-xs uppercase font-bold ${subTxt}`}>{l}</p><p className="font-outfit font-extrabold text-2xl sm:text-3xl mt-1 tabular-nums">{v}</p><p className={`text-xs mt-1 ${subTxt}`}>{s}</p></div>)}
              </div>
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                <div className={`rounded-2xl p-5 ${cardCls}`}>
                  <h2 className="font-outfit font-bold text-base mb-3">Department Sales Mix</h2>
                  <div className="h-[260px]"><ResponsiveContainer width="100%" height="100%"><PieChart><Pie data={metrics.departmentSales} dataKey="revenueInr" nameKey="department" innerRadius={52} outerRadius={88} paddingAngle={3}>{metrics.departmentSales.map((_, i) => <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />)}</Pie><Tooltip formatter={(v) => `₹${Number(v).toLocaleString("en-IN")}`} /></PieChart></ResponsiveContainer></div>
                  <div className="grid grid-cols-2 gap-2 text-xs">{metrics.departmentSales.map((d, i) => <div key={d.department} className="flex items-center gap-2"><span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: PIE_COLORS[i % PIE_COLORS.length] }} /><span>{d.department}: {fmtCompact(d.revenueInr)}</span></div>)}</div>
                </div>
                <div className={`rounded-2xl p-5 ${cardCls}`}>
                  <h2 className="font-outfit font-bold text-base mb-3">Monthly Order Volume</h2>
                  <div className="h-[260px]"><ResponsiveContainer width="100%" height="100%"><BarChart data={metrics.monthlySeries}><CartesianGrid strokeDasharray="3 3" stroke={rowBorder} /><XAxis dataKey="month" tick={{ fill: dark ? "#94A3B8" : "#525866", fontSize: 10 }} /><YAxis tick={{ fill: dark ? "#94A3B8" : "#525866", fontSize: 10 }} /><Tooltip /><Bar dataKey="orders" name="Orders" fill="#2563EB" radius={[4, 4, 0, 0]} /></BarChart></ResponsiveContainer></div>
                </div>
              </div>
            </div>
          )}

          {/* ================= 03. INCOME AND PROFIT ================= */}
          {activeMod === "income_profit" && (
            <div className="space-y-6">
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                {[
                  ["Gross Sales", fmtInr(metrics.grossSalesPaise)],
                  ["COGS", fmtInr(metrics.cogsPaise)],
                  ["Gross Profit", `${fmtInr(metrics.grossProfitPaise)} (${metrics.grossMarginPct}%)`],
                  ["Est. Net Profit", `${fmtInr(metrics.estimatedNetProfitPaise)} (${metrics.netMarginPct}%)`],
                ].map(([l, v]) => <div key={l} className={`rounded-2xl p-5 ${cardCls}`}><p className={`text-xs uppercase font-bold ${subTxt}`}>{l}</p><p className="font-outfit font-extrabold text-2xl mt-1 tabular-nums">{v}</p></div>)}
              </div>
              <div className={`rounded-2xl p-5 ${cardCls}`}>
                <h2 className="font-outfit font-bold text-lg mb-3">Profit &amp; Loss Waterfall Reconciliation</h2>
                <table className="w-full text-xs text-left">
                  <thead className={subTxt}><tr className="border-b" style={{ borderColor: rowBorder }}><th className="py-2">Line Item</th><th className="py-2">Type</th><th className="py-2 text-right">Amount (INR)</th></tr></thead>
                  <tbody>{metrics.waterfall.map((w) => <tr key={w.step} className="border-b" style={{ borderColor: rowBorder }}><td className="py-2.5 font-semibold">{w.step}</td><td className="py-2.5 uppercase text-[10px]">{w.type}</td><td className={`py-2.5 text-right font-extrabold tabular-nums ${w.amountInr < 0 ? "text-[#EF4444]" : ""}`}>{w.amountInr < 0 ? "−" : ""}₹{Math.abs(w.amountInr).toLocaleString("en-IN")}</td></tr>)}</tbody>
                </table>
              </div>
            </div>
          )}

          {/* ================= 04. EXPENSES ================= */}
          {activeMod === "expenses" && (
            <div className="space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="grid grid-cols-2 gap-3 flex-1">
                  <div className={`rounded-xl p-4 ${cardCls}`}><p className={`text-xs font-bold uppercase ${subTxt}`}>Operating Expenses</p><p className="font-outfit font-extrabold text-2xl tabular-nums mt-1">{fmtInr(metrics.operatingExpensesPaise)}</p></div>
                  <div className={`rounded-xl p-4 ${cardCls}`}><p className={`text-xs font-bold uppercase ${subTxt}`}>Total Incl. Fulfilment</p><p className="font-outfit font-extrabold text-2xl tabular-nums mt-1">{fmtInr(metrics.totalExpensesPaise)}</p></div>
                </div>
                <select value={expFilter} onChange={(e) => setExpFilter(e.target.value)} className={`h-10 rounded-lg border px-3 text-xs font-semibold ${dark ? "bg-[#12151C] border-white/15" : "bg-white border-[#D1D5DB]"}`}>
                  <option value="ALL">All Categories</option>
                  {expCategories.map((c) => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>
              <div className={`rounded-2xl p-5 overflow-x-auto ${cardCls}`}>
                <h2 className="font-outfit font-bold text-base mb-3">Expenses Ledger ({filteredExpenses.length} entries)</h2>
                <table className="w-full text-xs text-left">
                  <thead className={subTxt}><tr className="border-b" style={{ borderColor: rowBorder }}><th className="py-2 pr-3">Description</th><th className="py-2 pr-3">Category</th><th className="py-2 pr-3">Date</th><th className="py-2 pr-3">Frequency</th><th className="py-2 text-right">Amount</th></tr></thead>
                  <tbody>{filteredExpenses.slice(0, 40).map((e) => <tr key={e.id} className="border-b" style={{ borderColor: rowBorder }}><td className="py-2 pr-3 font-semibold">{e.name}</td><td className="py-2 pr-3">{e.category}</td><td className="py-2 pr-3 font-mono">{e.expenseDate}</td><td className="py-2 pr-3">{e.frequency}</td><td className="py-2 text-right font-bold tabular-nums">{fmtInr(e.amountPaise)}</td></tr>)}</tbody>
                </table>
              </div>
            </div>
          )}

          {/* ================= 05. PRODUCT PERFORMANCE ================= */}
          {activeMod === "products" && (
            <div className={`rounded-2xl p-5 space-y-3 overflow-x-auto ${cardCls}`}>
              <h2 className="font-outfit font-bold text-lg">Top Performing Products ({metrics.topProducts.length})</h2>
              {metrics.topProducts.length === 0 ? <p className={`text-xs ${subTxt}`}>No sales yet in {metrics.datasetLabel}.</p> : (
                <table className="w-full text-xs text-left">
                  <thead className={subTxt}><tr className="border-b" style={{ borderColor: rowBorder }}><th className="py-2 pr-3">Product</th><th className="py-2 pr-3">Dept</th><th className="py-2 pr-3">Units</th><th className="py-2 pr-3">Revenue</th><th className="py-2 pr-3">Profit</th><th className="py-2 text-right">Margin</th></tr></thead>
                  <tbody>{metrics.topProducts.map((p) => <tr key={p.styleCode} className="border-b" style={{ borderColor: rowBorder }}><td className="py-2.5 pr-3 flex items-center gap-2.5"><img src={p.imageUrl} alt={p.title} className="w-9 h-11 rounded object-cover bg-[#F3F4F6]" /><div><p className="font-bold">{p.title}</p><p className={`text-[10px] font-mono ${subTxt}`}>{p.styleCode}</p></div></td><td className="py-2 pr-3">{p.department}</td><td className="py-2 pr-3 font-bold tabular-nums">{p.units}</td><td className="py-2 pr-3 font-bold tabular-nums">{fmtInr(p.revenuePaise)}</td><td className="py-2 pr-3 text-[#16803C] font-bold tabular-nums">{fmtInr(p.profitPaise)}</td><td className="py-2 text-right font-extrabold">{p.marginPct}%</td></tr>)}</tbody>
                </table>
              )}
            </div>
          )}

          {/* ================= 06. INVENTORY INTELLIGENCE ================= */}
          {activeMod === "inventory" && (
            <div className="space-y-5">
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                {[
                  ["Available Units", String(metrics.inventoryUnits)],
                  ["Cost Valuation", fmtInr(metrics.inventoryCostValuePaise)],
                  ["Potential Retail", fmtInr(metrics.inventoryRetailValuePaise)],
                  ["Out / Low SKUs", `${metrics.outOfStockSkus} / ${metrics.lowStockSkus}`],
                ].map(([l, v]) => <div key={l} className={`rounded-2xl p-5 ${cardCls}`}><p className={`text-xs uppercase font-bold ${subTxt}`}>{l}</p><p className="font-outfit font-extrabold text-2xl mt-1 tabular-nums">{v}</p></div>)}
              </div>
              <div className={`rounded-2xl p-5 overflow-x-auto ${cardCls}`}>
                <h2 className="font-outfit font-bold text-base mb-3">Restock Priority Watchlist (Low &amp; Sold-Out Variants)</h2>
                <table className="w-full text-xs text-left">
                  <thead className={subTxt}><tr className="border-b" style={{ borderColor: rowBorder }}><th className="py-2 pr-3">SKU</th><th className="py-2 pr-3">Product</th><th className="py-2 pr-3">Variant</th><th className="py-2 text-right">Stock</th></tr></thead>
                  <tbody>{allVars.filter(({ v }) => v.qtyAvailable <= v.reorderPoint).slice(0, 25).map(({ p, v }) => <tr key={v.id} className="border-b" style={{ borderColor: rowBorder }}><td className="py-2 pr-3 font-mono font-bold">{v.sku}</td><td className="py-2 pr-3">{p.title}</td><td className="py-2 pr-3">{v.colour} · {v.size}</td><td className={`py-2 text-right font-extrabold ${v.qtyAvailable === 0 ? "text-[#EF4444]" : "text-[#F59E0B]"}`}>{v.qtyAvailable === 0 ? "OUT OF STOCK" : `${v.qtyAvailable} left`}</td></tr>)}</tbody>
                </table>
              </div>
            </div>
          )}

          {/* ================= 07. MANUFACTURING ================= */}
          {activeMod === "manufacturing" && (
            <div className="space-y-5">
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                {[
                  ["Own Styles", String(ownStyles.length)],
                  ["Own Revenue", fmtInr(metrics.sourcing.ownRevenuePaise)],
                  ["Own Gross Profit", fmtInr(metrics.sourcing.ownProfitPaise)],
                  ["Own Gross Margin", `${metrics.sourcing.ownMarginPct}%`],
                ].map(([l, v]) => <div key={l} className={`rounded-2xl p-5 ${cardCls}`}><p className={`text-xs uppercase font-bold ${subTxt}`}>{l}</p><p className="font-outfit font-extrabold text-2xl mt-1 tabular-nums text-[#16803C]">{v}</p></div>)}
              </div>
              <div className={`rounded-2xl p-5 overflow-x-auto ${cardCls}`}>
                <h2 className="font-outfit font-bold text-base mb-3">In-House Manufactured Cost &amp; Margin Breakdown</h2>
                <table className="w-full text-xs text-left">
                  <thead className={subTxt}><tr className="border-b" style={{ borderColor: rowBorder }}><th className="py-2 pr-3">Style</th><th className="py-2 pr-3">Category</th><th className="py-2 pr-3">Est. Unit Cost</th><th className="py-2 pr-3">Selling Price</th><th className="py-2 text-right">Margin</th></tr></thead>
                  <tbody>{ownStyles.slice(0, 20).map((p) => { const mg = p.pricePaise > 0 ? (((p.pricePaise - p.costPaise) / p.pricePaise) * 100).toFixed(1) : "0"; return <tr key={p.id} className="border-b" style={{ borderColor: rowBorder }}><td className="py-2 pr-3 font-bold">{p.title}</td><td className="py-2 pr-3">{p.category}</td><td className="py-2 pr-3 tabular-nums">{fmtInr(p.costPaise)}</td><td className="py-2 pr-3 tabular-nums font-bold">{fmtInr(p.pricePaise)}</td><td className="py-2 text-right text-[#16803C] font-extrabold">{mg}%</td></tr>; })}</tbody>
                </table>
              </div>
            </div>
          )}

          {/* ================= 08. WHOLESALE PROCUREMENT ================= */}
          {activeMod === "wholesale" && (
            <div className="space-y-5">
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                {[
                  ["External Styles", String(extStyles.length)],
                  ["Wholesale Revenue", fmtInr(metrics.sourcing.extRevenuePaise)],
                  ["Wholesale Profit", fmtInr(metrics.sourcing.extProfitPaise)],
                  ["Gross Margin", `${metrics.sourcing.extMarginPct}%`],
                ].map(([l, v]) => <div key={l} className={`rounded-2xl p-5 ${cardCls}`}><p className={`text-xs uppercase font-bold ${subTxt}`}>{l}</p><p className="font-outfit font-extrabold text-2xl mt-1 tabular-nums text-[#D4B483]">{v}</p></div>)}
              </div>
              <div className={`rounded-2xl p-5 overflow-x-auto ${cardCls}`}>
                <h2 className="font-outfit font-bold text-base mb-3">Active Demo Suppliers ({state.suppliers?.length || 0})</h2>
                <table className="w-full text-xs text-left">
                  <thead className={subTxt}><tr className="border-b" style={{ borderColor: rowBorder }}><th className="py-2 pr-3">Supplier</th><th className="py-2 pr-3">City</th><th className="py-2 pr-3">Lead Time</th><th className="py-2 text-right">Outstanding</th></tr></thead>
                  <tbody>{(state.suppliers || []).map((s) => <tr key={s.id} className="border-b" style={{ borderColor: rowBorder }}><td className="py-2 pr-3 font-bold">{s.name}</td><td className="py-2 pr-3">{s.city}</td><td className="py-2 pr-3">{s.leadTimeDays} days</td><td className="py-2 text-right font-bold tabular-nums">{fmtInr(s.outstandingPaise)}</td></tr>)}</tbody>
                </table>
              </div>
            </div>
          )}

          {/* ================= 09. CUSTOMER ANALYTICS ================= */}
          {activeMod === "customers" && (
            <div className="space-y-5">
              <div className="grid grid-cols-3 gap-4">
                <div className={`rounded-2xl p-5 ${cardCls}`}><p className={`text-xs font-bold uppercase ${subTxt}`}>New Customer Orders</p><p className="font-outfit font-extrabold text-3xl mt-1 tabular-nums">{metrics.newCustomers}</p></div>
                <div className={`rounded-2xl p-5 ${cardCls}`}><p className={`text-xs font-bold uppercase ${subTxt}`}>Returning Orders</p><p className="font-outfit font-extrabold text-3xl mt-1 tabular-nums">{metrics.returningCustomers}</p></div>
                <div className={`rounded-2xl p-5 ${cardCls}`}><p className={`text-xs font-bold uppercase ${subTxt}`}>Demo Profiles</p><p className="font-outfit font-extrabold text-3xl mt-1 tabular-nums">{state.customers.length}</p></div>
              </div>
              <div className={`rounded-2xl p-5 overflow-x-auto ${cardCls}`}>
                <h2 className="font-outfit font-bold text-base mb-3">Synthetic Customer Directory</h2>
                <table className="w-full text-xs text-left">
                  <thead className={subTxt}><tr className="border-b" style={{ borderColor: rowBorder }}><th className="py-2 pr-3">Name</th><th className="py-2 pr-3">City</th><th className="py-2 pr-3">Segment</th><th className="py-2 text-right">Loyalty Points</th></tr></thead>
                  <tbody>{state.customers.map((c) => <tr key={c.id} className="border-b" style={{ borderColor: rowBorder }}><td className="py-2 pr-3 font-bold">{c.name}</td><td className="py-2 pr-3">{c.city}</td><td className="py-2 pr-3">{c.segment}</td><td className="py-2 text-right font-bold tabular-nums">{c.loyaltyPoints} pts</td></tr>)}</tbody>
                </table>
              </div>
            </div>
          )}

          {/* ================= 10. ORDERS AND RETURNS ================= */}
          {activeMod === "orders_returns" && (
            <div className="space-y-5">
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                {[
                  ["Paid Orders", String(metrics.activePaidOrders)],
                  ["Pending Dispatch", String(metrics.pendingOrders)],
                  ["Returned Orders", String(metrics.returnedOrders)],
                  ["Return Deductions", fmtInr(metrics.returnsRefundsPaise)],
                ].map(([l, v]) => <div key={l} className={`rounded-2xl p-5 ${cardCls}`}><p className={`text-xs uppercase font-bold ${subTxt}`}>{l}</p><p className="font-outfit font-extrabold text-2xl mt-1 tabular-nums">{v}</p></div>)}
              </div>
              <div className={`rounded-2xl p-5 overflow-x-auto ${cardCls}`}>
                <h2 className="font-outfit font-bold text-base mb-3">Recent Orders &amp; Status ({metrics.recentOrders.length})</h2>
                <table className="w-full text-xs text-left">
                  <thead className={subTxt}><tr className="border-b" style={{ borderColor: rowBorder }}><th className="py-2 pr-3">Order</th><th className="py-2 pr-3">Channel</th><th className="py-2 pr-3">City</th><th className="py-2 pr-3">Status</th><th className="py-2 text-right">Amount</th></tr></thead>
                  <tbody>{metrics.recentOrders.map((o) => <tr key={o.orderNumber} className="border-b" style={{ borderColor: rowBorder }}><td className="py-2 pr-3 font-mono font-bold">{o.orderNumber}</td><td className="py-2 pr-3">{o.channel}</td><td className="py-2 pr-3">{o.city}</td><td className="py-2 pr-3">{o.status}</td><td className="py-2 text-right font-bold tabular-nums">{fmtInr(o.netSalesPaise)}</td></tr>)}</tbody>
                </table>
              </div>
            </div>
          )}

          {/* ================= 11. PAYMENT ANALYTICS ================= */}
          {activeMod === "payments" && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
              <div className={`rounded-2xl p-5 ${cardCls}`}>
                <h2 className="font-outfit font-bold text-base mb-3">Payment Method Revenue</h2>
                <div className="h-[260px]"><ResponsiveContainer width="100%" height="100%"><BarChart data={metrics.paymentMethods}><CartesianGrid strokeDasharray="3 3" stroke={rowBorder} /><XAxis dataKey="method" tick={{ fill: dark ? "#94A3B8" : "#525866", fontSize: 11 }} /><YAxis tickFormatter={fmtCompact} tick={{ fill: dark ? "#94A3B8" : "#525866", fontSize: 10 }} /><Tooltip formatter={(v) => `₹${Number(v).toLocaleString("en-IN")}`} /><Bar dataKey="revenueInr" fill="#D90429" radius={[6, 6, 0, 0]} /></BarChart></ResponsiveContainer></div>
              </div>
              <div className={`rounded-2xl p-5 space-y-2.5 text-xs ${cardCls}`}>
                <h2 className="font-outfit font-bold text-base mb-2">Payment Breakdown Table</h2>
                {metrics.paymentMethods.map((pm) => <div key={pm.method} className="flex justify-between border-b pb-2" style={{ borderColor: rowBorder }}><span><strong>{pm.method}</strong> · {pm.orders} orders</span><span className="font-extrabold tabular-nums">{fmtCompact(pm.revenueInr)}</span></div>)}
              </div>
            </div>
          )}

          {/* ================= 12. MARKETING PERFORMANCE ================= */}
          {activeMod === "marketing" && (
            <div className="space-y-5">
              <div className="grid grid-cols-3 gap-4">
                <div className={`rounded-2xl p-5 ${cardCls}`}><p className={`text-xs font-bold uppercase ${subTxt}`}>Active Coupons</p><p className="font-outfit font-extrabold text-3xl mt-1">{state.coupons.filter((c) => c.active).length}</p></div>
                <div className={`rounded-2xl p-5 ${cardCls}`}><p className={`text-xs font-bold uppercase ${subTxt}`}>Total Discounts Issued</p><p className="font-outfit font-extrabold text-3xl mt-1 tabular-nums">{fmtInr(metrics.discountsPaise)}</p></div>
                <div className={`rounded-2xl p-5 ${cardCls}`}><p className={`text-xs font-bold uppercase ${subTxt}`}>Campaigns Sent</p><p className="font-outfit font-extrabold text-3xl mt-1">{state.campaigns.length}</p></div>
              </div>
              <div className={`rounded-2xl p-5 space-y-2 text-xs ${cardCls}`}>
                <h2 className="font-outfit font-bold text-base mb-2">Campaign History</h2>
                {state.campaigns.map((c) => <div key={c.id} className="flex justify-between border-b pb-2" style={{ borderColor: rowBorder }}><span><strong>{c.name}</strong> · {c.channel}</span><span className="font-bold">{c.sentCount} recipients</span></div>)}
              </div>
            </div>
          )}

          {/* ================= 13. WHATSAPP ANALYTICS ================= */}
          {activeMod === "whatsapp" && (
            <div className="space-y-5">
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                {[
                  ["Active Threads", String(state.waThreads.length)],
                  ["Total Messages", String(totalWaMsgs)],
                  ["Opted In", String(optedIn)],
                  ["Opted Out (STOP)", String(optedOut)],
                ].map(([l, v]) => <div key={l} className={`rounded-2xl p-5 ${cardCls}`}><p className={`text-xs uppercase font-bold ${subTxt}`}>{l}</p><p className="font-outfit font-extrabold text-3xl mt-1 tabular-nums">{v}</p></div>)}
              </div>
              <Link href="/whatsapp-sim/" className="inline-flex h-10 px-5 rounded-lg bg-[#16803C] text-white text-xs font-bold uppercase items-center">Open 3-Pane WhatsApp Studio →</Link>
            </div>
          )}

          {/* ================= 14. STAFF PERFORMANCE ================= */}
          {activeMod === "staff" && (
            <div className={`rounded-2xl p-5 overflow-x-auto ${cardCls}`}>
              <h2 className="font-outfit font-bold text-base mb-3">Tirupati Store Staff Leaderboard (Synthetic)</h2>
              <table className="w-full text-xs text-left">
                <thead className={subTxt}><tr className="border-b" style={{ borderColor: rowBorder }}><th className="py-2 pr-3">Employee</th><th className="py-2 pr-3">Role</th><th className="py-2 pr-3">Sales Count</th><th className="py-2 pr-3">Revenue</th><th className="py-2 text-right">Status</th></tr></thead>
                <tbody>{(state.employees || []).map((e) => <tr key={e.id} className="border-b" style={{ borderColor: rowBorder }}><td className="py-2.5 pr-3 font-bold">{e.name}</td><td className="py-2 pr-3">{e.role}</td><td className="py-2 pr-3 tabular-nums">{e.salesCount}</td><td className="py-2 pr-3 font-bold tabular-nums">{fmtInr(e.salesPaise)}</td><td className="py-2 text-right">{e.active ? <span className="text-[#16803C] font-bold">Active</span> : <span className="text-[#EF4444] font-bold">Inactive</span>}</td></tr>)}</tbody>
              </table>
            </div>
          )}

          {/* ================= 15. BUSINESS INSIGHTS ================= */}
          {activeMod === "insights" && (
            <div className="space-y-4">
              {[
                { title: "Own Manufacturing Margin Advantage", body: `Own manufacturing yields ${metrics.sourcing.ownMarginPct}% gross margin vs external wholesale at ${metrics.sourcing.extMarginPct}%. Prioritizing in-house streetwear protects net margin.` },
                { title: "Replenishment Alert", body: `${metrics.outOfStockSkus} SKUs are sold out and ${metrics.lowStockSkus} SKUs are running low in Tirupati unified inventory.` },
                { title: "Channel Split Opportunity", body: `Online contributes ${fmtInr(metrics.onlineRevenuePaise)} (${metrics.onlineOrders} orders) vs Tirupati POS ${fmtInr(metrics.offlineRevenuePaise)} (${metrics.offlineOrders} bills).` },
              ].map((ins) => <div key={ins.title} className={`rounded-2xl p-5 border-l-4 border-[#D90429] ${cardCls}`}><p className="font-outfit font-bold text-base">{ins.title}</p><p className={`text-xs mt-1 leading-relaxed ${subTxt}`}>{ins.body}</p></div>)}
              <Link href="/admin/business-ai/" className="inline-flex h-10 px-5 rounded-lg bg-[#D90429] text-white text-xs font-bold uppercase items-center gap-2"><Sparkles className="w-4 h-4" /> Open Full Business AI Workspace</Link>
            </div>
          )}

          {/* ================= 16. FINANCIAL REPORTS ================= */}
          {activeMod === "reports" && (
            <div className={`rounded-2xl p-6 space-y-4 ${cardCls}`}>
              <h2 className="font-outfit font-bold text-lg">Export Executive Financial Reports ({metrics.datasetLabel})</h2>
              <p className={`text-xs ${subTxt}`}>Instant client-side CSV &amp; PDF exports calculated directly from browser IndexedDB with exact reconciliation.</p>
              <div className="flex flex-wrap gap-3">
                <button type="button" onClick={exportCsv} className="h-10 px-5 rounded-lg bg-[#09090B] text-white text-xs font-bold inline-flex items-center gap-2 border border-white/15"><Download className="w-4 h-4" /> Export CSV Summary</button>
                <button type="button" onClick={exportPdf} className="h-10 px-5 rounded-lg bg-[#D90429] text-white text-xs font-bold inline-flex items-center gap-2"><FileBarChart className="w-4 h-4" /> Export Executive PDF</button>
              </div>
            </div>
          )}

          {/* ================= 17. BUSINESS SETTINGS ================= */}
          {activeMod === "settings" && (
            <div className={`rounded-2xl p-6 space-y-4 ${cardCls}`}>
              <h2 className="font-outfit font-bold text-lg">Tirupati Single-Store Configuration &amp; Sandbox Reset</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div className={`rounded-xl p-3.5 ${dark ? "bg-white/5" : "bg-[#F6F7F9]"}`}><p className={subTxt}>Active Physical Store</p><p className="font-bold mt-0.5">SKRIVOO Tirupati Flagship (AP)</p></div>
                <div className={`rounded-xl p-3.5 ${dark ? "bg-white/5" : "bg-[#F6F7F9]"}`}><p className={subTxt}>Delivery Scope</p><p className="font-bold mt-0.5">Pan-India Online Delivery</p></div>
                <div className={`rounded-xl p-3.5 ${dark ? "bg-white/5" : "bg-[#F6F7F9]"}`}><p className={subTxt}>Reporting Timezone &amp; Currency</p><p className="font-bold mt-0.5">Asia/Kolkata (IST) · INR (₹)</p></div>
                <div className={`rounded-xl p-3.5 ${dark ? "bg-white/5" : "bg-[#F6F7F9]"}`}><p className={subTxt}>Data Engine</p><p className="font-bold mt-0.5">Browser IndexedDB (Sample Data Only)</p></div>
              </div>
              <button type="button" onClick={() => void resetAllDemoData()} className="h-10 px-4 rounded-lg border border-[#EF4444] text-[#EF4444] text-xs font-bold inline-flex items-center gap-2"><RotateCcw className="w-4 h-4" /> Reset Demo Data</button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
