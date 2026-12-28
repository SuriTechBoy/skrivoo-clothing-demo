"use client";

import React, { useMemo, useState } from "react";
import { Search as SearchIcon } from "lucide-react";
import { useDemo } from "@/components/DemoProvider";
import { ProductCard } from "@/components/ProductCard";

export default function SearchPage() {
  const { state } = useDemo();
  const [q, setQ] = useState("");
  const results = useMemo(() => {
    if (!state) return [];
    const term = q.trim().toLowerCase();
    return state.products
      .filter((p) => p.status === "PUBLISHED" && p.photoVerified)
      .filter((p) => !term || `${p.title} ${p.department} ${p.category} ${p.styleCode}`.toLowerCase().includes(term))
      .slice(0, 24);
  }, [state, q]);

  return (
    <div className="mx-auto max-w-[1400px] px-4 md:px-8 py-10 pb-20 space-y-6">
      <div className="space-y-2">
        <h1 className="font-anton uppercase text-3xl">Search Catalogue</h1>
        <div className="relative max-w-xl">
          <SearchIcon className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-[#525866]" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search shirts, cargos, sneakers, gym wear, SKU…" className="w-full h-11 rounded-xl border border-[#D1D5DB] pl-10 pr-4 text-sm" />
        </div>
        <p className="text-xs text-[#525866]">{results.length} verified style(s) shown</p>
      </div>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {results.map((p) => <ProductCard key={p.id} product={p} />)}
      </div>
    </div>
  );
}
