"use client";

import React, { useMemo, useState } from "react";
import type { DepartmentName } from "@/lib/demo-db/schema";
import { useDemo } from "./DemoProvider";
import { ProductCard } from "./ProductCard";

export function CatalogPageView({ department, heading, subtitle }: { department: DepartmentName; heading: string; subtitle: string }) {
  const { state, ready } = useDemo();
  const [catFilter, setCatFilter] = useState("ALL");
  const [sortBy, setSortBy] = useState<"rec" | "price_asc" | "price_desc">("rec");
  const [search, setSearch] = useState("");
  const [maxInr, setMaxInr] = useState(5000);

  const deptProducts = useMemo(() => {
    if (!state) return [];
    return state.products.filter((p) => p.status === "PUBLISHED" && p.photoVerified && p.department === department);
  }, [state, department]);

  const categories = useMemo(() => Array.from(new Set(deptProducts.map((p) => p.category))).sort(), [deptProducts]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = deptProducts.filter((p) => {
      if (catFilter !== "ALL" && p.category !== catFilter) return false;
      if (p.pricePaise > maxInr * 100) return false;
      if (q && !`${p.title} ${p.category} ${p.styleCode}`.toLowerCase().includes(q)) return false;
      return true;
    });
    if (sortBy === "price_asc") return [...list].sort((a, b) => a.pricePaise - b.pricePaise);
    if (sortBy === "price_desc") return [...list].sort((a, b) => b.pricePaise - a.pricePaise);
    return list;
  }, [deptProducts, catFilter, sortBy, search, maxInr]);

  return (
    <div className="mx-auto max-w-[1600px] px-4 md:px-8 lg:px-14 py-10 space-y-6">
      <div className="border-b border-[#E5E7EB] pb-5 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#D90429]">Tirupati Flagship · Pan-India Delivery</p>
          <h1 className="font-anton uppercase text-3xl sm:text-4xl mt-1">{heading}</h1>
          <p className="text-[13px] text-[#525866] mt-1">{subtitle} · {filtered.length} photo-verified styles</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder={`Search ${heading.toLowerCase()}…`} className="h-9 rounded-lg border border-[#D1D5DB] px-3 text-xs" />
          <select value={sortBy} onChange={(e) => setSortBy(e.target.value as typeof sortBy)} className="h-9 rounded-lg border border-[#D1D5DB] px-2.5 text-xs bg-white">
            <option value="rec">Sort: Recommended</option>
            <option value="price_asc">Price: Low to High</option>
            <option value="price_desc">Price: High to Low</option>
          </select>
          <select value={maxInr} onChange={(e) => setMaxInr(Number(e.target.value))} className="h-9 rounded-lg border border-[#D1D5DB] px-2.5 text-xs bg-white">
            <option value={5000}>All Budgets</option>
            <option value={1000}>Under ₹1,000</option>
            <option value={1200}>Under ₹1,200</option>
            <option value={1500}>Under ₹1,500</option>
          </select>
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        <button type="button" onClick={() => setCatFilter("ALL")} className={`h-8 px-3.5 rounded-full text-xs font-semibold border ${catFilter === "ALL" ? "bg-[#09090B] text-white border-[#09090B]" : "border-[#D1D5DB] bg-white"}`}>All ({deptProducts.length})</button>
        {categories.map((cat) => (
          <button key={cat} type="button" onClick={() => setCatFilter(cat)} className={`h-8 px-3.5 rounded-full text-xs font-semibold border ${catFilter === cat ? "bg-[#09090B] text-white border-[#09090B]" : "border-[#D1D5DB] bg-white"}`}>
            {cat}
          </button>
        ))}
      </div>

      {!ready ? (
        <div className="py-20 text-center text-sm text-[#525866]">Loading SKRIVOO demo catalogue…</div>
      ) : filtered.length === 0 ? (
        <div className="py-20 text-center text-sm text-[#525866]">No products match these filters.</div>
      ) : (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
          {filtered.map((p) => <ProductCard key={p.id} product={p} />)}
        </div>
      )}
    </div>
  );
}
