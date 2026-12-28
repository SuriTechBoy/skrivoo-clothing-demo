"use client";

import React, { Suspense, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";
import {
  Archive, Barcode, Bell, Boxes, Check, Copy, CreditCard, Download, Factory,
  FileSpreadsheet, Image as ImageIcon, LayoutDashboard, Megaphone, Menu, Package,
  Pencil, Plus, RefreshCw, RotateCcw, ShoppingCart, Sparkles, Store, Tag,
  TrendingUp, Truck, UserCog, Users, X,
} from "lucide-react";
import { useDemo } from "@/components/DemoProvider";
import { computeCeoMetrics } from "@/lib/demo-db/analytics";
import { previewCsvStockReceive } from "@/lib/demo-db/engine";
import { RUNWAY_THEMES } from "@/data/hero-runway-themes";
import type { DemoProduct, DepartmentName } from "@/lib/demo-db/schema";

type AdminTab =
  | "overview" | "analytics" | "reports" | "products" | "wizard" | "categories"
  | "inventory" | "receiving" | "suppliers" | "orders" | "expenses" | "vyapar"
  | "staff" | "customers" | "marketing" | "notifications" | "manufacturing"
  | "wholesale" | "employees" | "hero_cms";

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
      { id: "suppliers", label: "Suppliers", icon: Truck },
    ],
  },
  {
    title: "Sales & Operations",
    items: [
      { id: "orders", label: "Orders & Returns", icon: ShoppingCart },
      { id: "expenses", label: "Expenses & Profit", icon: TrendingUp },
      { id: "vyapar", label: "Vyapar (Sim)", icon: RefreshCw },
      { id: "staff", label: "Staff Activity", icon: Users },
    ],
  },
  {
    title: "Customers & Growth",
    items: [
      { id: "customers", label: "Customers & Loyalty", icon: Users },
      { id: "marketing", label: "Campaigns & Cart Sim", icon: Megaphone },
      { id: "notifications", label: "Notifications", icon: Bell },
    ],
  },
  {
    title: "Business Management",
    items: [
      { id: "manufacturing", label: "Manufacturing", icon: Factory },
      { id: "wholesale", label: "Wholesale", icon: CreditCard },
      { id: "employees", label: "Employees", icon: UserCog },
      { id: "hero_cms", label: "Hero CMS", icon: ImageIcon },
    ],
  },
];

const VALID_TABS = new Set<AdminTab>(GROUPS.flatMap((g) => g.items.map((i) => i.id)));
const fmtInr = (paise: number) => `₹${Math.round(paise / 100).toLocaleString("en-IN")}`;

