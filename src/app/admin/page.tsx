"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";
import {
  Archive, Barcode, Boxes, Check, Copy, Download, FileSpreadsheet, LayoutDashboard,
  Megaphone, Menu, Package, Plus, RotateCcw, ShoppingCart, Sparkles, Store, Tag,
  TrendingUp, Users, X,
} from "lucide-react";
import { useDemo } from "@/components/DemoProvider";
import { computeCeoMetrics } from "@/lib/demo-db/analytics";
import type { DemoProduct, DepartmentName } from "@/lib/demo-db/schema";

type AdminTab =
  | "overview" | "analytics" | "reports" | "products" | "wizard" | "categories"
  | "inventory" | "receiving" | "orders" | "expenses" | "customers" | "marketing" | "staff";

const GROUPS: { title: string; items: { id: AdminTab; label: string; icon: React.ComponentType<{ className?: string }> }[] }[] = [
  {
    title: "Overview",
    items: [
      { id: "overview", label: "Dashboard", icon: LayoutDashboard },
      { id: "analytics", label: "Sales Analytics", icon: TrendingUp },
      { id: "reports", label: "Reports & Exports", icon: Download },
    ],
  },
  {
    title: "Catalogue & Stock",
    items: [
      { id: "products", label: "All Products", icon: Package },
      { id: "wizard", label: "Add Product (5-Step)", icon: Plus },
      { id: "categories", label: "Categories", icon: Tag },
      { id: "inventory", label: "Smart Inventory", icon: Boxes },
      { id: "receiving", label: "Bulk Stock Receiving", icon: FileSpreadsheet },
    ],
  },
  {
    title: "Sales & Operations",
    items: [
      { id: "orders", label: "Orders & Returns", icon: ShoppingCart },
      { id: "expenses", label: "Expenses & Profit", icon: TrendingUp },
      { id: "staff", label: "Staff Activity", icon: Users },
    ],
  },
  {
    title: "Customers & Growth",
    items: [
      { id: "customers", label: "Customers & Loyalty", icon: Users },
      { id: "marketing", label: "Campaigns & Cart Sim", icon: Megaphone },
    ],
  },
];

const fmtInr = (paise: number) => `₹${Math.round(paise / 100).toLocaleString("en-IN")}`;

