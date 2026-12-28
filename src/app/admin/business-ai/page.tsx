"use client";

import React, { useState } from "react";
import Link from "next/link";
import { ArrowLeft, Send, Sparkles } from "lucide-react";
import { useDemo } from "@/components/DemoProvider";
import { runBrowserBusinessAi } from "@/lib/demo-db/ai";
import type { DatasetMode } from "@/lib/demo-db/schema";

const SUGGESTED = [
  "What is our net profit and margin?",
  "How is our Tirupati inventory health?",
  "Which product is selling the most?",
  "Compare own manufacturing vs external wholesale",
  "Give me an executive revenue snapshot",
];

export default function BusinessAiPage() {
  const { state } = useDemo();
  const [mode, setMode] = useState<DatasetMode>("SAMPLE_12M");
  const [query, setQuery] = useState("");
  const [history, setHistory] = useState<{ q: string; res: ReturnType<typeof runBrowserBusinessAi> }[]>([]);

  const ask = (text: string) => {
    if (!state || !text.trim()) return;
    const res = runBrowserBusinessAi(state, text, mode);
    setHistory((prev) => [{ q: text, res }, ...prev]);
    setQuery("");
  };

  return (
    <div className="mx-auto max-w-[1150px] px-4 py-8 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E5E7EB] pb-4">
        <div>
          <Link href="/admin/ceo/" className="text-xs font-semibold text-[#525866] inline-flex items-center gap-1 hover:text-[#09090B] mb-1">
            <ArrowLeft className="w-3.5 h-3.5" /> Back to CEO Dashboard
          </Link>
          <h1 className="font-anton uppercase text-3xl flex items-center gap-2"><Sparkles className="w-6 h-6 text-[#D90429]" /> SKRIVOO Business AI</h1>
          <p className="text-xs text-[#525866]">Ask about sales, profit, inventory, top sellers & manufacturing margins · Tirupati single store.</p>
        </div>
        <div className="inline-flex rounded-lg border border-[#D1D5DB] overflow-hidden bg-white">
          <button type="button" onClick={() => setMode("SAMPLE_12M")} className={`px-3 py-2 text-xs font-bold ${mode === "SAMPLE_12M" ? "bg-[#09090B] text-white" : "text-[#525866]"}`}>Demo Business Data</button>
          <button type="button" onClick={() => setMode("LIVE_LOCAL")} className={`px-3 py-2 text-xs font-bold ${mode === "LIVE_LOCAL" ? "bg-[#D90429] text-white" : "text-[#525866]"}`}>Current Store Data</button>
        </div>
      </div>

      <form onSubmit={(e) => { e.preventDefault(); ask(query); }} className="flex gap-2">
        <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Ask about net profit, low stock, top sellers, or sourcing margins…" className="flex-1 h-11 rounded-xl border border-[#D1D5DB] px-4 text-sm bg-white" />
        <button type="submit" className="h-11 px-5 rounded-xl bg-[#09090B] text-white text-xs font-bold uppercase inline-flex items-center gap-1.5 hover:bg-[#D90429]">
          <Send className="w-4 h-4" /> Ask
        </button>
      </form>

      <div className="flex flex-wrap gap-2">
        {SUGGESTED.map((s) => (
          <button key={s} type="button" onClick={() => ask(s)} className="px-3 py-1.5 rounded-full border border-[#D1D5DB] bg-white text-xs font-semibold hover:border-[#D90429]">
            {s}
          </button>
        ))}
      </div>

      <div className="space-y-4">
        {history.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-[#D1D5DB] p-12 text-center text-xs text-[#525866]">
            Select a quick prompt above to analyze <strong>{mode === "SAMPLE_12M" ? "Demo Business Data" : "Current Store Data"}</strong> instantly inside your browser.
          </div>
        ) : history.map((item, idx) => (
          <div key={idx} className="rounded-2xl border border-[#E5E7EB] bg-white p-5 space-y-3">
            <p className="text-xs font-semibold text-[#525866]">Q: {item.q}</p>
            <h2 className="font-outfit font-bold text-lg">{item.res.headline}</h2>
            <p className="text-sm text-[#374151]">{item.res.summary}</p>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-1">
              {item.res.metrics.map(([k, v]) => (
                <div key={k} className="rounded-lg bg-[#F6F7F9] border border-[#E5E7EB] p-3">
                  <p className="text-[10px] uppercase tracking-wider text-[#525866] font-semibold">{k}</p>
                  <p className="font-outfit font-extrabold text-base tabular-nums mt-0.5">{v}</p>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
