"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import JsBarcode from "jsbarcode";
import { Printer, Search } from "lucide-react";
import { useDemo } from "@/components/DemoProvider";

function BarcodeSvg({ value }: { value: string }) {
  const ref = useRef<SVGSVGElement | null>(null);
  useEffect(() => {
    if (!ref.current || !value) return;
    try {
      JsBarcode(ref.current, value, { format: "CODE128", width: 1.4, height: 34, displayValue: true, fontSize: 10, margin: 2 });
    } catch {
      // ignore invalid barcode characters in preview
    }
  }, [value]);
  return <svg ref={ref} className="max-w-full h-auto" />;
}

export default function BarcodesPage() {
  const { state } = useDemo();
  const [search, setSearch] = useState("");
  const [layout, setLayout] = useState<"a4" | "thermal">("a4");

  const rows = useMemo(() => {
    if (!state) return [];
    const q = search.trim().toLowerCase();
    const out: { key: string; title: string; colour: string; size: string; pricePaise: number; sku: string; barcode: string }[] = [];
    for (const p of state.products) {
      if (p.status !== "PUBLISHED") continue;
      for (const v of p.variants) {
        if (q && !`${p.title} ${v.sku} ${v.barcode} ${p.styleCode}`.toLowerCase().includes(q)) continue;
        out.push({ key: v.id, title: p.title, colour: v.colour, size: v.size, pricePaise: p.pricePaise, sku: v.sku, barcode: v.barcode });
        if (out.length >= 24) return out;
      }
    }
    return out;
  }, [state, search]);

  return (
    <div className="mx-auto max-w-[1400px] px-4 py-8 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E5E7EB] pb-4 print:hidden">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#D90429]">Code 128 Label Generator</p>
          <h1 className="font-anton uppercase text-3xl">Barcode Labels</h1>
        </div>
        <div className="flex flex-wrap gap-2">
          <div className="relative">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-[#525866]" />
            <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search SKU / barcode…" className="h-9 rounded-lg border border-[#D1D5DB] pl-9 pr-3 text-xs" />
          </div>
          <select value={layout} onChange={(e) => setLayout(e.target.value as "a4" | "thermal")} className="h-9 rounded-lg border border-[#D1D5DB] px-2.5 text-xs bg-white">
            <option value="a4">A4 Sheet (3-col)</option>
            <option value="thermal">Thermal Roll (1-col)</option>
          </select>
          <button type="button" onClick={() => window.print()} className="h-9 px-4 rounded-md bg-[#09090B] text-white text-xs font-bold inline-flex items-center gap-1.5">
            <Printer className="w-3.5 h-3.5" /> Print Preview
          </button>
          <Link href="/pos/" className="h-9 px-3 rounded-md border border-[#D1D5DB] text-xs font-bold inline-flex items-center">POS</Link>
        </div>
      </div>

      <div className={`grid gap-4 ${layout === "thermal" ? "grid-cols-1 max-w-xs mx-auto" : "grid-cols-1 sm:grid-cols-2 md:grid-cols-3"}`}>
        {rows.map((r) => (
          <div key={r.key} className="rounded-lg border border-[#111318]/25 bg-white p-3.5 text-center space-y-1 break-inside-avoid">
            <img src="/media/brand/skrivoo-logo-black.webp" alt="SKRIVOO" className="h-4 w-auto mx-auto object-contain" />
            <p className="font-outfit font-bold text-xs truncate">{r.title}</p>
            <p className="text-[10px] text-[#525866]">{r.colour} · Size {r.size} · {r.sku}</p>
            <p className="font-extrabold text-sm tabular-nums">MRP ₹{Math.round(r.pricePaise / 100).toLocaleString("en-IN")}</p>
            <div className="flex justify-center"><BarcodeSvg value={r.barcode} /></div>
          </div>
        ))}
      </div>
    </div>
  );
}
