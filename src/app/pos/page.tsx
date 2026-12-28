"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { jsPDF } from "jspdf";
import { Barcode, CheckCircle2, Download, Minus, Plus, Printer, RotateCcw, Search, Trash2 } from "lucide-react";
import { useDemo } from "@/components/DemoProvider";
import { findVariantByBarcodeOrSku } from "@/lib/demo-db/engine";
import type { DemoOrder, PaymentSplit } from "@/lib/demo-db/schema";

interface BillLine {
  variantId: string;
  sku: string;
  title: string;
  colour: string;
  size: string;
  pricePaise: number;
  qty: number;
  maxQty: number;
}

export default function PosPage() {
  const { state, posSale, setOrderStatus, toast } = useDemo();
  const [search, setSearch] = useState("");
  const [barcodeInput, setBarcodeInput] = useState("");
  const [deptFilter, setDeptFilter] = useState("ALL");
  const [bill, setBill] = useState<BillLine[]>([]);
  const [customerName, setCustomerName] = useState("Walk-in Customer");
  const [discountInr, setDiscountInr] = useState(0);
  const [mode, setMode] = useState<"UPI" | "CASH" | "CARD" | "SPLIT">("UPI");
  const [splitCash, setSplitCash] = useState(0);
  const [splitUpi, setSplitUpi] = useState(0);
  const [splitCard, setSplitCard] = useState(0);
  const [lastInvoice, setLastInvoice] = useState<DemoOrder | null>(null);
  const [printFormat, setPrintFormat] = useState<"thermal" | "a4">("thermal");

  const products = useMemo(() => {
    if (!state) return [];
    const q = search.trim().toLowerCase();
    return state.products
      .filter((p) => p.status === "PUBLISHED")
      .filter((p) => deptFilter === "ALL" || p.department === deptFilter)
      .filter((p) => !q || `${p.title} ${p.styleCode} ${p.category} ${p.variants.map((v) => `${v.sku} ${v.barcode}`).join(" ")}`.toLowerCase().includes(q))
      .slice(0, 36);
  }, [state, search, deptFilter]);

  const addLine = (variantId: string, sku: string, title: string, colour: string, size: string, pricePaise: number, maxQty: number) => {
    if (maxQty <= 0) { toast("Out of stock at Tirupati Flagship.", "err"); return; }
    setBill((prev) => {
      const existing = prev.find((l) => l.variantId === variantId);
      if (existing) {
        if (existing.qty >= maxQty) { toast(`Only ${maxQty} available.`, "warn"); return prev; }
        return prev.map((l) => (l.variantId === variantId ? { ...l, qty: l.qty + 1 } : l));
      }
      return [...prev, { variantId, sku, title, colour, size, pricePaise, qty: 1, maxQty }];
    });
  };

  const handleBarcodeSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!state || !barcodeInput.trim()) return;
    const hit = findVariantByBarcodeOrSku(state, barcodeInput);
    if (!hit) { toast(`No SKU/barcode match for "${barcodeInput}"`, "err"); return; }
    addLine(hit.variant.id, hit.variant.sku, hit.product.title, hit.variant.colour, hit.variant.size, hit.product.pricePaise, hit.variant.qtyAvailable);
    setBarcodeInput("");
  };

  const subtotalPaise = bill.reduce((a, b) => a + b.pricePaise * b.qty, 0);
  const discountPaise = Math.min(subtotalPaise, Math.max(0, Math.round(discountInr * 100)));
  const totalPaise = Math.max(0, subtotalPaise - discountPaise);

  const completeBill = () => {
    if (bill.length === 0) return;
    let splits: PaymentSplit[] = [];
    if (mode === "SPLIT") {
      if (splitCash > 0) splits.push({ method: "CASH", amountPaise: Math.round(splitCash * 100) });
      if (splitUpi > 0) splits.push({ method: "UPI", amountPaise: Math.round(splitUpi * 100) });
      if (splitCard > 0) splits.push({ method: "CARD", amountPaise: Math.round(splitCard * 100) });
    } else {
      splits = [{ method: mode, amountPaise: totalPaise }];
    }
    const res = posSale({
      lines: bill.map((l) => ({ variantId: l.variantId, qty: l.qty })),
      discountPaise,
      customerName: customerName.trim() || "Walk-in Customer",
      paymentSplits: splits,
      idempotencyKey: `pos_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    });
    if (res.ok) {
      setLastInvoice(res.order);
      setBill([]);
      setDiscountInr(0);
      setSplitCash(0);
      setSplitUpi(0);
      setSplitCard(0);
    }
  };

  const downloadInvoicePdf = (ord: DemoOrder) => {
    const doc = new jsPDF({ format: printFormat === "thermal" ? [80, 180] : "a4", unit: "mm" });
    doc.setFontSize(12);
    doc.text("SKRIVOO TIRUPATI FLAGSHIP", 6, 12);
    doc.setFontSize(8);
    doc.text(`Invoice: ${ord.invoiceNumber || ord.orderNumber} (Demo)`, 6, 18);
    doc.text(`Customer: ${ord.customerName}`, 6, 23);
    doc.text(`Payment: ${ord.paymentMethod}`, 6, 28);
    let y = 36;
    for (const it of ord.items) {
      doc.text(`${it.title.slice(0, 26)} (${it.size}) x${it.qty}  Rs.${Math.round(it.lineTotalPaise / 100)}`, 6, y);
      y += 5;
    }
    doc.setFontSize(10);
    doc.text(`TOTAL: Rs.${Math.round(ord.totalPaise / 100)}`, 6, y + 6);
    doc.save(`${ord.invoiceNumber || ord.orderNumber}.pdf`);
  };

  const posHistory = state?.orders.filter((o) => o.channel === "OFFLINE_POS") || [];

  return (
    <div className="mx-auto max-w-[1600px] px-4 py-6 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E5E7EB] pb-4">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#D90429]">SKRIVOO Tirupati Flagship · Counter Terminal</p>
          <h1 className="font-anton uppercase text-2xl sm:text-3xl">POS Billing</h1>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link href="/admin/barcodes/" className="h-9 px-3.5 rounded-md border border-[#D1D5DB] text-xs font-bold inline-flex items-center gap-1.5"><Barcode className="w-3.5 h-3.5" /> Barcodes</Link>
          <Link href="/admin/" className="h-9 px-3.5 rounded-md border border-[#D1D5DB] text-xs font-bold inline-flex items-center">Admin</Link>
          <Link href="/admin/ceo/" className="h-9 px-3.5 rounded-md bg-[#09090B] text-white text-xs font-bold inline-flex items-center">CEO</Link>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: Product Lookup */}
        <div className="lg:col-span-7 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <form onSubmit={handleBarcodeSubmit} className="flex gap-2">
              <div className="relative flex-1">
                <Barcode className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-[#525866]" />
                <input value={barcodeInput} onChange={(e) => setBarcodeInput(e.target.value)} placeholder="Scan barcode or SKU (e.g. DEMO-001-03) + Enter" className="w-full h-10 rounded-lg border border-[#D1D5DB] pl-9 pr-3 text-xs font-mono" />
              </div>
              <button type="submit" className="h-10 px-3.5 rounded-lg bg-[#09090B] text-white text-xs font-bold">Add</button>
            </form>
            <div className="relative">
              <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-[#525866]" />
              <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search product name or code…" className="w-full h-10 rounded-lg border border-[#D1D5DB] pl-9 pr-3 text-xs" />
            </div>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {["ALL", "Men", "Footwear", "Accessories", "Gym Wear"].map((d) => (
              <button key={d} type="button" onClick={() => setDeptFilter(d)} className={`h-8 px-3 rounded-full text-xs font-semibold border ${deptFilter === d ? "bg-[#09090B] text-white border-[#09090B]" : "border-[#D1D5DB]"}`}>{d}</button>
            ))}
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 max-h-[65vh] overflow-y-auto pr-1">
            {products.map((p) => {
              const v = p.variants.find((x) => x.qtyAvailable > 0) || p.variants[0];
              if (!v) return null;
              return (
                <div key={p.id} className="rounded-xl border border-[#E5E7EB] p-2.5 bg-white flex flex-col gap-2">
                  <img src={p.media[0]?.url || "/media/brand/skrivoo-logo-black.webp"} alt={p.title} className="w-full h-28 rounded-lg object-cover object-top bg-[#F5F5F5]" />
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold text-xs line-clamp-1">{p.title}</p>
                    <p className="text-[11px] text-[#525866]">{p.styleCode} · ₹{Math.round(p.pricePaise / 100)}</p>
                  </div>
                  <div className="flex flex-wrap gap-1">
                    {p.variants.slice(0, 5).map((vr) => (
                      <button
                        key={vr.id} type="button" disabled={vr.qtyAvailable <= 0}
                        title={`${vr.sku} · ${vr.colour} · ${vr.size}`}
                        onClick={() => addLine(vr.id, vr.sku, p.title, vr.colour, vr.size, p.pricePaise, vr.qtyAvailable)}
                        className={`px-1.5 py-0.5 rounded text-[10px] font-bold border ${vr.qtyAvailable <= 0 ? "bg-[#F3F4F6] text-[#9CA3AF] line-through" : "bg-[#FAFAFA] hover:bg-[#09090B] hover:text-white border-[#D1D5DB]"}`}
                      >
                        {vr.size} ({vr.qtyAvailable})
                      </button>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Right: Active Bill */}
        <div className="lg:col-span-5 space-y-4">
          <div className="rounded-2xl border border-[#E5E7EB] bg-[#F6F7F9] p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-outfit font-bold text-base">Current Counter Bill</h2>
              <span className="text-xs text-[#525866]">{bill.reduce((a, b) => a + b.qty, 0)} unit(s)</span>
            </div>

            <input value={customerName} onChange={(e) => setCustomerName(e.target.value)} placeholder="Customer Name" className="w-full h-9 rounded-lg border border-[#D1D5DB] px-3 text-xs bg-white" />

            <div className="space-y-2 max-h-52 overflow-y-auto">
              {bill.length === 0 ? (
                <p className="py-8 text-center text-xs text-[#525866]">Scan a barcode or click any size pill to add items.</p>
              ) : bill.map((l) => (
                <div key={l.variantId} className="rounded-lg bg-white border border-[#E5E7EB] p-2.5 flex items-center justify-between gap-2 text-xs">
                  <div className="min-w-0">
                    <p className="font-semibold truncate">{l.title}</p>
                    <p className="text-[#525866] text-[10px]">{l.colour} · {l.size} · {l.sku}</p>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button type="button" onClick={() => setBill((p) => p.map((x) => x.variantId === l.variantId ? { ...x, qty: x.qty - 1 } : x).filter((x) => x.qty > 0))} className="w-6 h-6 rounded border inline-flex items-center justify-center"><Minus className="w-3 h-3" /></button>
                    <span className="w-5 text-center font-bold">{l.qty}</span>
                    <button type="button" onClick={() => setBill((p) => p.map((x) => x.variantId === l.variantId ? { ...x, qty: Math.min(x.maxQty, x.qty + 1) } : x))} className="w-6 h-6 rounded border inline-flex items-center justify-center"><Plus className="w-3 h-3" /></button>
                    <span className="w-14 text-right font-bold tabular-nums">₹{Math.round((l.pricePaise * l.qty) / 100)}</span>
                    <button type="button" onClick={() => setBill((p) => p.filter((x) => x.variantId !== l.variantId))} className="text-[#B91C1C]"><Trash2 className="w-3.5 h-3.5" /></button>
                  </div>
                </div>
              ))}
            </div>

            <div className="border-t border-[#D1D5DB] pt-3 space-y-2 text-xs">
              <div className="flex justify-between items-center">
                <span>Discount (₹)</span>
                <input type="number" min={0} value={discountInr} onChange={(e) => setDiscountInr(Number(e.target.value) || 0)} className="w-24 h-8 rounded border border-[#D1D5DB] bg-white px-2 text-right" />
              </div>
              <div className="flex justify-between text-base font-extrabold">
                <span>Payable</span>
                <span className="tabular-nums">₹{Math.round(totalPaise / 100).toLocaleString("en-IN")}</span>
              </div>
            </div>

            <div className="grid grid-cols-4 gap-1.5">
              {(["UPI", "CASH", "CARD", "SPLIT"] as const).map((m) => (
                <button key={m} type="button" onClick={() => setMode(m)} className={`h-9 rounded-lg border text-[11px] font-bold ${mode === m ? "bg-[#09090B] text-white border-[#09090B]" : "bg-white border-[#D1D5DB]"}`}>{m}</button>
              ))}
            </div>

            {mode === "SPLIT" && (
              <div className="grid grid-cols-3 gap-2 text-[11px]">
                <label>Cash (₹)<input type="number" min={0} value={splitCash} onChange={(e) => setSplitCash(Number(e.target.value) || 0)} className="w-full h-8 rounded border bg-white px-2 mt-0.5" /></label>
                <label>UPI (₹)<input type="number" min={0} value={splitUpi} onChange={(e) => setSplitUpi(Number(e.target.value) || 0)} className="w-full h-8 rounded border bg-white px-2 mt-0.5" /></label>
                <label>Card (₹)<input type="number" min={0} value={splitCard} onChange={(e) => setSplitCard(Number(e.target.value) || 0)} className="w-full h-8 rounded border bg-white px-2 mt-0.5" /></label>
              </div>
            )}

            <button type="button" data-testid="pos-complete-btn" disabled={bill.length === 0} onClick={completeBill} className="w-full h-12 rounded-md bg-[#16803C] text-white text-xs font-bold uppercase tracking-wider disabled:opacity-40 hover:bg-[#14532D]">
              Complete Bill · ₹{Math.round(totalPaise / 100).toLocaleString("en-IN")}
            </button>
          </div>

          {lastInvoice && (
            <div className="rounded-xl border border-[#BBF7D0] bg-[#F0FDF4] p-4 space-y-3 text-xs">
              <div className="flex items-center justify-between">
                <p className="font-bold text-[#166534] flex items-center gap-1.5"><CheckCircle2 className="w-4 h-4" /> Invoice {lastInvoice.invoiceNumber}</p>
                <div className="flex gap-1.5">
                  <button type="button" onClick={() => setPrintFormat(printFormat === "thermal" ? "a4" : "thermal")} className="px-2 py-1 rounded bg-white border text-[10px] font-bold uppercase">{printFormat}</button>
                  <button type="button" onClick={() => window.print()} className="px-2 py-1 rounded bg-white border inline-flex items-center gap-1"><Printer className="w-3 h-3" /> Print</button>
                  <button type="button" onClick={() => downloadInvoicePdf(lastInvoice)} className="px-2 py-1 rounded bg-[#09090B] text-white inline-flex items-center gap-1"><Download className="w-3 h-3" /> PDF</button>
                </div>
              </div>
              <p className="text-[#374151]">Total: <strong>₹{Math.round(lastInvoice.totalPaise / 100)}</strong> · Method: <strong>{lastInvoice.paymentMethod}</strong> · Inventory synced live.</p>
            </div>
          )}

          {posHistory.length > 0 && (
            <div className="rounded-xl border border-[#E5E7EB] p-4 space-y-2 text-xs">
              <h3 className="font-outfit font-bold">Session Invoices ({posHistory.length})</h3>
              <div className="space-y-1.5 max-h-40 overflow-y-auto">
                {posHistory.map((o) => (
                  <div key={o.id} className="flex items-center justify-between border-b border-[#F3F4F6] pb-1.5">
                    <span><strong>{o.invoiceNumber}</strong> · {o.paymentMethod} · {o.status}</span>
                    <div className="flex items-center gap-2">
                      <span className="font-bold tabular-nums">₹{Math.round(o.totalPaise / 100)}</span>
                      <button type="button" onClick={() => downloadInvoicePdf(o)} className="text-[#525866] hover:text-[#09090B]"><Download className="w-3.5 h-3.5" /></button>
                      {o.status !== "REFUNDED" && <button type="button" onClick={() => setOrderStatus(o.id, "REFUNDED")} title="Refund" className="text-[#B91C1C]"><RotateCcw className="w-3.5 h-3.5" /></button>}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
