"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Clock, Send, Trash2, UserCheck, Bot } from "lucide-react";
import { useDemo } from "@/components/DemoProvider";

const QUICK_PROMPTS = [
  "Show gym wear",
  "Black shirts under ₹1,200",
  "Show oversized t-shirts",
  "gym ki veskune shirts chupinchu",
  "Track my order",
  "STOP",
  "START",
];

export default function WhatsAppSimPage() {
  const { state, sendWhatsApp, toggleWaConsent, toggleWaHuman, clearWaThread, advanceDemoClock, triggerAbandonedCartReminder } = useDemo();
  const threads = state?.waThreads || [];
  const [selectedId, setSelectedId] = useState<string>("");
  const activeThread = threads.find((t) => t.id === selectedId) || threads[0];
  const [draft, setDraft] = useState("");

  if (!activeThread) {
    return <div className="py-20 text-center text-sm text-[#525866]">Loading WhatsApp Studio…</div>;
  }

  return (
    <div className="mx-auto max-w-[1600px] px-2 sm:px-4 md:px-6 py-4">
      <div className="rounded-2xl border border-[#D1D5DB] overflow-hidden bg-white shadow-sm grid grid-cols-1 lg:grid-cols-12 min-h-[78vh]">
        {/* Pane 1: Threads */}
        <aside className="lg:col-span-3 border-r border-[#E5E7EB] bg-[#F8F9FA] flex flex-col">
          <div className="p-3.5 bg-[#075E54] text-white flex items-center justify-between">
            <div>
              <p className="font-outfit font-bold text-sm">SKRIVOO WhatsApp Studio</p>
              <p className="text-[10px] text-white/80">Simulated · Client Demo Only</p>
            </div>
            <span className="text-[10px] font-bold bg-white/20 px-2 py-0.5 rounded-full">+{state?.demoClockOffsetMins || 0}m</span>
          </div>
          <div className="p-2 border-b border-[#E5E7EB] flex flex-wrap gap-1.5">
            <button type="button" onClick={() => advanceDemoClock(30)} className="px-2 py-1 rounded bg-white border border-[#D1D5DB] text-[10px] font-semibold inline-flex items-center gap-1"><Clock className="w-3 h-3" /> +30m</button>
            <button type="button" onClick={() => advanceDemoClock(360)} className="px-2 py-1 rounded bg-white border border-[#D1D5DB] text-[10px] font-semibold">+6h</button>
            <button type="button" onClick={() => advanceDemoClock(1440)} className="px-2 py-1 rounded bg-white border border-[#D1D5DB] text-[10px] font-semibold">+24h</button>
            <button type="button" onClick={triggerAbandonedCartReminder} className="px-2 py-1 rounded bg-[#FEF3C7] text-[#92400E] border border-[#FDE68A] text-[10px] font-bold">Send Cart Reminder</button>
          </div>
          <div className="flex-1 overflow-y-auto divide-y divide-[#E5E7EB]">
            {threads.map((t) => (
              <button
                key={t.id} type="button" onClick={() => setSelectedId(t.id)}
                className={`w-full text-left p-3 hover:bg-white ${activeThread.id === t.id ? "bg-white border-l-4 border-[#16803C]" : ""}`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold text-xs truncate">{t.customerName}</span>
                  <span className={`text-[9px] font-bold px-1.5 py-0.5 rounded ${t.optedIn ? "bg-[#DCFCE7] text-[#166534]" : "bg-[#FEE2E2] text-[#991B1B]"}`}>
                    {t.optedIn ? "OPT-IN" : "STOP"}
                  </span>
                </div>
                <p className="text-[11px] text-[#525866] truncate mt-0.5">{t.messages[t.messages.length - 1]?.body}</p>
              </button>
            ))}
          </div>
        </aside>

        {/* Pane 2: Chat Stream */}
        <section aria-label="WhatsApp conversation thread" className="lg:col-span-6 flex flex-col bg-[#ECE5DD]">
          <div className="px-4 py-3 bg-[#075E54] text-white flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="font-bold text-sm">{activeThread.customerName}</p>
              <p className="text-[11px] text-white/80">{activeThread.phone} · {activeThread.humanHandling ? "Human Staff Mode" : "Automated AI Active"}</p>
            </div>
            <div className="flex gap-1.5">
              <button type="button" onClick={() => toggleWaHuman(activeThread.id, !activeThread.humanHandling)} className="px-2.5 py-1 rounded bg-white/15 text-[10px] font-bold inline-flex items-center gap-1">
                {activeThread.humanHandling ? <><Bot className="w-3 h-3" /> Resume AI</> : <><UserCheck className="w-3 h-3" /> Staff Takeover</>}
              </button>
              <button type="button" onClick={() => clearWaThread(activeThread.id)} className="px-2.5 py-1 rounded bg-white/15 text-[10px] font-bold inline-flex items-center gap-1">
                <Trash2 className="w-3 h-3" /> Clear
              </button>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto p-4 space-y-3 max-h-[56vh]">
            {activeThread.messages.map((m) => (
              <div key={m.id} className={`flex ${m.direction === "INBOUND" ? "justify-end" : "justify-start"}`}>
                <div className={`max-w-[85%] rounded-xl px-3 py-2 text-xs shadow-sm space-y-2 ${m.direction === "INBOUND" ? "bg-[#DCF8C6] text-[#111318]" : "bg-white text-[#111318]"}`}>
                  <p className="whitespace-pre-line">{m.body}</p>
                  {m.products && m.products.length > 0 && (
                    <div className="grid grid-cols-2 gap-2 pt-1">
                      {m.products.map((prod) => (
                        <Link
                          key={prod.styleCode}
                          href={`/product/?slug=${encodeURIComponent(prod.slug)}`}
                          className="rounded-lg border border-[#E5E7EB] overflow-hidden bg-[#FAFAFA] block hover:border-[#16803C]"
                        >
                          <img src={prod.imageUrl} alt={prod.title} className="w-full h-24 object-cover object-top" />
                          <div className="p-1.5">
                            <p className="font-bold text-[10px] leading-tight line-clamp-1">{prod.title}</p>
                            <p className="text-[10px] text-[#16803C] font-extrabold tabular-nums">₹{Math.round(prod.pricePaise / 100).toLocaleString("en-IN")}</p>
                            <p className="text-[9px] text-[#525866] truncate">{prod.department} · {prod.category}</p>
                          </div>
                        </Link>
                      ))}
                    </div>
                  )}
                  <p className="text-[9px] text-[#6B7280] text-right">{m.eventType}</p>
                </div>
              </div>
            ))}
          </div>

          <div className="p-2.5 bg-[#F0F2F5] border-t border-[#D1D5DB] space-y-2">
            <div className="flex flex-wrap gap-1.5">
              {QUICK_PROMPTS.map((q) => (
                <button key={q} type="button" onClick={() => sendWhatsApp(activeThread.id, q)} className="px-2.5 py-1 rounded-full bg-white border border-[#D1D5DB] text-[10px] font-semibold hover:border-[#16803C]">
                  {q}
                </button>
              ))}
            </div>
            <form
              onSubmit={(e) => { e.preventDefault(); if (draft.trim()) { sendWhatsApp(activeThread.id, draft); setDraft(""); } }}
              className="flex gap-2"
            >
              <input value={draft} onChange={(e) => setDraft(e.target.value)} placeholder="Type message in English, Telugu, Tenglish, or Hindi…" className="flex-1 h-10 rounded-full border border-[#D1D5DB] px-4 text-xs bg-white" />
              <button type="submit" className="w-10 h-10 rounded-full bg-[#16803C] text-white inline-flex items-center justify-center"><Send className="w-4 h-4" /></button>
            </form>
          </div>
        </section>

        {/* Pane 3: Consent & Context */}
        <aside className="lg:col-span-3 border-l border-[#E5E7EB] p-4 space-y-4 bg-[#FAFAFA]">
          <h3 className="font-outfit font-bold text-sm">Customer Controls</h3>
          <div className="rounded-xl bg-white border border-[#E5E7EB] p-3 space-y-2 text-xs">
            <p className="flex justify-between"><span className="text-[#525866]">Promotional Opt-In</span><strong className={activeThread.optedIn ? "text-[#16803C]" : "text-[#B91C1C]"}>{activeThread.optedIn ? "Yes" : "Opted Out"}</strong></p>
            <button
              type="button"
              onClick={() => toggleWaConsent(activeThread.id, !activeThread.optedIn)}
              className="w-full h-8 rounded-md border border-[#D1D5DB] text-[11px] font-bold hover:bg-[#F3F4F6]"
            >
              {activeThread.optedIn ? "Simulate STOP (Opt-Out)" : "Simulate START (Opt-In)"}
            </button>
          </div>
          <div className="rounded-xl bg-white border border-[#E5E7EB] p-3 space-y-1.5 text-xs">
            <p className="font-bold">AI Filter Context</p>
            <p className="text-[#525866]">Department: <strong className="text-[#09090B]">{activeThread.lastDepartment || "None"}</strong></p>
            <p className="text-[#525866]">Category: <strong className="text-[#09090B]">{activeThread.lastCategory || "None"}</strong></p>
            <p className="text-[#525866]">Max Budget: <strong className="text-[#09090B]">{activeThread.lastMaxPricePaise ? `₹${activeThread.lastMaxPricePaise / 100}` : "Any"}</strong></p>
          </div>
          <div className="text-[11px] text-[#525866] leading-relaxed">
            Strict primary-department isolation ensures asking for <strong>Gym Wear</strong> never returns Perfumes or unrelated cross-listed accessories.
          </div>
        </aside>
      </div>
    </div>
  );
}