function AdminDashboardInner() {
  const searchParams = useSearchParams();
  const {
    state, ready, createProduct, updateProduct, duplicateProduct, archiveProduct, addCategory,
    adjustStock, batchReceiveStock, setOrderStatus, addExpense, launchCampaign, triggerAbandonedCartReminder,
    markNotificationsRead, clearNotifications, saveSupplier, addVyaparSync, toggleEmployee,
    saveHeroOverride, resetHeroOverrides, resetAllDemoData, toast,
  } = useDemo();

  const [tab, setTab] = useState<AdminTab>("overview");
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [prodSearch, setProdSearch] = useState("");
  const [invSearch, setInvSearch] = useState("");

  useEffect(() => {
    const q = searchParams.get("tab") as AdminTab | null;
    if (q && VALID_TABS.has(q)) {
      queueMicrotask(() => setTab(q));
    }
  }, [searchParams]);

  // Edit Product modal (BUG-004)
  const [editingProd, setEditingProd] = useState<DemoProduct | null>(null);
  const [editPriceInr, setEditPriceInr] = useState(0);
  const [editCostInr, setEditCostInr] = useState(0);
  const [editMrpInr, setEditMrpInr] = useState(0);
  const [editImgUrl, setEditImgUrl] = useState("");

  // 5-Step Wizard state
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

  // Restored module forms
  const [newCatDept, setNewCatDept] = useState<DepartmentName>("Men");
  const [newCatName, setNewCatName] = useState("");
  const [expName, setExpName] = useState("");
  const [expCat, setExpCat] = useState("Marketing");
  const [expAmtInr, setExpAmtInr] = useState(2500);
  const [cmpName, setCmpName] = useState("Weekend Tirupati Drop — Flat 10% OFF");
  // BUG-005: Real numeric SKU format matching demo-seed.json!
  const [csvText, setCsvText] = useState("DEMO-001-03,5\nDEMO-002-02,4");
  const [supName, setSupName] = useState("");
  const [supCity, setSupCity] = useState("Tirupur");
  const [supCats, setSupCats] = useState("Shirts, Tees");
  const [vyaparCsv, setVyaparCsv] = useState("InvoiceNo,SKU,Qty,AmountINR\nVYP-101,DEMO-001-03,1,1199\nVYP-102,DEMO-002-02,2,2998");
  const [heroPick, setHeroPick] = useState(RUNWAY_THEMES[0]!.id);
  const [heroHeadline, setHeroHeadline] = useState("");
  const [heroTitle, setHeroTitle] = useState("");

  // Mfg cost calculator state
  const [mfgRaw, setMfgRaw] = useState(280);
  const [mfgStitch, setMfgStitch] = useState(110);
  const [mfgPrint, setMfgPrint] = useState(65);
  const [mfgPack, setMfgPack] = useState(35);
  const [mfgOther, setMfgOther] = useState(25);
  const [mfgSell, setMfgSell] = useState(1199);

  const sampleMetrics = useMemo(() => (state ? computeCeoMetrics(state, "SAMPLE_12M", "all") : null), [state]);
  const liveMetrics = useMemo(() => (state ? computeCeoMetrics(state, "LIVE_LOCAL", "all") : null), [state]);

  const openEdit = (p: DemoProduct) => {
    setEditingProd(JSON.parse(JSON.stringify(p)));
    setEditPriceInr(Math.round(p.pricePaise / 100));
    setEditCostInr(Math.round(p.costPaise / 100));
    setEditMrpInr(p.compareAtPaise ? Math.round(p.compareAtPaise / 100) : 0);
    setEditImgUrl(p.media[0]?.url || "");
  };

  const commitEdit = () => {
    if (!editingProd) return;
    const nextMedia = editImgUrl.trim()
      ? [{ id: editingProd.media[0]?.id || `m_${Date.now()}`, colour: editingProd.variants[0]?.colour || "Black", url: editImgUrl.trim(), sortOrder: 0 }, ...editingProd.media.slice(1)]
      : editingProd.media;
    const updated: DemoProduct = {
      ...editingProd,
      pricePaise: Math.max(100, Math.round(editPriceInr * 100)),
      costPaise: Math.max(50, Math.round(editCostInr * 100)),
      compareAtPaise: editMrpInr > 0 ? Math.round(editMrpInr * 100) : null,
      media: nextMedia,
      photoVerified: nextMedia.length > 0 && !/logo|placeholder/i.test(nextMedia[0]?.url || ""),
    };
    updateProduct(updated);
    setEditingProd(null);
  };

  const handleWizardSubmit = () => {
    if (!wTitle.trim()) { toast("Enter a product title in Step 1.", "err"); setWStep(1); return; }
    const stamp = Date.now().toString(36).slice(-4).toUpperCase();
    const styleCode = `NEW-${stamp}`;
    const slug = `${wTitle.toLowerCase().replace(/[^a-z0-9]+/g, "-")}-${stamp.toLowerCase()}`;
    const sizes = wSizes.split(",").map((s) => s.trim().toUpperCase()).filter(Boolean);
    const prod: DemoProduct = {
      id: `prod_${Date.now()}`,
      styleCode, slug, title: wTitle.trim(),
      description: `Client-demo created ${wDept} ${wCat} — live across storefront, inventory, POS, search & AI.`,
      department: wDept, alsoInDepartment: null, category: wCat.trim() || "Casual Shirt",
      fit: "Relaxed", fabric: "Premium Cotton Blend", sourcing: wSourcing,
      pricePaise: Math.max(100, wPriceInr) * 100,
      compareAtPaise: Math.round(wPriceInr * 1.25) * 100,
      costPaise: Math.max(50, wCostInr) * 100,
      status: "PUBLISHED", isNewArrival: true, isBestseller: false, isShivaEdit: false,
      photoVerified: Boolean(wImg.trim()),
      media: wImg.trim() ? [{ id: `m_${Date.now()}`, colour: wColour, url: wImg.trim(), sortOrder: 0 }] : [],
      variants: sizes.map((sz, idx) => ({
        id: `var_${Date.now()}_${idx}`,
        sku: `${styleCode}-${String(idx + 1).padStart(2, "0")}`,
        colour: wColour, size: sz,
        barcode: `89088${String(Date.now()).slice(-6)}${idx}`,
        qtyAvailable: Math.max(0, wQty), qtyReserved: 0, reorderPoint: 2,
      })),
      createdAt: new Date().toISOString(),
    };
    createProduct(prod);
    setWTitle(""); setWStep(1); setTab("products");
  };

  const csvPreview = useMemo(() => (state ? previewCsvStockReceive(state, csvText) : null), [state, csvText]);
  const [csvFeedback, setCsvFeedback] = useState<{ text: string; tone: "ok" | "err" } | null>(null);

  const applyCsvReceive = () => {
    if (!state) return;
    const res = batchReceiveStock(csvText, { actor: "Admin Demo" });
    if (res.ok) {
      setCsvFeedback({ text: `Atomic batch committed: ${res.updatedCount} SKU(s), +${res.totalUnitsAdded} units added.`, tone: "ok" });
    } else {
      setCsvFeedback({ text: res.error || "Batch rejected without partial writes.", tone: "err" });
    }
  };

  const handleCsvFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      setCsvText(String(reader.result || ""));
      setCsvFeedback(null);
    };
    reader.readAsText(file);
    e.target.value = "";
  };

  const downloadCsvTemplate = () => {
    const content = "SKU,Quantity,UnitCostINR\nDEMO-001-03,5,\nDEMO-002-02,4,\n";
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([content], { type: "text/csv;charset=utf-8;" }));
    a.download = "skrivoo-stock-receive-template.csv";
    a.click();
  };

  const exportCsv = () => {
    if (!state) return;
    const header = "StyleCode,Title,Department,Category,SKU,Colour,Size,Stock,PriceINR\n";
    const rows = state.products.flatMap((p) =>
      p.variants.map((v) => `${p.styleCode},"${p.title.replace(/"/g, '""')}",${p.department},${p.category},${v.sku},${v.colour},${v.size},${v.qtyAvailable},${Math.round(p.pricePaise / 100)}`)
    );
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([header + rows.join("\n")], { type: "text/csv;charset=utf-8;" }));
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

  const runVyaparImport = () => {
    if (!state) return;
    const lines = vyaparCsv.split(/\r?\n/).slice(1).map((l) => l.trim()).filter(Boolean);
    let ok = 0; let err = 0;
    for (const ln of lines) {
      const cols = ln.split(",");
      const sku = (cols[1] || "").trim().toLowerCase();
      const found = state.products.some((p) => p.variants.some((v) => v.sku.toLowerCase() === sku));
      if (found) ok += 1; else err += 1;
    }
    addVyaparSync({
      fileName: "vyapar-simulated-upload.csv",
      rowsProcessed: ok,
      errorsCount: err,
      status: err === 0 ? "SUCCESS" : ok > 0 ? "PARTIAL" : "ERROR",
      summary: `Validated ${lines.length} row(s): ${ok} SKU matches, ${err} unmatched.`,
    });
  };

  if (!ready || !state || !sampleMetrics || !liveMetrics) {
    return <div className="py-24 text-center text-sm text-[#525866]">Initializing SKRIVOO Admin Console…</div>;
  }

  const mfgUnitCost = mfgRaw + mfgStitch + mfgPrint + mfgPack + mfgOther;
  const mfgMarginPct = mfgSell > 0 ? (((mfgSell - mfgUnitCost) / mfgSell) * 100).toFixed(1) : "0.0";
  const ownerNotifs = state.notifications.filter((n) => n.audience === "OWNER");

  return (
    <div className="min-h-[85vh] bg-[#F6F7F9] text-[#111318] flex">
      {/* Sidebar */}
      <aside className={`fixed lg:sticky top-0 left-0 z-40 h-screen w-[252px] bg-white border-r border-[#E5E7EB] flex flex-col transition-transform ${sidebarOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0"}`}>
        <div className="h-[64px] px-4 border-b border-[#E5E7EB] flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2">
            <img src="/media/brand/skrivoo-logo-black.webp" alt="SKRIVOO" className="h-7 w-auto object-contain" />
            <span className="text-[10px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded bg-[#FEE2E2] text-[#D90429]">Admin</span>
          </Link>
          <button type="button" onClick={() => setSidebarOpen(false)} className="lg:hidden p-1"><X className="w-5 h-5" /></button>
        </div>
        <nav className="flex-1 overflow-y-auto sk-no-scrollbar p-3 space-y-4">
          {GROUPS.map((g) => (
            <div key={g.title} className="space-y-1">
              <p className="px-2.5 text-[10px] font-bold uppercase tracking-[0.14em] text-[#9CA3AF]">{g.title}</p>
              {g.items.map((it) => (
                <button key={it.id} type="button" onClick={() => { setTab(it.id); setSidebarOpen(false); }} className={`w-full h-9 px-2.5 rounded-lg text-[12.5px] font-semibold flex items-center gap-2.5 transition-colors ${tab === it.id ? "bg-[#09090B] text-white" : "text-[#374151] hover:bg-[#F3F4F6]"}`}>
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
          <button type="button" onClick={() => void resetAllDemoData()} className="w-full h-9 rounded-lg border border-[#FCA5A5] text-[#B91C1C] text-xs font-bold inline-flex items-center justify-center gap-1.5 hover:bg-[#FEE2E2]"><RotateCcw className="w-3.5 h-3.5" /> Reset Demo Data</button>
          <p className="text-[10px] text-center text-[#6B7280]">Tirupati Flagship · Client Demo</p>
        </div>
      </aside>

      {/* Main Content */}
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

        <div className="p-4 md:p-6 space-y-6 flex-1 overflow-x-hidden">
          {tab === "overview" && (
            <>
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                {[
                  { label: "Total Styles", val: String(state.products.length), sub: `${state.products.filter((p) => p.photoVerified).length} photo-verified` },
                  { label: "Available Stock", val: `${sampleMetrics.inventoryUnits} units`, sub: `${sampleMetrics.lowStockSkus} low · ${sampleMetrics.outOfStockSkus} out` },
                  { label: "Current Store Sales", val: fmtInr(liveMetrics.netRevenuePaise), sub: `${liveMetrics.activePaidOrders} browser session order(s)` },
                  { label: "Demo Business Sales", val: fmtInr(sampleMetrics.netRevenuePaise), sub: `${sampleMetrics.activePaidOrders} synthetic 12M orders` },
                ].map((k) => <div key={k.label} className="rounded-xl bg-white border border-[#E5E7EB] p-4 space-y-1"><p className="text-[11px] font-semibold uppercase tracking-wider text-[#525866]">{k.label}</p><p className="font-outfit font-extrabold text-2xl tabular-nums">{k.val}</p><p className="text-[11px] text-[#6B7280]">{k.sub}</p></div>)}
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
              <div className="rounded-xl bg-white border border-[#E5E7EB] p-5 space-y-2 text-xs">
                <h2 className="font-outfit font-bold text-base">Demo Business Data (Isolated 12M)</h2>
                <p className="flex justify-between"><span>Net Revenue</span><strong>{fmtInr(sampleMetrics.netRevenuePaise)}</strong></p>
                <p className="flex justify-between"><span>Gross Profit</span><strong>{fmtInr(sampleMetrics.grossProfitPaise)} ({sampleMetrics.grossMarginPct}%)</strong></p>
                <p className="flex justify-between"><span>Est. Net Profit</span><strong>{fmtInr(sampleMetrics.estimatedNetProfitPaise)}</strong></p>
              </div>
              <div className="rounded-xl bg-white border border-[#E5E7EB] p-5 space-y-2 text-xs">
                <h2 className="font-outfit font-bold text-base">Current Store Data (Your Session)</h2>
                <p className="flex justify-between"><span>Net Revenue</span><strong>{fmtInr(liveMetrics.netRevenuePaise)}</strong></p>
                <p className="flex justify-between"><span>Online Orders</span><strong>{liveMetrics.onlineOrders}</strong></p>
                <p className="flex justify-between"><span>POS Counter Bills</span><strong>{liveMetrics.offlineOrders}</strong></p>
              </div>
            </div>
          )}

          {tab === "reports" && (
            <div className="rounded-xl bg-white border border-[#E5E7EB] p-6 space-y-4">
              <h2 className="font-outfit font-bold text-lg">Reports &amp; Exports</h2>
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
                      .slice(0, 80)
                      .map((p) => {
                        const qty = p.variants.reduce((a, b) => a + b.qtyAvailable, 0);
                        const hasRealImg = p.photoVerified && p.media[0]?.url && !/skrivoo-logo/i.test(p.media[0].url);
                        return (
                          <tr key={p.id} className="hover:bg-[#FAFAFA]">
                            <td className="p-3">
                              <div className="flex items-center gap-2.5">
                                {hasRealImg ? (
                                  <img src={p.media[0]!.url} alt={p.title} className="w-9 h-11 rounded object-cover bg-[#F3F4F6] shrink-0" />
                                ) : (
                                  <div className="w-9 h-11 rounded border border-dashed border-[#CBD5E1] bg-[#F1F5F9] flex items-center justify-center text-[7px] text-center leading-tight text-[#64748B] font-semibold p-0.5 shrink-0">
                                    Photo Pending
                                  </div>
                                )}
                                <div>
                                  <Link href={`/product/?slug=${encodeURIComponent(p.slug)}`} className="font-bold hover:text-[#D90429]">{p.title}</Link>
                                  <p className="text-[10px] text-[#6B7280] font-mono">{p.styleCode} {!hasRealImg && <span className="text-[#B45309] font-sans">· Product photo pending</span>}</p>
                                </div>
                              </div>
                            </td>
                            <td className="p-3">{p.department} · {p.category}</td>
                            <td className="p-3 font-bold tabular-nums">{fmtInr(p.pricePaise)}</td>
                            <td className="p-3 font-bold tabular-nums">{qty}</td>
                            <td className="p-3"><span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${p.status === "PUBLISHED" ? "bg-[#DCFCE7] text-[#166534]" : "bg-[#F3F4F6] text-[#374151]"}`}>{p.status}</span></td>
                            <td className="p-3 text-right space-x-1.5 whitespace-nowrap">
                              <button type="button" data-testid={`edit-prod-${p.styleCode}`} onClick={() => openEdit(p)} title="Edit Product" className="p-1.5 rounded border hover:bg-[#09090B] hover:text-white"><Pencil className="w-3.5 h-3.5" /></button>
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
              <div className="flex items-center justify-between"><h2 className="font-outfit font-bold text-xl">5-Step Product Wizard</h2><span className="text-xs font-bold text-[#D90429]">Step {wStep} of 5</span></div>
              <div className="grid grid-cols-5 gap-1.5">{[1, 2, 3, 4, 5].map((s) => <div key={s} className={`h-1.5 rounded-full ${s <= wStep ? "bg-[#D90429]" : "bg-[#E5E7EB]"}`} />)}</div>
              {wStep === 1 && (<div className="space-y-3 text-xs"><label className="block space-y-1"><span className="font-bold">Product Title</span><input data-testid="wizard-title" value={wTitle} onChange={(e) => setWTitle(e.target.value)} placeholder="e.g., Tirupati Heavyweight Graphic Tee" className="w-full h-10 rounded-lg border border-[#D1D5DB] px-3 text-sm" /></label><div className="grid grid-cols-2 gap-3"><label className="block space-y-1"><span className="font-bold">Department</span><select value={wDept} onChange={(e) => setWDept(e.target.value as DepartmentName)} className="w-full h-10 rounded-lg border border-[#D1D5DB] px-3 bg-white"><option>Men</option><option>Footwear</option><option>Accessories</option><option>Gym Wear</option></select></label><label className="block space-y-1"><span className="font-bold">Category</span><input value={wCat} onChange={(e) => setWCat(e.target.value)} className="w-full h-10 rounded-lg border border-[#D1D5DB] px-3" /></label></div></div>)}
              {wStep === 2 && (<div className="space-y-3 text-xs"><label className="block space-y-1"><span className="font-bold">Colour</span><input value={wColour} onChange={(e) => setWColour(e.target.value)} className="w-full h-10 rounded-lg border border-[#D1D5DB] px-3" /></label><label className="block space-y-1"><span className="font-bold">Sizes</span><input value={wSizes} onChange={(e) => setWSizes(e.target.value)} className="w-full h-10 rounded-lg border border-[#D1D5DB] px-3" /></label><label className="block space-y-1"><span className="font-bold">Opening Stock per Size</span><input type="number" min={1} value={wQty} onChange={(e) => setWQty(Number(e.target.value) || 1)} className="w-full h-10 rounded-lg border border-[#D1D5DB] px-3" /></label></div>)}
              {wStep === 3 && (<div className="grid grid-cols-2 gap-3 text-xs"><label className="block space-y-1"><span className="font-bold">Selling Price (₹)</span><input type="number" value={wPriceInr} onChange={(e) => setWPriceInr(Number(e.target.value) || 999)} className="w-full h-10 rounded-lg border border-[#D1D5DB] px-3" /></label><label className="block space-y-1"><span className="font-bold">Cost (₹)</span><input type="number" value={wCostInr} onChange={(e) => setWCostInr(Number(e.target.value) || 400)} className="w-full h-10 rounded-lg border border-[#D1D5DB] px-3" /></label><label className="block space-y-1 col-span-2"><span className="font-bold">Sourcing</span><select value={wSourcing} onChange={(e) => setWSourcing(e.target.value as "own" | "external")} className="w-full h-10 rounded-lg border border-[#D1D5DB] px-3 bg-white"><option value="own">Own Manufacturing</option><option value="external">External Wholesale</option></select></label></div>)}
              {wStep === 4 && (<div className="space-y-3 text-xs"><label className="block space-y-1"><span className="font-bold">Product Photo URL</span><input value={wImg} onChange={(e) => setWImg(e.target.value)} className="w-full h-10 rounded-lg border border-[#D1D5DB] px-3 font-mono text-[11px]" /></label>{wImg && <img src={wImg} alt="Preview" className="w-28 aspect-[4/5] rounded-lg object-cover border" />}</div>)}
              {wStep === 5 && (<div className="rounded-xl bg-[#F6F7F9] border border-[#E5E7EB] p-4 space-y-1.5 text-xs"><p className="font-bold text-sm">{wTitle || "(Untitled)"}</p><p>{wDept} · {wCat} · {wColour} · Sizes: {wSizes}</p><p>Price: <strong>₹{wPriceInr}</strong> · Cost: ₹{wCostInr}</p></div>)}
              <div className="flex justify-between pt-2">
                <button type="button" disabled={wStep === 1} onClick={() => setWStep((s) => s - 1)} className="h-10 px-4 rounded-lg border border-[#D1D5DB] text-xs font-bold disabled:opacity-40">Back</button>
                {wStep < 5 ? <button type="button" data-testid="wizard-next" onClick={() => setWStep((s) => s + 1)} className="h-10 px-5 rounded-lg bg-[#09090B] text-white text-xs font-bold">Next Step</button> : <button type="button" data-testid="wizard-publish" onClick={handleWizardSubmit} className="h-10 px-5 rounded-lg bg-[#16803C] text-white text-xs font-bold inline-flex items-center gap-1.5"><Check className="w-4 h-4" /> Publish Product</button>}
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
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">{state.categories.map((c, i) => <div key={`${c.department}-${c.name}-${i}`} className="rounded-xl bg-white border border-[#E5E7EB] p-3 text-xs"><p className="text-[10px] font-bold uppercase text-[#D90429]">{c.department}</p><p className="font-bold mt-0.5">{c.name}</p></div>)}</div>
            </div>
          )}

          {tab === "inventory" && (
            <div className="space-y-4">
              <input value={invSearch} onChange={(e) => setInvSearch(e.target.value)} placeholder="Filter SKU (e.g. DEMO-001-03), barcode, or product…" className="h-10 w-full sm:w-96 rounded-lg border border-[#D1D5DB] bg-white px-3 text-xs" />
              <div className="rounded-xl bg-white border border-[#E5E7EB] overflow-x-auto">
                <table className="w-full text-xs text-left">
                  <thead className="bg-[#F9FAFB] border-b border-[#E5E7EB] text-[#525866] uppercase text-[10px]">
                    <tr><th className="p-3">SKU</th><th className="p-3">Product</th><th className="p-3">Colour · Size</th><th className="p-3">Barcode</th><th className="p-3">Stock</th><th className="p-3 text-right">Quick Adjust</th></tr>
                  </thead>
                  <tbody className="divide-y divide-[#F3F4F6]">
                    {state.products.flatMap((p) => p.variants.map((v) => ({ p, v }))).filter(({ p, v }) => !invSearch.trim() || `${p.title} ${v.sku} ${v.barcode}`.toLowerCase().includes(invSearch.toLowerCase())).slice(0, 60).map(({ p, v }) => (
                      <tr key={v.id}>
                        <td className="p-3 font-mono font-semibold"><button type="button" onClick={() => { navigator.clipboard?.writeText(v.sku).catch(() => {}); toast(`Copied ${v.sku}`); }} className="hover:text-[#D90429] inline-flex items-center gap-1">{v.sku} <Copy className="w-3 h-3 opacity-50" /></button></td>
                        <td className="p-3 font-semibold">{p.title}</td>
                        <td className="p-3">{v.colour} · <strong>{v.size}</strong></td>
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
            <div className="space-y-4">
              <div className="max-w-2xl rounded-xl bg-white border border-[#E5E7EB] p-5 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="font-outfit font-bold text-base">Atomic Bulk CSV Stock Receiving</h2>
                  <div className="flex items-center gap-3">
                    <label className="text-xs font-bold text-[#09090B] border border-[#D1D5DB] rounded-md px-2.5 py-1 cursor-pointer hover:bg-[#F3F4F6]">
                      Upload CSV
                      <input type="file" accept=".csv,text/csv" onChange={handleCsvFileUpload} className="hidden" />
                    </label>
                    <button type="button" onClick={downloadCsvTemplate} className="text-xs font-bold text-[#D90429] hover:underline">Download Valid Template</button>
                  </div>
                </div>
                <p className="text-xs text-[#525866]">
                  Format: <code>SKU,Quantity[,UnitCostINR]</code> using real numeric SKUs (e.g. <code>DEMO-001-03</code> for Black · Size L, <code>DEMO-002-02</code> for Navy · Size M). Entire batch commits atomically — duplicate SKUs, invalid SKUs, negative/empty quantities, or re-uploaded batches are rejected with <strong>zero partial writes</strong>.
                </p>
                <textarea data-testid="csv-receive-textarea" value={csvText} onChange={(e) => { setCsvText(e.target.value); setCsvFeedback(null); }} rows={6} className="w-full rounded-lg border border-[#D1D5DB] p-3 font-mono text-xs" />

                {csvPreview && (
                  <div className={`rounded-lg px-3.5 py-2.5 text-xs font-semibold border ${csvPreview.canCommit ? "bg-[#F0FDF4] text-[#166534] border-[#BBF7D0]" : "bg-[#FEF2F2] text-[#B91C1C] border-[#FECACA]"}`} data-testid="csv-receive-summary">
                    {csvPreview.canCommit
                      ? `Preview ready: ${csvPreview.validCount} valid SKU(s), +${csvPreview.totalUnitsToAdd} total units to receive.`
                      : csvPreview.summaryError}
                  </div>
                )}

                {csvFeedback && (
                  <div role="alert" data-testid="csv-receive-feedback" className={`rounded-lg px-3.5 py-2.5 text-xs font-semibold border ${csvFeedback.tone === "ok" ? "bg-[#F0FDF4] text-[#166534] border-[#BBF7D0]" : "bg-[#FEF2F2] text-[#B91C1C] border-[#FECACA]"}`}>
                    {csvFeedback.text}
                  </div>
                )}

                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    data-testid="csv-receive-commit"
                    disabled={!csvPreview?.canCommit}
                    onClick={applyCsvReceive}
                    className="h-10 px-4 rounded-lg bg-[#16803C] text-white text-xs font-bold disabled:opacity-40 disabled:cursor-not-allowed"
                  >
                    Commit Atomic Stock Receive ({csvPreview?.totalUnitsToAdd || 0} units)
                  </button>
                </div>
              </div>

              {csvPreview && csvPreview.rows.length > 0 && (
                <div className="rounded-xl bg-white border border-[#E5E7EB] overflow-x-auto">
                  <table className="w-full text-xs text-left" data-testid="csv-preview-table">
                    <thead className="bg-[#F9FAFB] border-b border-[#E5E7EB] text-[#525866] uppercase text-[10px]">
                      <tr><th className="p-2.5">Row</th><th className="p-2.5">SKU</th><th className="p-2.5">Product</th><th className="p-2.5">Colour · Size</th><th className="p-2.5">Before → After</th><th className="p-2.5">Status</th></tr>
                    </thead>
                    <tbody className="divide-y divide-[#F3F4F6]">
                      {csvPreview.rows.map((r) => (
                        <tr key={`${r.rowNum}-${r.sku}`} className={r.status === "VALID" ? "" : "bg-[#FEF2F2]"}>
                          <td className="p-2.5 font-mono">{r.rowNum}</td>
                          <td className="p-2.5 font-mono font-bold">{r.sku}</td>
                          <td className="p-2.5">{r.productTitle || "—"}</td>
                          <td className="p-2.5">{r.colour ? `${r.colour} · ${r.size}` : "—"}</td>
                          <td className="p-2.5 font-mono">{r.status === "VALID" ? `${r.prevQty} → ${r.newQty} (+${r.qty})` : r.error}</td>
                          <td className="p-2.5"><span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${r.status === "VALID" ? "bg-[#DCFCE7] text-[#166534]" : "bg-[#FEE2E2] text-[#991B1B]"}`}>{r.status}</span></td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {tab === "suppliers" && (
            <div className="space-y-4">
              <div className="rounded-xl bg-white border border-[#E5E7EB] p-4 flex flex-wrap gap-2">
                <input value={supName} onChange={(e) => setSupName(e.target.value)} placeholder="Supplier name" className="h-9 flex-1 min-w-[160px] rounded-lg border px-3 text-xs" />
                <input value={supCity} onChange={(e) => setSupCity(e.target.value)} placeholder="City" className="h-9 w-32 rounded-lg border px-3 text-xs" />
                <input value={supCats} onChange={(e) => setSupCats(e.target.value)} placeholder="Categories" className="h-9 flex-1 min-w-[140px] rounded-lg border px-3 text-xs" />
                <button type="button" onClick={() => { if (!supName.trim()) return; saveSupplier({ id: `sup_${Date.now()}`, name: supName.trim(), contact: "+91 90000 00000", city: supCity, categories: supCats, leadTimeDays: 7, outstandingPaise: 0, purchasesCount: 0 }); setSupName(""); }} className="h-9 px-4 rounded-lg bg-[#09090B] text-white text-xs font-bold">Add Supplier</button>
              </div>
              <div className="rounded-xl bg-white border border-[#E5E7EB] overflow-x-auto">
                <table className="w-full text-xs text-left"><thead className="bg-[#F9FAFB] border-b uppercase text-[10px] text-[#525866]"><tr><th className="p-3">Supplier</th><th className="p-3">City</th><th className="p-3">Categories</th><th className="p-3">Lead Time</th><th className="p-3 text-right">Outstanding</th></tr></thead><tbody className="divide-y divide-[#F3F4F6]">{(state.suppliers || []).map((s) => <tr key={s.id}><td className="p-3 font-bold">{s.name}</td><td className="p-3">{s.city}</td><td className="p-3">{s.categories}</td><td className="p-3">{s.leadTimeDays} days</td><td className="p-3 text-right font-bold tabular-nums">{fmtInr(s.outstandingPaise)}</td></tr>)}</tbody></table>
              </div>
            </div>
          )}

          {tab === "vyapar" && (
            <div className="space-y-4">
              <div className="rounded-xl bg-white border border-[#E5E7EB] p-5 space-y-3">
                <h2 className="font-outfit font-bold text-base">Vyapar Integration Simulator (CSV Import)</h2>
                <p className="text-xs text-[#525866]">Simulated validation &amp; mapping — no external Vyapar API connected.</p>
                <textarea value={vyaparCsv} onChange={(e) => setVyaparCsv(e.target.value)} rows={4} className="w-full rounded-lg border p-3 font-mono text-xs" />
                <button type="button" onClick={runVyaparImport} className="h-9 px-4 rounded-lg bg-[#09090B] text-white text-xs font-bold">Validate &amp; Simulate Import</button>
              </div>
              <div className="rounded-xl bg-white border border-[#E5E7EB] p-4 space-y-2 text-xs">
                <h3 className="font-bold">Sync History</h3>
                {(state.vyaparSyncs || []).map((vs) => <div key={vs.id} className="flex justify-between border-b pb-1.5"><span><strong>{vs.fileName}</strong> — {vs.summary}</span><span className={`font-bold ${vs.status === "SUCCESS" ? "text-[#16803C]" : "text-[#B45309]"}`}>{vs.status}</span></div>)}
              </div>
            </div>
          )}

          {tab === "orders" && (
            <div className="rounded-xl bg-white border border-[#E5E7EB] overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead className="bg-[#F9FAFB] border-b border-[#E5E7EB] text-[#525866] uppercase text-[10px]"><tr><th className="p-3">Order</th><th className="p-3">Channel</th><th className="p-3">Customer</th><th className="p-3">Total</th><th className="p-3">Status</th><th className="p-3 text-right">Action</th></tr></thead>
                <tbody className="divide-y divide-[#F3F4F6]">{state.orders.length === 0 ? <tr><td colSpan={6} className="p-8 text-center text-[#525866]">No session orders yet.</td></tr> : state.orders.map((o) => <tr key={o.id}><td className="p-3 font-mono font-bold">{o.orderNumber}</td><td className="p-3">{o.channel === "ONLINE" ? "Online" : "Tirupati POS"}</td><td className="p-3">{o.customerName} ({o.customerCity})</td><td className="p-3 font-bold tabular-nums">{fmtInr(o.totalPaise)}</td><td className="p-3 font-semibold">{o.status}</td><td className="p-3 text-right space-x-1 whitespace-nowrap"><button type="button" onClick={() => setOrderStatus(o.id, "PACKED")} className="px-2 py-1 rounded border font-semibold">Pack</button><button type="button" onClick={() => setOrderStatus(o.id, "DISPATCHED")} className="px-2 py-1 rounded border font-semibold">Ship</button><button type="button" onClick={() => setOrderStatus(o.id, "DELIVERED")} className="px-2 py-1 rounded bg-[#DCFCE7] text-[#166534] font-semibold">Deliver</button><button type="button" onClick={() => setOrderStatus(o.id, "REFUNDED")} className="px-2 py-1 rounded bg-[#FEE2E2] text-[#991B1B] font-semibold">Refund</button></td></tr>)}</tbody>
              </table>
            </div>
          )}

          {tab === "expenses" && (
            <div className="space-y-4">
              <div className="rounded-xl bg-white border border-[#E5E7EB] p-4 flex flex-wrap gap-2">
                <input value={expName} onChange={(e) => setExpName(e.target.value)} placeholder="Expense description" className="h-9 flex-1 min-w-[180px] rounded-lg border px-3 text-xs" />
                <select value={expCat} onChange={(e) => setExpCat(e.target.value)} className="h-9 rounded-lg border px-2.5 text-xs bg-white"><option>Marketing</option><option>Electricity</option><option>Rent</option><option>Staff Salary</option><option>Packaging</option></select>
                <input type="number" min={1} value={expAmtInr} onChange={(e) => setExpAmtInr(Number(e.target.value) || 0)} className="h-9 w-28 rounded-lg border px-3 text-xs" />
                <button type="button" onClick={() => { if (expName.trim()) { addExpense({ name: expName.trim(), category: expCat, amountPaise: expAmtInr * 100, expenseDate: new Date().toISOString().slice(0, 10), paymentMethod: "UPI_BUSINESS", frequency: "ONE_TIME", isStockExpenditure: false }); setExpName(""); } }} className="h-9 px-4 rounded-lg bg-[#09090B] text-white text-xs font-bold">Record Expense</button>
              </div>
              <div className="rounded-xl bg-white border border-[#E5E7EB] p-4 space-y-2 text-xs">{state.expenses.map((e) => <div key={e.id} className="flex justify-between border-b pb-1.5"><span><strong>{e.name}</strong> · {e.category} · {e.expenseDate}</span><span className="font-bold tabular-nums">{fmtInr(e.amountPaise)}</span></div>)}</div>
            </div>
          )}

          {tab === "notifications" && (
            <div className="rounded-xl bg-white border border-[#E5E7EB] p-5 space-y-3">
              <div className="flex items-center justify-between"><h2 className="font-outfit font-bold text-base">Owner Notifications ({ownerNotifs.filter((n) => !n.read).length} unread)</h2><div className="flex gap-3 text-xs"><button type="button" onClick={() => markNotificationsRead("OWNER")} className="font-bold text-[#16803C]">Mark all read</button><button type="button" onClick={() => clearNotifications("OWNER")} className="font-bold text-[#525866]">Clear</button></div></div>
              {ownerNotifs.length === 0 ? <p className="text-xs text-[#525866]">No owner alerts.</p> : ownerNotifs.map((n) => <div key={n.id} className={`rounded-lg border p-3 text-xs ${n.read ? "bg-white border-[#E5E7EB]" : "bg-[#FFF5F5] border-[#FCA5A5]"}`}><p className="font-bold">{n.title}</p><p className="text-[#525866] mt-0.5">{n.body}</p></div>)}
            </div>
          )}

          {tab === "manufacturing" && (
            <div className="rounded-xl bg-white border border-[#E5E7EB] p-5 space-y-4">
              <h2 className="font-outfit font-bold text-base">Own Manufacturing Cost &amp; Margin Calculator</h2>
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-3 text-xs">
                {[["Raw Material", mfgRaw, setMfgRaw], ["Stitching", mfgStitch, setMfgStitch], ["Printing", mfgPrint, setMfgPrint], ["Packaging", mfgPack, setMfgPack], ["Other Costs", mfgOther, setMfgOther], ["Selling Price", mfgSell, setMfgSell]].map(([lbl, val, fn]) => (
                  <label key={String(lbl)} className="space-y-1"><span className="font-bold block">{String(lbl)} (₹)</span><input type="number" value={Number(val)} onChange={(e) => (fn as (v: number) => void)(Number(e.target.value) || 0)} className="w-full h-9 rounded-lg border px-2" /></label>
                ))}
              </div>
              <div className="rounded-xl bg-[#F0FDF4] border border-[#BBF7D0] p-4 flex flex-wrap gap-6 text-sm">
                <span>Total Unit Cost: <strong>₹{mfgUnitCost}</strong></span>
                <span>Gross Profit / Unit: <strong className="text-[#16803C]">₹{mfgSell - mfgUnitCost}</strong></span>
                <span>Gross Margin: <strong className="text-[#16803C]">{mfgMarginPct}%</strong></span>
              </div>
            </div>
          )}

          {tab === "wholesale" && (
            <div className="rounded-xl bg-white border border-[#E5E7EB] overflow-x-auto p-5 space-y-3">
              <h2 className="font-outfit font-bold text-base">External Wholesale Landed Cost &amp; Margin</h2>
              <table className="w-full text-xs text-left"><thead className="bg-[#F9FAFB] border-b uppercase text-[10px] text-[#525866]"><tr><th className="p-2.5">Product</th><th className="p-2.5">Purchase</th><th className="p-2.5">Transport/Other</th><th className="p-2.5">Landed</th><th className="p-2.5">Selling</th><th className="p-2.5 text-right">Margin</th></tr></thead><tbody className="divide-y divide-[#F3F4F6]">{state.products.filter((p) => p.sourcing === "external").slice(0, 20).map((p) => { const tr = 3500; const landed = p.costPaise + tr; const mg = p.pricePaise > 0 ? (((p.pricePaise - landed) / p.pricePaise) * 100).toFixed(1) : "0"; return <tr key={p.id}><td className="p-2.5 font-bold">{p.title}</td><td className="p-2.5">{fmtInr(p.costPaise)}</td><td className="p-2.5">₹35</td><td className="p-2.5 font-bold">{fmtInr(landed)}</td><td className="p-2.5 font-bold">{fmtInr(p.pricePaise)}</td><td className="p-2.5 text-right text-[#16803C] font-extrabold">{mg}%</td></tr>; })}</tbody></table>
            </div>
          )}

          {tab === "employees" && (
            <div className="rounded-xl bg-white border border-[#E5E7EB] overflow-x-auto">
              <table className="w-full text-xs text-left"><thead className="bg-[#F9FAFB] border-b uppercase text-[10px] text-[#525866]"><tr><th className="p-3">Employee</th><th className="p-3">Role</th><th className="p-3">Sales</th><th className="p-3">Revenue</th><th className="p-3 text-right">Status / Action</th></tr></thead><tbody className="divide-y divide-[#F3F4F6]">{(state.employees || []).map((e) => <tr key={e.id}><td className="p-3 font-bold">{e.name}</td><td className="p-3">{e.role}</td><td className="p-3 tabular-nums">{e.salesCount}</td><td className="p-3 font-bold tabular-nums">{fmtInr(e.salesPaise)}</td><td className="p-3 text-right"><button type="button" onClick={() => toggleEmployee(e.id)} className={`px-2.5 py-1 rounded-full text-[10px] font-bold ${e.active ? "bg-[#DCFCE7] text-[#166534]" : "bg-[#FEE2E2] text-[#991B1B]"}`}>{e.active ? "Active (Click to Pause)" : "Paused (Restore)"}</button></td></tr>)}</tbody></table>
            </div>
          )}

          {tab === "hero_cms" && (
            <div className="max-w-2xl rounded-xl bg-white border border-[#E5E7EB] p-5 space-y-4">
              <div className="flex items-center justify-between"><h2 className="font-outfit font-bold text-base">Hero CMS (Browser-Local Overrides)</h2><button type="button" onClick={resetHeroOverrides} className="text-xs font-bold text-[#B91C1C]">Restore Defaults</button></div>
              <select value={heroPick} onChange={(e) => { setHeroPick(e.target.value); const t = RUNWAY_THEMES.find((x) => x.id === e.target.value); setHeroHeadline(t?.headline || ""); setHeroTitle(t?.title || ""); }} className="w-full h-10 rounded-lg border px-3 text-xs bg-white">{RUNWAY_THEMES.map((t) => <option key={t.id} value={t.id}>Look {t.num} — {t.title}</option>)}</select>
              <input value={heroHeadline} onChange={(e) => setHeroHeadline(e.target.value)} placeholder="Campaign Headline" className="w-full h-10 rounded-lg border px-3 text-xs" />
              <input value={heroTitle} onChange={(e) => setHeroTitle(e.target.value)} placeholder="Look Title" className="w-full h-10 rounded-lg border px-3 text-xs" />
              <button type="button" onClick={() => saveHeroOverride({ lookId: heroPick, headline: heroHeadline || undefined, title: heroTitle || undefined, visible: true, order: 0 })} className="h-10 px-4 rounded-lg bg-[#09090B] text-white text-xs font-bold">Save Hero Override</button>
              <p className="text-[11px] text-[#525866]">Saved overrides: {(state.heroOverrides || []).length}. Default approved Phase 8.1 hero visuals remain preserved.</p>
            </div>
          )}

          {tab === "customers" && (
            <div className="rounded-xl bg-white border border-[#E5E7EB] overflow-x-auto"><table className="w-full text-xs text-left"><thead className="bg-[#F9FAFB] border-b uppercase text-[10px] text-[#525866]"><tr><th className="p-3">Customer</th><th className="p-3">City</th><th className="p-3">Segment</th><th className="p-3">Loyalty Points</th><th className="p-3">WhatsApp Opt-In</th></tr></thead><tbody className="divide-y divide-[#F3F4F6]">{state.customers.map((c) => <tr key={c.id}><td className="p-3 font-bold">{c.name}</td><td className="p-3">{c.city}</td><td className="p-3">{c.segment}</td><td className="p-3 font-bold tabular-nums">{c.loyaltyPoints} pts</td><td className="p-3">{c.optIn ? <span className="text-[#16803C] font-bold">Opted In</span> : <span className="text-[#B91C1C] font-bold">STOP</span>}</td></tr>)}</tbody></table></div>
          )}

          {tab === "marketing" && (
            <div className="space-y-4">
              <div className="rounded-xl bg-white border border-[#E5E7EB] p-5 space-y-3"><h2 className="font-outfit font-bold text-base">Launch Simulated WhatsApp Campaign</h2><div className="flex flex-wrap gap-2"><input value={cmpName} onChange={(e) => setCmpName(e.target.value)} className="flex-1 min-w-[240px] h-10 rounded-lg border px-3 text-xs" /><button type="button" onClick={() => launchCampaign(cmpName, "Opted-in Customers")} className="h-10 px-4 rounded-lg bg-[#16803C] text-white text-xs font-bold">Send to Opted-In</button><button type="button" onClick={triggerAbandonedCartReminder} className="h-10 px-4 rounded-lg bg-[#FEF3C7] text-[#92400E] border border-[#FDE68A] text-xs font-bold">Trigger Abandoned Cart Sim</button></div></div>
              <div className="rounded-xl bg-white border border-[#E5E7EB] p-4 space-y-2 text-xs"><h3 className="font-bold">Sent Campaigns ({state.campaigns.length})</h3>{state.campaigns.map((c) => <div key={c.id} className="flex justify-between border-b pb-1.5"><span><strong>{c.name}</strong> · {c.channel}</span><span className="font-bold">{c.sentCount} recipient(s)</span></div>)}</div>
            </div>
          )}

          {tab === "staff" && (
            <div className="rounded-xl bg-white border border-[#E5E7EB] p-4 space-y-2 text-xs"><h2 className="font-outfit font-bold text-base mb-2">Staff Activity Audit Trail</h2>{state.staffActivity.map((a) => <div key={a.id} className="flex justify-between border-b pb-1.5"><span><strong>{a.actor}</strong> ({a.role}) — {a.action}</span><span className="text-[#6B7280]">{new Date(a.createdAt).toLocaleTimeString("en-IN", { timeZone: "Asia/Kolkata" })} IST</span></div>)}</div>
          )}
        </div>
      </div>

      {/* Edit Product Modal (BUG-004) */}
      {editingProd && (
        <div role="dialog" aria-modal="true" className="fixed inset-0 z-50 bg-black/65 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-[#E5E7EB] w-full max-w-lg p-6 space-y-4 shadow-2xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b pb-3"><h2 className="font-outfit font-bold text-lg">Edit Product — {editingProd.styleCode}</h2><button type="button" onClick={() => setEditingProd(null)}><X className="w-5 h-5" /></button></div>
            <div className="space-y-3 text-xs">
              <label className="block space-y-1"><span className="font-bold">Title</span><input data-testid="edit-prod-title" value={editingProd.title} onChange={(e) => setEditingProd({ ...editingProd, title: e.target.value })} className="w-full h-9 rounded-lg border px-3" /></label>
              <label className="block space-y-1"><span className="font-bold">Description</span><textarea value={editingProd.description} onChange={(e) => setEditingProd({ ...editingProd, description: e.target.value })} rows={2} className="w-full rounded-lg border p-2" /></label>
              <div className="grid grid-cols-2 gap-3">
                <label className="space-y-1"><span className="font-bold block">Department</span><select value={editingProd.department} onChange={(e) => setEditingProd({ ...editingProd, department: e.target.value as DepartmentName })} className="w-full h-9 rounded-lg border px-2 bg-white"><option>Men</option><option>Footwear</option><option>Accessories</option><option>Gym Wear</option></select></label>
                <label className="space-y-1"><span className="font-bold block">Category</span><input value={editingProd.category} onChange={(e) => setEditingProd({ ...editingProd, category: e.target.value })} className="w-full h-9 rounded-lg border px-2" /></label>
                <label className="space-y-1"><span className="font-bold block">Selling Price (₹)</span><input type="number" data-testid="edit-prod-price" value={editPriceInr} onChange={(e) => setEditPriceInr(Number(e.target.value) || 0)} className="w-full h-9 rounded-lg border px-2" /></label>
                <label className="space-y-1"><span className="font-bold block">MRP (₹)</span><input type="number" value={editMrpInr} onChange={(e) => setEditMrpInr(Number(e.target.value) || 0)} className="w-full h-9 rounded-lg border px-2" /></label>
                <label className="space-y-1"><span className="font-bold block">Cost (₹)</span><input type="number" value={editCostInr} onChange={(e) => setEditCostInr(Number(e.target.value) || 0)} className="w-full h-9 rounded-lg border px-2" /></label>
                <label className="space-y-1"><span className="font-bold block">Status</span><select value={editingProd.status} onChange={(e) => setEditingProd({ ...editingProd, status: e.target.value as DemoProduct["status"] })} className="w-full h-9 rounded-lg border px-2 bg-white"><option>PUBLISHED</option><option>DRAFT</option><option>ARCHIVED</option></select></label>
              </div>
              <label className="block space-y-1"><span className="font-bold">Main Photo URL</span><input value={editImgUrl} onChange={(e) => setEditImgUrl(e.target.value)} className="w-full h-9 rounded-lg border px-3 font-mono text-[11px]" /></label>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setEditingProd(null)} className="h-9 px-4 rounded-lg border text-xs font-bold">Cancel</button>
              <button type="button" data-testid="edit-prod-save" onClick={commitEdit} className="h-9 px-5 rounded-lg bg-[#16803C] text-white text-xs font-bold">Save Changes</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default function AdminDashboardPage() {
  return (
    <Suspense fallback={<div className="py-24 text-center text-sm text-[#525866]">Loading Admin Console…</div>}>
      <AdminDashboardInner />
    </Suspense>
  );
}