export default function AdminDashboardPage() {
  const {
    state, ready, createProduct, duplicateProduct, archiveProduct, addCategory,
    adjustStock, setOrderStatus, addExpense, launchCampaign, triggerAbandonedCartReminder, resetAllDemoData, toast,
  } = useDemo();

  const [tab, setTab] = useState<AdminTab>("overview");
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [prodSearch, setProdSearch] = useState("");
  const [invSearch, setInvSearch] = useState("");

  // 5-Step Product Wizard state
  const [wStep, setWStep] = useState(1);
  const [wTitle, setWTitle] = useState("");
  const [wDept, setWDept] = useState<DepartmentName>("Men");
  const [wCat, setWCat] = useState("Oversized Tee");
  const [wColour, setWColour] = useState("Black");
  const [wPriceInr, setWPriceInr] = useState(1199);
  const [wCostInr, setWCostInr] = useState(550);
  const [wSizes, setWSizes] = useState("S,M,L,XL");
  const [wQty, setWQty] = useState(6);
  const [wSourcing, setWSourcing] = useState<"own" | "external">("own");
  const [wImg, setWImg] = useState("/media/client-catalog/menswear/28a-racing-jacket-black-and-red.webp");

  // Category & Expense & Campaign & CSV Receive
  const [newCatDept, setNewCatDept] = useState<DepartmentName>("Men");
  const [newCatName, setNewCatName] = useState("");
  const [expName, setExpName] = useState("");
  const [expCat, setExpCat] = useState("Marketing");
  const [expAmtInr, setExpAmtInr] = useState(2500);
  const [cmpName, setCmpName] = useState("Weekend Tirupati Drop — Flat 10% OFF");
  const [csvText, setCsvText] = useState("DEMO-001-L,5\nDEMO-057-M,4");

  const sampleMetrics = useMemo(() => (state ? computeCeoMetrics(state, "SAMPLE_12M", "all") : null), [state]);
  const liveMetrics = useMemo(() => (state ? computeCeoMetrics(state, "LIVE_LOCAL", "all") : null), [state]);

  const handleWizardSubmit = () => {
    if (!wTitle.trim()) { toast("Enter a product title in Step 1.", "err"); setWStep(1); return; }
    const stamp = Date.now().toString(36).slice(-4).toUpperCase();
    const styleCode = `NEW-${stamp}`;
    const slug = `${wTitle.toLowerCase().replace(/[^a-z0-9]+/g, "-")}-${stamp.toLowerCase()}`;
    const sizes = wSizes.split(",").map((s) => s.trim().toUpperCase()).filter(Boolean);
    const prod: DemoProduct = {
      id: `prod_${Date.now()}`,
      styleCode,
      slug,
      title: wTitle.trim(),
      description: `Client-demo created ${wDept} ${wCat} — live across storefront, inventory, POS, search & AI.`,
      department: wDept,
      alsoInDepartment: null,
      category: wCat.trim() || "Casual Shirt",
      fit: "Relaxed",
      fabric: "Premium Cotton Blend",
      sourcing: wSourcing,
      pricePaise: Math.max(100, wPriceInr) * 100,
      compareAtPaise: Math.round(wPriceInr * 1.25) * 100,
      costPaise: Math.max(50, wCostInr) * 100,
      status: "PUBLISHED",
      isNewArrival: true,
      isBestseller: false,
      isShivaEdit: false,
      photoVerified: true,
      media: [{ id: `m_${Date.now()}`, colour: wColour, url: wImg, sortOrder: 0 }],
      variants: sizes.map((sz, idx) => ({
        id: `var_${Date.now()}_${idx}`,
        sku: `${styleCode}-${sz}`,
        colour: wColour,
        size: sz,
        barcode: `89088${String(Date.now()).slice(-6)}${idx}`,
        qtyAvailable: Math.max(0, wQty),
        qtyReserved: 0,
        reorderPoint: 2,
      })),
      createdAt: new Date().toISOString(),
    };
    createProduct(prod);
    setWTitle("");
    setWStep(1);
    setTab("products");
  };

  const applyCsvReceive = () => {
    if (!state) return;
    let applied = 0;
    const lines = csvText.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
    for (const line of lines) {
      const [skuRaw, qtyRaw] = line.split(",");
      const qty = Number(qtyRaw);
      if (!skuRaw || !Number.isFinite(qty) || qty <= 0) continue;
      const sku = skuRaw.trim().toLowerCase();
      for (const p of state.products) {
        const hit = p.variants.find((v) => v.sku.toLowerCase() === sku);
        if (hit) {
          adjustStock({ variantId: hit.id, delta: Math.round(qty), type: "RECEIVE", reason: "Bulk CSV stock receive", actor: "Admin Demo" });
          applied += 1;
          break;
        }
      }
    }
    toast(applied > 0 ? `Received stock for ${applied} SKU(s).` : "No matching SKUs found in CSV.", applied > 0 ? "ok" : "warn");
  };

  const exportCsv = () => {
    if (!state) return;
    const header = "StyleCode,Title,Department,Category,SKU,Colour,Size,Stock,PriceINR\n";
    const rows = state.products.flatMap((p) =>
      p.variants.map((v) => `${p.styleCode},"${p.title.replace(/"/g, '""')}",${p.department},${p.category},${v.sku},${v.colour},${v.size},${v.qtyAvailable},${Math.round(p.pricePaise / 100)}`)
    );
    const blob = new Blob([header + rows.join("\n")], { type: "text/csv;charset=utf-8;" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "skrivoo-tirupati-inventory-demo.csv";
    a.click();
  };

  const exportPdfReport = () => {
    if (!sampleMetrics) return;
    const doc = new jsPDF();
    doc.setFontSize(14);
    doc.text("SKRIVOO Tirupati Flagship — Demo Summary Report", 14, 16);
    autoTable(doc, {
      startY: 24,
      head: [["Metric", "Demo Business Data", "Current Store Data"]],
      body: [
        ["Active Paid Orders", String(sampleMetrics.activePaidOrders), String(liveMetrics?.activePaidOrders || 0)],
        ["Net Revenue", fmtInr(sampleMetrics.netRevenuePaise), fmtInr(liveMetrics?.netRevenuePaise || 0)],
        ["Gross Profit", fmtInr(sampleMetrics.grossProfitPaise), fmtInr(liveMetrics?.grossProfitPaise || 0)],
        ["Est. Net Profit", fmtInr(sampleMetrics.estimatedNetProfitPaise), fmtInr(liveMetrics?.estimatedNetProfitPaise || 0)],
        ["Inventory Units", String(sampleMetrics.inventoryUnits), String(liveMetrics?.inventoryUnits || 0)],
      ],
    });
    doc.save("skrivoo-demo-summary.pdf");
  };

  if (!ready || !state || !sampleMetrics || !liveMetrics) {
    return <div className="py-24 text-center text-sm text-[#525866]">Initializing SKRIVOO Admin Console…</div>;
  }

  return (
    <div className="min-h-[85vh] bg-[#F6F7F9] text-[#111318] flex">
      {/* Sidebar */}
      <aside className={`fixed lg:sticky top-0 left-0 z-40 h-screen w-[250px] bg-white border-r border-[#E5E7EB] flex flex-col transition-transform ${sidebarOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0"}`}>
        <div className="h-[64px] px-4 border-b border-[#E5E7EB] flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2">
            <img src="/media/brand/skrivoo-logo-black.webp" alt="SKRIVOO" className="h-7 w-auto object-contain" />
            <span className="text-[10px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded bg-[#FEE2E2] text-[#D90429]">Admin</span>
          </Link>
          <button type="button" onClick={() => setSidebarOpen(false)} className="lg:hidden p-1"><X className="w-5 h-5" /></button>
        </div>

        <nav className="flex-1 overflow-y-auto p-3 space-y-4">
          {GROUPS.map((g) => (
            <div key={g.title} className="space-y-1">
              <p className="px-2.5 text-[10px] font-bold uppercase tracking-[0.14em] text-[#9CA3AF]">{g.title}</p>
              {g.items.map((it) => (
                <button
                  key={it.id} type="button"
                  onClick={() => { setTab(it.id); setSidebarOpen(false); }}
                  className={`w-full h-9 px-2.5 rounded-lg text-[12.5px] font-semibold flex items-center gap-2.5 transition-colors ${tab === it.id ? "bg-[#09090B] text-white" : "text-[#374151] hover:bg-[#F3F4F6]"}`}
                >
                  <it.icon className="w-4 h-4 shrink-0" />
                  <span className="truncate">{it.label}</span>
                </button>
              ))}
            </div>
          ))}
          <div className="space-y-1 pt-2 border-t border-[#E5E7EB]">
            <p className="px-2.5 text-[10px] font-bold uppercase tracking-[0.14em] text-[#9CA3AF]">Quick Portals</p>
            <Link href="/admin/barcodes/" className="w-full h-9 px-2.5 rounded-lg text-[12.5px] font-semibold flex items-center gap-2.5 text-[#374151] hover:bg-[#F3F4F6]"><Barcode className="w-4 h-4" /> Barcode Labels</Link>
            <Link href="/pos/" className="w-full h-9 px-2.5 rounded-lg text-[12.5px] font-semibold flex items-center gap-2.5 text-[#374151] hover:bg-[#F3F4F6]"><Store className="w-4 h-4" /> POS Billing</Link>
            <Link href="/admin/business-ai/" className="w-full h-9 px-2.5 rounded-lg text-[12.5px] font-semibold flex items-center gap-2.5 text-[#374151] hover:bg-[#F3F4F6]"><Sparkles className="w-4 h-4" /> Business AI</Link>
            <Link href="/admin/ceo/" className="w-full h-9 px-2.5 rounded-lg text-[12.5px] font-semibold flex items-center gap-2.5 text-[#D90429] hover:bg-[#FFF5F5]"><TrendingUp className="w-4 h-4" /> CEO Dashboard</Link>
          </div>
        </nav>

        <div className="p-3 border-t border-[#E5E7EB] space-y-2">
          <button type="button" onClick={() => void resetAllDemoData()} className="w-full h-9 rounded-lg border border-[#FCA5A5] text-[#B91C1C] text-xs font-bold inline-flex items-center justify-center gap-1.5 hover:bg-[#FEE2E2]">
            <RotateCcw className="w-3.5 h-3.5" /> Reset Demo Data
          </button>
          <p className="text-[10px] text-center text-[#6B7280]">Tirupati Flagship · Client Demo</p>
        </div>
      </aside>

      {/* Main */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="h-[64px] bg-white border-b border-[#E5E7EB] px-4 md:px-6 flex items-center justify-between gap-3 sticky top-0 z-30">
          <div className="flex items-center gap-3">
            <button type="button" onClick={() => setSidebarOpen(true)} className="lg:hidden p-2 rounded border"><Menu className="w-4 h-4" /></button>
            <div>
              <h1 className="font-outfit font-bold text-lg leading-none capitalize">{tab.replace(/_/g, " ")}</h1>
              <p className="text-[11px] text-[#525866] mt-0.5">SKRIVOO Tirupati Flagship · Browser IndexedDB · Client demonstration — sample data</p>
            </div>
          </div>
          <div className="flex gap-2">
            <button type="button" onClick={() => setTab("wizard")} className="h-9 px-3 rounded-lg bg-[#D90429] text-white text-xs font-bold inline-flex items-center gap-1"><Plus className="w-3.5 h-3.5" /> Add Product</button>
            <Link href="/" className="h-9 px-3 rounded-lg border border-[#D1D5DB] text-xs font-bold inline-flex items-center">Storefront</Link>
          </div>
        </header>

        <main className="p-4 md:p-6 space-y-6 flex-1 overflow-x-hidden">
          {tab === "overview" && (
            <>
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                {[
                  { label: "Total Styles", val: String(state.products.length), sub: `${state.products.filter((p) => p.photoVerified).length} photo-verified` },
                  { label: "Available Stock", val: `${sampleMetrics.inventoryUnits} units`, sub: `${sampleMetrics.lowStockSkus} low · ${sampleMetrics.outOfStockSkus} out` },
                  { label: "Current Store Sales", val: fmtInr(liveMetrics.netRevenuePaise), sub: `${liveMetrics.activePaidOrders} browser session order(s)` },
                  { label: "Demo Business Sales", val: fmtInr(sampleMetrics.netRevenuePaise), sub: `${sampleMetrics.activePaidOrders} synthetic 12M orders` },
                ].map((k) => (
                  <div key={k.label} className="rounded-xl bg-white border border-[#E5E7EB] p-4 space-y-1">
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-[#525866]">{k.label}</p>
                    <p className="font-outfit font-extrabold text-2xl tabular-nums">{k.val}</p>
                    <p className="text-[11px] text-[#6B7280]">{k.sub}</p>
                  </div>
                ))}
              </div>
              <div className="rounded-xl bg-white border border-[#E5E7EB] p-5 space-y-3">
                <h2 className="font-outfit font-bold text-base">Quick Actions</h2>
                <div className="flex flex-wrap gap-2.5">
                  <button type="button" onClick={() => setTab("wizard")} className="h-10 px-4 rounded-lg bg-[#09090B] text-white text-xs font-bold">5-Step Product Wizard</button>
                  <button type="button" onClick={() => setTab("receiving")} className="h-10 px-4 rounded-lg border border-[#D1D5DB] text-xs font-bold">Bulk CSV Receiving</button>
                  <Link href="/pos/" className="h-10 px-4 rounded-lg border border-[#D1D5DB] text-xs font-bold inline-flex items-center">Open POS Counter</Link>
                  <Link href="/admin/barcodes/" className="h-10 px-4 rounded-lg border border-[#D1D5DB] text-xs font-bold inline-flex items-center">Print Code 128 Labels</Link>
                  <button type="button" onClick={exportCsv} className="h-10 px-4 rounded-lg border border-[#D1D5DB] text-xs font-bold">Export CSV</button>
                </div>
              </div>
            </>
          )}

          {tab === "analytics" && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="rounded-xl bg-white border border-[#E5E7EB] p-5 space-y-3">
                <h2 className="font-outfit font-bold text-base">Demo Business Data (Isolated 12M)</h2>
                <div className="space-y-1.5 text-xs">
                  <p className="flex justify-between"><span>Net Revenue</span><strong className="tabular-nums">{fmtInr(sampleMetrics.netRevenuePaise)}</strong></p>
                  <p className="flex justify-between"><span>Gross Profit</span><strong className="tabular-nums">{fmtInr(sampleMetrics.grossProfitPaise)} ({sampleMetrics.grossMarginPct}%)</strong></p>
                  <p className="flex justify-between"><span>Est. Net Profit</span><strong className="tabular-nums">{fmtInr(sampleMetrics.estimatedNetProfitPaise)}</strong></p>
                  <p className="flex justify-between"><span>AOV (paid orders)</span><strong className="tabular-nums">{fmtInr(sampleMetrics.aovPaise)}</strong></p>
                </div>
              </div>
              <div className="rounded-xl bg-white border border-[#E5E7EB] p-5 space-y-3">
                <h2 className="font-outfit font-bold text-base">Current Store Data (Your Session)</h2>
                <div className="space-y-1.5 text-xs">
                  <p className="flex justify-between"><span>Net Revenue</span><strong className="tabular-nums">{fmtInr(liveMetrics.netRevenuePaise)}</strong></p>
                  <p className="flex justify-between"><span>Online Orders</span><strong>{liveMetrics.onlineOrders}</strong></p>
                  <p className="flex justify-between"><span>POS Counter Bills</span><strong>{liveMetrics.offlineOrders}</strong></p>
                  <p className="flex justify-between"><span>Est. Net Profit</span><strong className="tabular-nums">{fmtInr(liveMetrics.estimatedNetProfitPaise)}</strong></p>
                </div>
              </div>
            </div>
          )}

          {tab === "reports" && (
            <div className="rounded-xl bg-white border border-[#E5E7EB] p-6 space-y-4">
              <h2 className="font-outfit font-bold text-lg">Reports & Exports</h2>
              <p className="text-xs text-[#525866]">Generate instant client-side downloads from browser IndexedDB without touching any server.</p>
              <div className="flex flex-wrap gap-3">
                <button type="button" onClick={exportCsv} className="h-10 px-4 rounded-lg bg-[#09090B] text-white text-xs font-bold inline-flex items-center gap-2"><FileSpreadsheet className="w-4 h-4" /> Download Inventory CSV</button>
                <button type="button" onClick={exportPdfReport} className="h-10 px-4 rounded-lg bg-[#D90429] text-white text-xs font-bold inline-flex items-center gap-2"><Download className="w-4 h-4" /> Download Executive PDF</button>
              </div>
            </div>
          )}

          {tab === "products" && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <input value={prodSearch} onChange={(e) => setProdSearch(e.target.value)} placeholder="Search products by title, code, or dept…" className="h-10 w-full sm:w-80 rounded-lg border border-[#D1D5DB] bg-white px-3 text-xs" />
                <button type="button" onClick={() => setTab("wizard")} className="h-10 px-4 rounded-lg bg-[#D90429] text-white text-xs font-bold">+ New Product (5-Step)</button>
              </div>
              <div className="rounded-xl bg-white border border-[#E5E7EB] overflow-x-auto">
                <table className="w-full text-xs text-left">
                  <thead className="bg-[#F9FAFB] border-b border-[#E5E7EB] text-[#525866] uppercase text-[10px]">
                    <tr><th className="p-3">Product</th><th className="p-3">Dept / Category</th><th className="p-3">Price</th><th className="p-3">Stock</th><th className="p-3">Status</th><th className="p-3 text-right">Actions</th></tr>
                  </thead>
                  <tbody className="divide-y divide-[#F3F4F6]">
                    {state.products
                      .filter((p) => !prodSearch.trim() || `${p.title} ${p.styleCode} ${p.department} ${p.category}`.toLowerCase().includes(prodSearch.toLowerCase()))
                      .slice(0, 60)
                      .map((p) => {
                        const qty = p.variants.reduce((a, b) => a + b.qtyAvailable, 0);
                        return (
                          <tr key={p.id} className="hover:bg-[#FAFAFA]">
                            <td className="p-3 flex items-center gap-2.5">
                              <img src={p.media[0]?.url || "/media/brand/skrivoo-logo-black.webp"} alt={p.title} className="w-9 h-11 rounded object-cover bg-[#F3F4F6]" />
                              <div>
                                <Link href={`/product/?slug=${encodeURIComponent(p.slug)}`} className="font-bold hover:text-[#D90429]">{p.title}</Link>
                                <p className="text-[10px] text-[#6B7280] font-mono">{p.styleCode}</p>
                              </div>
                            </td>
                            <td className="p-3">{p.department} · {p.category}</td>
                            <td className="p-3 font-bold tabular-nums">{fmtInr(p.pricePaise)}</td>
                            <td className="p-3 font-bold tabular-nums">{qty}</td>
                            <td className="p-3"><span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${p.status === "PUBLISHED" ? "bg-[#DCFCE7] text-[#166534]" : "bg-[#F3F4F6] text-[#374151]"}`}>{p.status}</span></td>
                            <td className="p-3 text-right space-x-1.5 whitespace-nowrap">
                              <button type="button" onClick={() => duplicateProduct(p.id)} title="Duplicate" className="p-1.5 rounded border hover:bg-[#F3F4F6]"><Copy className="w-3.5 h-3.5" /></button>
                              <button type="button" onClick={() => archiveProduct(p.id, p.status !== "ARCHIVED")} title="Archive/Restore" className="p-1.5 rounded border hover:bg-[#F3F4F6]"><Archive className="w-3.5 h-3.5" /></button>
                            </td>
                          </tr>
                        );
                      })}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {tab === "wizard" && (
            <div className="max-w-2xl rounded-2xl bg-white border border-[#E5E7EB] p-6 space-y-5">
              <div className="flex items-center justify-between">
                <h2 className="font-outfit font-bold text-xl">5-Step Product Wizard</h2>
                <span className="text-xs font-bold text-[#D90429]">Step {wStep} of 5</span>
              </div>
              <div className="grid grid-cols-5 gap-1.5">
                {[1, 2, 3, 4, 5].map((s) => <div key={s} className={`h-1.5 rounded-full ${s <= wStep ? "bg-[#D90429]" : "bg-[#E5E7EB]"}`} />)}
              </div>

              {wStep === 1 && (
                <div className="space-y-3 text-xs">
                  <label className="block space-y-1"><span className="font-bold">Product Title</span><input data-testid="wizard-title" value={wTitle} onChange={(e) => setWTitle(e.target.value)} placeholder="e.g., Tirupati Heavyweight Graphic Tee" className="w-full h-10 rounded-lg border border-[#D1D5DB] px-3 text-sm" /></label>
                  <div className="grid grid-cols-2 gap-3">
                    <label className="block space-y-1"><span className="font-bold">Department</span><select value={wDept} onChange={(e) => setWDept(e.target.value as DepartmentName)} className="w-full h-10 rounded-lg border border-[#D1D5DB] px-3 bg-white"><option>Men</option><option>Footwear</option><option>Accessories</option><option>Gym Wear</option></select></label>
                    <label className="block space-y-1"><span className="font-bold">Category</span><input value={wCat} onChange={(e) => setWCat(e.target.value)} className="w-full h-10 rounded-lg border border-[#D1D5DB] px-3" /></label>
                  </div>
                </div>
              )}
              {wStep === 2 && (
                <div className="space-y-3 text-xs">
                  <label className="block space-y-1"><span className="font-bold">Colour</span><input value={wColour} onChange={(e) => setWColour(e.target.value)} className="w-full h-10 rounded-lg border border-[#D1D5DB] px-3" /></label>
                  <label className="block space-y-1"><span className="font-bold">Sizes (comma separated)</span><input value={wSizes} onChange={(e) => setWSizes(e.target.value)} className="w-full h-10 rounded-lg border border-[#D1D5DB] px-3" /></label>
                  <label className="block space-y-1"><span className="font-bold">Opening Stock per Size</span><input type="number" min={1} value={wQty} onChange={(e) => setWQty(Number(e.target.value) || 1)} className="w-full h-10 rounded-lg border border-[#D1D5DB] px-3" /></label>
                </div>
              )}
              {wStep === 3 && (
                <div className="grid grid-cols-2 gap-3 text-xs">
                  <label className="block space-y-1"><span className="font-bold">Selling Price (₹)</span><input type="number" value={wPriceInr} onChange={(e) => setWPriceInr(Number(e.target.value) || 999)} className="w-full h-10 rounded-lg border border-[#D1D5DB] px-3" /></label>
                  <label className="block space-y-1"><span className="font-bold">Purchase / Mfg Cost (₹)</span><input type="number" value={wCostInr} onChange={(e) => setWCostInr(Number(e.target.value) || 400)} className="w-full h-10 rounded-lg border border-[#D1D5DB] px-3" /></label>
                  <label className="block space-y-1 col-span-2"><span className="font-bold">Sourcing Model</span><select value={wSourcing} onChange={(e) => setWSourcing(e.target.value as "own" | "external")} className="w-full h-10 rounded-lg border border-[#D1D5DB] px-3 bg-white"><option value="own">Own Manufacturing</option><option value="external">External Wholesale</option></select></label>
                </div>
              )}
              {wStep === 4 && (
                <div className="space-y-3 text-xs">
                  <label className="block space-y-1"><span className="font-bold">Product Photo URL</span><input value={wImg} onChange={(e) => setWImg(e.target.value)} className="w-full h-10 rounded-lg border border-[#D1D5DB] px-3 font-mono text-[11px]" /></label>
                  <img src={wImg} alt="Preview" className="w-28 aspect-[4/5] rounded-lg object-cover border" />
                </div>
              )}
              {wStep === 5 && (
                <div className="rounded-xl bg-[#F6F7F9] border border-[#E5E7EB] p-4 space-y-1.5 text-xs">
                  <p className="font-bold text-sm">{wTitle || "(Untitled)"}</p>
                  <p>{wDept} · {wCat} · {wColour}</p>
                  <p>Sizes: {wSizes} ({wQty} units each)</p>
                  <p>Price: <strong>₹{wPriceInr}</strong> · Cost: ₹{wCostInr} · Sourcing: {wSourcing === "own" ? "Own Manufacturing" : "External Wholesale"}</p>
                  <p className="text-[#16803C] font-semibold pt-1">Publishing adds it immediately to Storefront, Search, Inventory, POS & AI.</p>
                </div>
              )}

              <div className="flex justify-between pt-2">
                <button type="button" disabled={wStep === 1} onClick={() => setWStep((s) => s - 1)} className="h-10 px-4 rounded-lg border border-[#D1D5DB] text-xs font-bold disabled:opacity-40">Back</button>
                {wStep < 5 ? (
                  <button type="button" data-testid="wizard-next" onClick={() => setWStep((s) => s + 1)} className="h-10 px-5 rounded-lg bg-[#09090B] text-white text-xs font-bold">Next Step</button>
                ) : (
                  <button type="button" data-testid="wizard-publish" onClick={handleWizardSubmit} className="h-10 px-5 rounded-lg bg-[#16803C] text-white text-xs font-bold inline-flex items-center gap-1.5"><Check className="w-4 h-4" /> Publish Product</button>
                )}
              </div>
            </div>
          )}

          {tab === "categories" && (
            <div className="space-y-4">
              <div className="rounded-xl bg-white border border-[#E5E7EB] p-4 flex flex-wrap gap-2">
                <select value={newCatDept} onChange={(e) => setNewCatDept(e.target.value as DepartmentName)} className="h-9 rounded-lg border border-[#D1D5DB] px-2.5 text-xs bg-white"><option>Men</option><option>Footwear</option><option>Accessories</option><option>Gym Wear</option></select>
                <input value={newCatName} onChange={(e) => setNewCatName(e.target.value)} placeholder="New category name" className="h-9 rounded-lg border border-[#D1D5DB] px-3 text-xs" />
                <button type="button" onClick={() => { addCategory(newCatDept, newCatName); setNewCatName(""); }} className="h-9 px-4 rounded-lg bg-[#09090B] text-white text-xs font-bold">Add Category</button>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
                {state.categories.map((c, i) => (
                  <div key={`${c.department}-${c.name}-${i}`} className="rounded-xl bg-white border border-[#E5E7EB] p-3 text-xs">
                    <p className="text-[10px] font-bold uppercase text-[#D90429]">{c.department}</p>
                    <p className="font-bold mt-0.5">{c.name}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {tab === "inventory" && (
            <div className="space-y-4">
              <input value={invSearch} onChange={(e) => setInvSearch(e.target.value)} placeholder="Filter SKU, barcode, or product…" className="h-10 w-full sm:w-80 rounded-lg border border-[#D1D5DB] bg-white px-3 text-xs" />
              <div className="rounded-xl bg-white border border-[#E5E7EB] overflow-x-auto">
                <table className="w-full text-xs text-left">
                  <thead className="bg-[#F9FAFB] border-b border-[#E5E7EB] text-[#525866] uppercase text-[10px]">
                    <tr><th className="p-3">SKU</th><th className="p-3">Product</th><th className="p-3">Variant</th><th className="p-3">Barcode</th><th className="p-3">Stock</th><th className="p-3 text-right">Quick Adjust</th></tr>
                  </thead>
                  <tbody className="divide-y divide-[#F3F4F6]">
                    {state.products
                      .flatMap((p) => p.variants.map((v) => ({ p, v })))
                      .filter(({ p, v }) => !invSearch.trim() || `${p.title} ${v.sku} ${v.barcode}`.toLowerCase().includes(invSearch.toLowerCase()))
                      .slice(0, 60)
                      .map(({ p, v }) => (
                        <tr key={v.id}>
                          <td className="p-3 font-mono font-semibold">{v.sku}</td>
                          <td className="p-3 font-semibold">{p.title}</td>
                          <td className="p-3">{v.colour} · {v.size}</td>
                          <td className="p-3 font-mono text-[#6B7280]">{v.barcode}</td>
                          <td className={`p-3 font-extrabold tabular-nums ${v.qtyAvailable === 0 ? "text-[#B91C1C]" : v.qtyAvailable <= 2 ? "text-[#B45309]" : "text-[#16803C]"}`}>{v.qtyAvailable}</td>
                          <td className="p-3 text-right space-x-1 whitespace-nowrap">
                            <button type="button" onClick={() => adjustStock({ variantId: v.id, delta: 5, type: "RECEIVE", reason: "Quick +5 receive" })} className="px-2 py-1 rounded bg-[#DCFCE7] text-[#166534] font-bold">+5</button>
                            <button type="button" onClick={() => adjustStock({ variantId: v.id, delta: 1, type: "ADJUST", reason: "Manual +1" })} className="px-2 py-1 rounded border font-bold">+1</button>
                            <button type="button" disabled={v.qtyAvailable <= 0} onClick={() => adjustStock({ variantId: v.id, delta: -1, type: "ADJUST", reason: "Manual -1" })} className="px-2 py-1 rounded border font-bold disabled:opacity-40">−1</button>
                          </td>
                        </tr>
                      ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {tab === "receiving" && (
            <div className="max-w-xl rounded-xl bg-white border border-[#E5E7EB] p-5 space-y-3">
              <h2 className="font-outfit font-bold text-base">Bulk CSV Stock Receiving</h2>
              <p className="text-xs text-[#525866]">Enter one <code>SKU,quantity</code> per line to add stock atomically to Tirupati Flagship.</p>
              <textarea value={csvText} onChange={(e) => setCsvText(e.target.value)} rows={6} className="w-full rounded-lg border border-[#D1D5DB] p-3 font-mono text-xs" />
              <button type="button" onClick={applyCsvReceive} className="h-10 px-4 rounded-lg bg-[#16803C] text-white text-xs font-bold">Commit Stock Receive</button>
            </div>
          )}

          {tab === "orders" && (
            <div className="rounded-xl bg-white border border-[#E5E7EB] overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead className="bg-[#F9FAFB] border-b border-[#E5E7EB] text-[#525866] uppercase text-[10px]">
                  <tr><th className="p-3">Order</th><th className="p-3">Channel</th><th className="p-3">Customer</th><th className="p-3">Total</th><th className="p-3">Status</th><th className="p-3 text-right">Action</th></tr>
                </thead>
                <tbody className="divide-y divide-[#F3F4F6]">
                  {state.orders.length === 0 ? (
                    <tr><td colSpan={6} className="p-8 text-center text-[#525866]">No session orders yet. Complete a checkout or POS sale to manage orders here.</td></tr>
                  ) : state.orders.map((o) => (
                    <tr key={o.id}>
                      <td className="p-3 font-mono font-bold">{o.orderNumber}</td>
                      <td className="p-3">{o.channel === "ONLINE" ? "Online" : "Tirupati POS"}</td>
                      <td className="p-3">{o.customerName} ({o.customerCity})</td>
                      <td className="p-3 font-bold tabular-nums">{fmtInr(o.totalPaise)}</td>
                      <td className="p-3 font-semibold">{o.status}</td>
                      <td className="p-3 text-right space-x-1 whitespace-nowrap">
                        <button type="button" onClick={() => setOrderStatus(o.id, "PACKED")} className="px-2 py-1 rounded border font-semibold">Pack</button>
                        <button type="button" onClick={() => setOrderStatus(o.id, "DISPATCHED")} className="px-2 py-1 rounded border font-semibold">Ship</button>
                        <button type="button" onClick={() => setOrderStatus(o.id, "DELIVERED")} className="px-2 py-1 rounded bg-[#DCFCE7] text-[#166534] font-semibold">Deliver</button>
                        <button type="button" onClick={() => setOrderStatus(o.id, "REFUNDED")} className="px-2 py-1 rounded bg-[#FEE2E2] text-[#991B1B] font-semibold">Refund</button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {tab === "expenses" && (
            <div className="space-y-4">
              <div className="rounded-xl bg-white border border-[#E5E7EB] p-4 flex flex-wrap gap-2">
                <input value={expName} onChange={(e) => setExpName(e.target.value)} placeholder="Expense description" className="h-9 flex-1 min-w-[180px] rounded-lg border border-[#D1D5DB] px-3 text-xs" />
                <select value={expCat} onChange={(e) => setExpCat(e.target.value)} className="h-9 rounded-lg border border-[#D1D5DB] px-2.5 text-xs bg-white"><option>Marketing</option><option>Electricity</option><option>Rent</option><option>Staff Salary</option><option>Packaging</option></select>
                <input type="number" min={1} value={expAmtInr} onChange={(e) => setExpAmtInr(Number(e.target.value) || 0)} className="h-9 w-28 rounded-lg border border-[#D1D5DB] px-3 text-xs" />
                <button type="button" onClick={() => { if (expName.trim()) { addExpense({ name: expName.trim(), category: expCat, amountPaise: expAmtInr * 100, expenseDate: new Date().toISOString().slice(0, 10), paymentMethod: "UPI_BUSINESS", frequency: "ONE_TIME", isStockExpenditure: false }); setExpName(""); } }} className="h-9 px-4 rounded-lg bg-[#09090B] text-white text-xs font-bold">Record Expense</button>
              </div>
              <div className="rounded-xl bg-white border border-[#E5E7EB] p-4 space-y-2 text-xs">
                {state.expenses.map((e) => (
                  <div key={e.id} className="flex justify-between border-b border-[#F3F4F6] pb-1.5">
                    <span><strong>{e.name}</strong> · {e.category} · {e.expenseDate}</span>
                    <span className="font-bold tabular-nums">{fmtInr(e.amountPaise)}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {tab === "customers" && (
            <div className="rounded-xl bg-white border border-[#E5E7EB] overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead className="bg-[#F9FAFB] border-b border-[#E5E7EB] text-[#525866] uppercase text-[10px]">
                  <tr><th className="p-3">Customer</th><th className="p-3">City</th><th className="p-3">Segment</th><th className="p-3">Loyalty Points</th><th className="p-3">WhatsApp Opt-In</th></tr>
                </thead>
                <tbody className="divide-y divide-[#F3F4F6]">
                  {state.customers.map((c) => (
                    <tr key={c.id}>
                      <td className="p-3 font-bold">{c.name}</td>
                      <td className="p-3">{c.city}</td>
                      <td className="p-3">{c.segment}</td>
                      <td className="p-3 font-bold tabular-nums">{c.loyaltyPoints} pts</td>
                      <td className="p-3">{c.optIn ? <span className="text-[#16803C] font-bold">Opted In</span> : <span className="text-[#B91C1C] font-bold">STOP</span>}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {tab === "marketing" && (
            <div className="space-y-4">
              <div className="rounded-xl bg-white border border-[#E5E7EB] p-5 space-y-3">
                <h2 className="font-outfit font-bold text-base">Launch Simulated WhatsApp Campaign</h2>
                <div className="flex flex-wrap gap-2">
                  <input value={cmpName} onChange={(e) => setCmpName(e.target.value)} className="flex-1 min-w-[240px] h-10 rounded-lg border border-[#D1D5DB] px-3 text-xs" />
                  <button type="button" onClick={() => launchCampaign(cmpName, "Opted-in Customers")} className="h-10 px-4 rounded-lg bg-[#16803C] text-white text-xs font-bold">Send to Opted-In</button>
                  <button type="button" onClick={triggerAbandonedCartReminder} className="h-10 px-4 rounded-lg bg-[#FEF3C7] text-[#92400E] border border-[#FDE68A] text-xs font-bold">Trigger Abandoned Cart Sim</button>
                </div>
                <p className="text-[11px] text-[#525866]">Opted-out customers (STOP) are automatically excluded.</p>
              </div>
              <div className="rounded-xl bg-white border border-[#E5E7EB] p-4 space-y-2 text-xs">
                <h3 className="font-bold">Sent Campaigns ({state.campaigns.length})</h3>
                {state.campaigns.map((c) => (
                  <div key={c.id} className="flex justify-between border-b border-[#F3F4F6] pb-1.5">
                    <span><strong>{c.name}</strong> · {c.channel}</span>
                    <span className="font-bold">{c.sentCount} recipient(s)</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {tab === "staff" && (
            <div className="rounded-xl bg-white border border-[#E5E7EB] p-4 space-y-2 text-xs">
              <h2 className="font-outfit font-bold text-base mb-2">Staff Activity Audit Trail</h2>
              {state.staffActivity.map((a) => (
                <div key={a.id} className="flex justify-between border-b border-[#F3F4F6] pb-1.5">
                  <span><strong>{a.actor}</strong> ({a.role}) — {a.action}</span>
                  <span className="text-[#6B7280]">{new Date(a.createdAt).toLocaleTimeString("en-IN", { timeZone: "Asia/Kolkata" })} IST</span>
                </div>
              ))}
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
