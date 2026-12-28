"use client";

import React, { useMemo, useState } from "react";
import { useDemo } from "@/components/DemoProvider";
import { ProductCard } from "@/components/ProductCard";

export default function NewArrivalsPage() {
  const { state, ready } = useDemo();
  const [dept, setDept] = useState("ALL");

  const arrivals = useMemo(() => {
    if (!state) return [];
    const list = state.products.filter((p) => p.status === "PUBLISHED" && p.photoVerified && p.isNewArrival);
    const pool = list.length > 0 ? list : state.products.filter((p) => p.status === "PUBLISHED" && p.photoVerified);
    return dept === "ALL" ? pool : pool.filter((p) => p.department === dept);
  }, [state, dept]);

  return (
    <div className="mx-auto max-w-[1600px] px-4 md:px-8 lg:px-14 py-10 pb-20 space-y-6">
      <div className="border-b border-[#E5E7EB] pb-5 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#D90429]">Fresh Drops · Tirupati Flagship</p>
          <h1 className="font-anton uppercase text-3xl sm:text-4xl mt-1">New Arrivals</h1>
          <p className="text-[13px] text-[#525866] mt-1">{arrivals.length} photo-verified latest styles in stock</p>
        </div>
        <div className="flex flex-wrap gap-2">
          {["ALL", "Men", "Footwear", "Accessories", "Gym Wear"].map((d) => (
            <button key={d} type="button" onClick={() => setDept(d)} className={`h-8 px-3.5 rounded-full text-xs font-semibold border ${dept === d ? "bg-[#09090B] text-white border-[#09090B]" : "border-[#D1D5DB] bg-white"}`}>{d}</button>
          ))}
        </div>
      </div>

      {!ready ? (
        <div className="py-20 text-center text-sm text-[#525866]">Loading new arrivals…</div>
      ) : arrivals.length === 0 ? (
        <div className="py-20 text-center text-sm text-[#525866]">No new arrivals in this department right now.</div>
      ) : (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
          {arrivals.map((p) => <ProductCard key={p.id} product={p} />)}
        </div>
      )}
    </div>
  );
}
