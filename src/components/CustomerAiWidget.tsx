"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Send, Sparkles, Trash2, X } from "lucide-react";
import { useDemo } from "./DemoProvider";
import { runBrowserCustomerAi, type DemoAiResult } from "@/lib/demo-db/ai";

interface Turn {
  role: "user" | "ai";
  text: string;
  products?: DemoAiResult["products"];
}

export function CustomerAiWidget() {
  const pathname = usePathname();
  const { state } = useDemo();
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState("");
  const [ctx, setCtx] = useState<DemoAiResult["context"]>({});
  const [turns, setTurns] = useState<Turn[]>([
    {
      role: "ai",
      text: "Hi! Ask SKRIVOO AI in English, తెలుగు, Tenglish, or हिन्दी for gym wear, black shirts, sneakers, budgets, or order tracking.",
    },
  ]);

  if (pathname?.startsWith("/admin") || pathname?.startsWith("/pos") || pathname?.startsWith("/whatsapp-sim")) {
    return null;
  }

  function ask(msgOverride?: string) {
    if (!state) return;
    const text = (msgOverride ?? input).trim();
    if (!text) return;
    const res = runBrowserCustomerAi(state, text, ctx);
    setCtx(res.context);
    setTurns((prev) => [...prev, { role: "user", text }, { role: "ai", text: res.reply, products: res.products }]);
    if (!msgOverride) setInput("");
  }

  const isHome = pathname === "/";

  return (
    <div className={`fixed ${isHome ? "bottom-[88px] md:bottom-14" : "bottom-4 md:bottom-14"} right-4 md:right-5 z-30 font-jakarta`}>
      {!open ? (
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label="Open SKRIVOO AI"
          className="h-11 px-4 rounded-full bg-[#09090B] text-white border border-white/20 shadow-2xl inline-flex items-center gap-2 text-[12px] font-bold tracking-wider hover:bg-[#D90429] transition-colors"
        >
          <Sparkles className="w-4 h-4 text-[#D90429] group-hover:text-white" />
          <span className="hidden sm:inline">SKRIVOO AI</span>
        </button>
      ) : (
        <div className="w-[340px] sm:w-[370px] max-w-[calc(100vw-24px)] h-[490px] bg-white border border-[#E5E7EB] rounded-2xl shadow-2xl flex flex-col overflow-hidden">
          <div className="px-4 py-3 bg-[#09090B] text-white flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-[#D4B483]" />
              <div>
                <p className="text-[13px] font-bold leading-tight">SKRIVOO AI Stylist</p>
                <p className="text-[10px] text-white/70">EN · తెలుగు · हिन्दी · Demo Mode</p>
              </div>
            </div>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => {
                  setCtx({});
                  setTurns([{ role: "ai", text: "Chat cleared! Ask for gym wear, black shirts, footwear, or offers." }]);
                }}
                aria-label="Clear chat"
                className="p-1.5 text-white/75 hover:text-white"
              >
                <Trash2 className="w-4 h-4" />
              </button>
              <button type="button" onClick={() => setOpen(false)} aria-label="Close AI" className="p-1.5 text-white/75 hover:text-white">
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto p-3 space-y-2.5 bg-[#F8F9FA] text-[12px]">
            {turns.map((t, idx) => (
              <div key={idx} className={`flex flex-col ${t.role === "user" ? "items-end" : "items-start"} gap-1.5`}>
                <div className={`max-w-[88%] rounded-xl px-3 py-2 leading-relaxed ${t.role === "user" ? "bg-[#09090B] text-white" : "bg-white border border-[#E5E7EB] text-[#111318]"}`}>
                  {t.text}
                </div>
                {t.products && t.products.length > 0 && (
                  <div className="w-full space-y-1.5">
                    {t.products.map((p) => (
                      <Link
                        key={p.styleCode}
                        href={`/product/?slug=${encodeURIComponent(p.slug)}`}
                        onClick={() => setOpen(false)}
                        className="flex items-center gap-2.5 bg-white border border-[#E5E7EB] rounded-lg p-1.5 hover:border-[#09090B]"
                      >
                        <img src={p.imageUrl} alt={p.title} className="w-11 h-14 object-cover object-top rounded shrink-0" />
                        <div className="min-w-0 flex-1">
                          <p className="text-[10px] font-bold uppercase text-[#D90429] truncate">{p.department} · {p.category}</p>
                          <p className="text-[12px] font-bold truncate">{p.title}</p>
                          <p className="text-[11px] font-bold tabular-nums">₹{Math.round(p.pricePaise / 100).toLocaleString("en-IN")}</p>
                        </div>
                      </Link>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>

          <div className="px-2.5 py-2 border-t border-[#E5E7EB] flex flex-wrap gap-1 bg-white">
            {["Show gym wear", "Black shirts under ₹1500", "Show sneakers", "Track my order"].map((q) => (
              <button key={q} type="button" onClick={() => ask(q)} className="px-2 py-1 rounded-full bg-[#F3F4F6] text-[10px] font-semibold hover:bg-[#09090B] hover:text-white">
                {q}
              </button>
            ))}
          </div>

          <form onSubmit={(e) => { e.preventDefault(); ask(); }} className="p-2.5 border-t border-[#E5E7EB] flex gap-2 bg-white">
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask in EN, Telugu, or Hindi…"
              className="flex-1 h-9 rounded-full border border-[#D1D5DB] px-3 text-[12px] focus:border-[#09090B]"
            />
            <button type="submit" aria-label="Send" className="w-9 h-9 rounded-full bg-[#09090B] text-white flex items-center justify-center hover:bg-[#D90429]">
              <Send className="w-3.5 h-3.5" />
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
