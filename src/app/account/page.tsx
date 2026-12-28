"use client";

import React from "react";
import Link from "next/link";
import { Award, Bell, Package, RotateCcw } from "lucide-react";
import { useDemo } from "@/components/DemoProvider";

export default function AccountPage() {
  const { state, setOrderStatus, markNotificationsRead, clearNotifications } = useDemo();
  const customer = state?.customers.find((c) => c.id === state.activeCustomerId);
  const orders = state?.orders || [];
  const custNotes = state?.notifications.filter((n) => n.audience === "CUSTOMER") || [];
  const loyalty = state?.loyaltyTxs.filter((l) => l.customerId === customer?.id) || [];

  return (
    <div className="mx-auto max-w-[1250px] px-4 md:px-8 py-10 space-y-8">
      <div className="border-b border-[#E5E7EB] pb-4 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#D90429]">Client Demonstration Account</p>
          <h1 className="font-anton uppercase text-3xl mt-1">{customer?.name || "Demo Customer"}</h1>
          <p className="text-xs text-[#525866]">{customer?.city} · Loyalty Balance: <strong>{customer?.loyaltyPoints || 0} pts</strong></p>
        </div>
        <div className="flex gap-2">
          <Link href="/bag/" className="h-9 px-4 rounded-md bg-[#09090B] text-white text-xs font-bold uppercase inline-flex items-center">Open Bag</Link>
          <Link href="/whatsapp-sim/" className="h-9 px-4 rounded-md border border-[#D1D5DB] text-xs font-bold uppercase inline-flex items-center">WhatsApp Receipts</Link>
        </div>
      </div>

      {/* Orders & Tracking */}
      <section className="space-y-3">
        <h2 className="font-outfit font-bold text-lg flex items-center gap-2"><Package className="w-5 h-5 text-[#D90429]" /> Orders & Tracking ({orders.length})</h2>
        {orders.length === 0 ? (
          <div className="rounded-xl border border-dashed border-[#D1D5DB] p-8 text-center text-xs text-[#525866]">
            No orders placed in this demo browser yet. Complete a simulated checkout to see tracking milestones, invoices, and loyalty rewards here.
          </div>
        ) : (
          <div className="space-y-3">
            {orders.map((o) => (
              <div key={o.id} className="rounded-xl border border-[#E5E7EB] p-4 bg-white space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="font-outfit font-bold text-sm">{o.orderNumber} <span className="text-xs font-normal text-[#525866]">· {o.channel === "ONLINE" ? "Online" : "Tirupati POS"} · {o.customerCity}</span></p>
                    <p className="text-xs text-[#525866]">{new Date(o.createdAt).toLocaleString("en-IN", { timeZone: "Asia/Kolkata" })} IST · {o.paymentMethod}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-[#F3F4F6] text-[#111318]">{o.status}</span>
                    <span className="font-extrabold text-sm tabular-nums">₹{Math.round(o.totalPaise / 100).toLocaleString("en-IN")}</span>
                  </div>
                </div>
                <div className="flex flex-wrap gap-2">
                  {o.items.map((it) => (
                    <div key={`${o.id}-${it.variantId}`} className="flex items-center gap-2 rounded-lg border border-[#E5E7EB] px-2.5 py-1.5 text-xs bg-[#FAFAFA]">
                      <img src={it.imageUrl} alt={it.title} className="w-7 h-9 rounded object-cover" />
                      <span>{it.title} ({it.size} × {it.qty})</span>
                    </div>
                  ))}
                </div>
                {o.status !== "REFUNDED" && o.status !== "RETURN_REQUESTED" && o.status !== "CANCELLED" && (
                  <button
                    type="button"
                    onClick={() => setOrderStatus(o.id, "RETURN_REQUESTED")}
                    className="h-8 px-3 rounded-md border border-[#D1D5DB] text-xs font-semibold inline-flex items-center gap-1 hover:border-[#D90429] hover:text-[#D90429]"
                  >
                    <RotateCcw className="w-3.5 h-3.5" /> Request Return (Demo)
                  </button>
                )}
              </div>
            ))}
          </div>
        )}
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Notifications */}
        <section className="rounded-xl border border-[#E5E7EB] p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="font-outfit font-bold text-base flex items-center gap-2"><Bell className="w-4 h-4 text-[#D90429]" /> Notifications ({custNotes.filter((n) => !n.read).length} unread)</h2>
            <div className="flex gap-2">
              <button type="button" onClick={() => markNotificationsRead("CUSTOMER")} className="text-[11px] font-semibold text-[#16803C] hover:underline">Mark all read</button>
              <button type="button" onClick={() => clearNotifications("CUSTOMER")} className="text-[11px] font-semibold text-[#525866] hover:underline">Clear</button>
            </div>
          </div>
          <div className="space-y-2 max-h-64 overflow-y-auto">
            {custNotes.length === 0 ? <p className="text-xs text-[#525866]">No notifications.</p> : custNotes.map((n) => (
              <div key={n.id} className={`rounded-lg border p-3 text-xs ${n.read ? "border-[#E5E7EB] bg-white" : "border-[#D90429]/40 bg-[#FFF5F5]"}`}>
                <p className="font-bold">{n.title}</p>
                <p className="text-[#525866] mt-0.5">{n.body}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Loyalty */}
        <section className="rounded-xl border border-[#E5E7EB] p-5 space-y-3">
          <h2 className="font-outfit font-bold text-base flex items-center gap-2"><Award className="w-4 h-4 text-[#D90429]" /> Loyalty Ledger</h2>
          <div className="space-y-2 max-h-64 overflow-y-auto">
            {loyalty.length === 0 ? <p className="text-xs text-[#525866]">No loyalty events yet.</p> : loyalty.map((l) => (
              <div key={l.id} className="flex items-center justify-between border-b border-[#F3F4F6] pb-2 text-xs">
                <div>
                  <p className="font-semibold">{l.note}</p>
                  <p className="text-[#525866] text-[11px]">{l.type}</p>
                </div>
                <span className={`font-bold tabular-nums ${l.points >= 0 ? "text-[#16803C]" : "text-[#B91C1C]"}`}>
                  {l.points >= 0 ? "+" : ""}{l.points} pts
                </span>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
