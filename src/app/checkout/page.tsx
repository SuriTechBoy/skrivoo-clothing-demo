"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { CheckCircle2, ShieldCheck, X } from "lucide-react";
import { useDemo } from "@/components/DemoProvider";
import { calculateCartPricing, validateCoupon } from "@/lib/demo-db/pricing";
import type { DemoOrder } from "@/lib/demo-db/schema";

const CITIES = ["Tirupati", "Hyderabad", "Bengaluru", "Chennai", "Mumbai", "Delhi", "Visakhapatnam", "Vijayawada"];

export default function CheckoutPage() {
  const { state, checkout } = useDemo();
  const [customerName, setCustomerName] = useState("Arjun Demo");
  const [city, setCity] = useState("Hyderabad");
  const [couponInput, setCouponInput] = useState("");
  const [appliedCode, setAppliedCode] = useState("");
  const [couponFeedback, setCouponFeedback] = useState<{ text: string; tone: "idle" | "ok" | "err" }>({ text: "", tone: "idle" });
  const [redeemPoints, setRedeemPoints] = useState(0);
  const [paymentMethod, setPaymentMethod] = useState<"UPI" | "CARD" | "COD">("UPI");
  const [idempKey] = useState(() => `chk_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`);
  const [completed, setCompleted] = useState<DemoOrder | null>(null);
  const [error, setError] = useState("");

  const cart = useMemo(() => state?.cart || [], [state]);
  const activeCustomer = state?.customers.find((c) => c.id === state.activeCustomerId);
  const maxRedeem = Math.min(activeCustomer?.loyaltyPoints || 0, 500);

  // Authoritative shared integer-paise pricing (identical to engine.ts & bag!)
  const pricing = useMemo(
    () =>
      calculateCartPricing({
        lines: cart.map((c) => ({ pricePaise: c.pricePaise, qty: c.qty })),
        coupons: state?.coupons || [],
        couponCode: appliedCode || undefined,
        availableLoyaltyPoints: activeCustomer?.loyaltyPoints || 0,
        requestedRedeemPoints: redeemPoints,
      }),
    [cart, state?.coupons, appliedCode, activeCustomer?.loyaltyPoints, redeemPoints]
  );

  const handleApplyCoupon = (raw?: string) => {
    const code = (raw ?? couponInput).trim().toUpperCase();
    setCouponInput(code);
    if (!code) {
      setAppliedCode("");
      setCouponFeedback({ text: "Enter a coupon code to apply.", tone: "err" });
      return;
    }
    const res = validateCoupon(state?.coupons || [], code, pricing.subtotalPaise, {
      alreadyAppliedCode: appliedCode || undefined,
    });
    if (res.valid) {
      setAppliedCode(res.coupon?.code || code);
      setCouponFeedback({ text: res.message, tone: "ok" });
    } else {
      setAppliedCode("");
      setCouponFeedback({ text: res.message, tone: "err" });
    }
  };

  if (completed) {
    return (
      <div className="mx-auto max-w-[720px] px-4 py-14 pb-24">
        <div className="rounded-2xl border border-[#BBF7D0] bg-[#F0FDF4] p-8 text-center space-y-4">
          <CheckCircle2 className="w-12 h-12 text-[#16803C] mx-auto" />
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#16803C]">Simulated Payment Successful</p>
          <h1 className="font-anton uppercase text-3xl text-[#09090B]">Order {completed.orderNumber} Confirmed</h1>
          <p className="text-sm text-[#374151]">
            Total Paid: <strong>₹{Math.round(completed.totalPaise / 100).toLocaleString("en-IN")}</strong> · Destination: <strong>{completed.customerCity}</strong> · Loyalty Earned: <strong>+{completed.loyaltyPointsEarned} pts</strong>
          </p>
          {completed.couponCode && (
            <p className="text-xs font-semibold text-[#166534]">
              Coupon {completed.couponCode} saved ₹{Math.round(completed.discountPaise / 100).toLocaleString("en-IN")}
            </p>
          )}
          <p className="text-xs text-[#525866]">Stock was deducted immediately in IndexedDB, synced across tabs, and a simulated WhatsApp receipt was added to the WhatsApp Studio.</p>
          <div className="flex flex-wrap justify-center gap-3 pt-2">
            <Link href="/account/" className="h-10 px-5 rounded-md bg-[#09090B] text-white text-xs font-bold uppercase inline-flex items-center">View Order History</Link>
            <Link href="/whatsapp-sim/" className="h-10 px-5 rounded-md bg-[#16803C] text-white text-xs font-bold uppercase inline-flex items-center">Open WhatsApp Receipt</Link>
            <Link href="/admin/ceo/" className="h-10 px-5 rounded-md border border-[#111318]/25 text-xs font-bold uppercase inline-flex items-center">Check CEO Revenue</Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-[1150px] px-4 md:px-8 py-10 pb-24 space-y-6">
      <div className="border-b border-[#E5E7EB] pb-4">
        <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#D90429]">Client Demonstration — Simulated Payment Only</p>
        <h1 className="font-anton uppercase text-3xl mt-1">Checkout</h1>
      </div>

      {cart.length === 0 ? (
        <div className="py-16 text-center space-y-3 rounded-2xl border border-dashed border-[#D1D5DB]">
          <p className="font-bold">Your bag is empty.</p>
          <Link href="/men/" className="inline-flex h-10 px-5 items-center rounded-md bg-[#09090B] text-white text-xs font-bold uppercase">Add Products</Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div className="lg:col-span-7 space-y-5">
            <div className="rounded-xl border border-[#E5E7EB] p-5 space-y-4">
              <h2 className="font-outfit font-bold text-base">Customer &amp; Pan-India Delivery</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <label className="text-xs space-y-1">
                  <span className="font-semibold text-[#525866]">Full Name</span>
                  <input value={customerName} onChange={(e) => setCustomerName(e.target.value)} className="w-full h-10 rounded-lg border border-[#D1D5DB] px-3 text-sm" />
                </label>
                <label className="text-xs space-y-1">
                  <span className="font-semibold text-[#525866]">Delivery City (Pan-India)</span>
                  <select value={city} onChange={(e) => setCity(e.target.value)} className="w-full h-10 rounded-lg border border-[#D1D5DB] px-3 text-sm bg-white">
                    {CITIES.map((c) => <option key={c} value={c}>{c}</option>)}
                  </select>
                </label>
              </div>
              <p className="text-[11px] text-[#525866]">Dispatched from SKRIVOO Tirupati Flagship. Hyderabad is supported as a customer delivery destination.</p>
            </div>

            <div className="rounded-xl border border-[#E5E7EB] p-5 space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="font-outfit font-bold text-base">Coupons &amp; Loyalty Points</h2>
                <Link href="/offers/" className="text-xs font-bold text-[#D90429] hover:underline">View Offers →</Link>
              </div>
              <div className="flex flex-wrap gap-2">
                <input
                  value={couponInput}
                  onChange={(e) => {
                    const v = e.target.value.toUpperCase();
                    setCouponInput(v);
                    if (!v.trim()) {
                      setAppliedCode("");
                      setCouponFeedback({ text: "", tone: "idle" });
                    }
                  }}
                  onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); handleApplyCoupon(); } }}
                  placeholder="AFTERDARK10 or SHIVA200"
                  aria-label="Coupon code"
                  className="flex-1 min-w-[160px] h-10 rounded-lg border border-[#D1D5DB] px-3 text-xs font-mono"
                />
                <button type="button" data-testid="coupon-apply-btn" onClick={() => handleApplyCoupon()} className="h-10 px-4 rounded-lg bg-[#09090B] text-white text-xs font-bold hover:bg-[#D90429]">
                  Apply
                </button>
                <button type="button" onClick={() => handleApplyCoupon("AFTERDARK10")} className="h-10 px-3 rounded-lg border border-[#D1D5DB] text-xs font-semibold hover:bg-[#F3F4F6]">Use AFTERDARK10</button>
                <button type="button" onClick={() => handleApplyCoupon("SHIVA200")} className="h-10 px-3 rounded-lg border border-[#D1D5DB] text-xs font-semibold hover:bg-[#F3F4F6]">Use SHIVA200</button>
              </div>
              {couponFeedback.text && (
                <div
                  role="alert"
                  data-testid="coupon-feedback"
                  className={`flex items-center justify-between gap-2 rounded-lg px-3 py-2 text-xs font-semibold ${
                    couponFeedback.tone === "ok"
                      ? "bg-[#F0FDF4] text-[#166534] border border-[#BBF7D0]"
                      : "bg-[#FEF2F2] text-[#B91C1C] border border-[#FECACA]"
                  }`}
                >
                  <span>{couponFeedback.text}</span>
                  {appliedCode && (
                    <button
                      type="button"
                      onClick={() => { setAppliedCode(""); setCouponInput(""); setCouponFeedback({ text: "Coupon removed.", tone: "idle" }); }}
                      aria-label="Remove coupon"
                      className="p-0.5 hover:opacity-75"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              )}
              <div className="flex items-center justify-between pt-2 text-xs">
                <span>Available Loyalty Points: <strong>{activeCustomer?.loyaltyPoints || 0} pts</strong> (1 pt = ₹1)</span>
                <input
                  type="number"
                  min={0}
                  max={maxRedeem}
                  value={redeemPoints}
                  onChange={(e) => setRedeemPoints(Math.min(maxRedeem, Math.max(0, Number(e.target.value) || 0)))}
                  className="w-24 h-8 rounded border border-[#D1D5DB] px-2 text-right"
                />
              </div>
            </div>

            <div className="rounded-xl border border-[#E5E7EB] p-5 space-y-3">
              <h2 className="font-outfit font-bold text-base">Simulated Payment Method</h2>
              <div className="grid grid-cols-3 gap-2.5">
                {(["UPI", "CARD", "COD"] as const).map((m) => (
                  <button key={m} type="button" onClick={() => setPaymentMethod(m)} className={`h-11 rounded-lg border text-xs font-bold ${paymentMethod === m ? "bg-[#09090B] text-white border-[#09090B]" : "border-[#D1D5DB]"}`}>
                    {m === "COD" ? "Cash on Delivery" : m}
                  </button>
                ))}
              </div>
              <p className="text-[11px] text-[#525866] flex items-center gap-1.5"><ShieldCheck className="w-3.5 h-3.5 text-[#16803C]" /> No real money is charged. Payment completes strictly in browser IndexedDB.</p>
            </div>
          </div>

          <div className="lg:col-span-5">
            <div className="rounded-2xl border border-[#E5E7EB] bg-[#F6F7F9] p-5 space-y-4">
              <h2 className="font-outfit font-bold text-base">Bag Items ({cart.length})</h2>
              <div className="space-y-2.5 max-h-60 overflow-y-auto">
                {cart.map((c) => (
                  <div key={c.variantId} className="flex items-center gap-3 text-xs">
                    <img src={c.imageUrl} alt={c.title} className="w-11 h-14 rounded object-cover bg-white" />
                    <div className="flex-1 min-w-0">
                      <p className="font-semibold truncate">{c.title}</p>
                      <p className="text-[#525866]">{c.colour} · {c.size} × {c.qty}</p>
                    </div>
                    <span className="font-bold tabular-nums">₹{Math.round((c.pricePaise * c.qty) / 100).toLocaleString("en-IN")}</span>
                  </div>
                ))}
              </div>
              <div className="border-t border-[#D1D5DB] pt-3 space-y-1.5 text-xs">
                <div className="flex justify-between"><span>Subtotal</span><span className="tabular-nums">₹{Math.round(pricing.subtotalPaise / 100).toLocaleString("en-IN")}</span></div>
                {pricing.couponDiscountPaise > 0 && (
                  <div className="flex justify-between text-[#16803C] font-semibold">
                    <span>Coupon ({pricing.couponCode})</span>
                    <span className="tabular-nums">−₹{Math.round(pricing.couponDiscountPaise / 100).toLocaleString("en-IN")}</span>
                  </div>
                )}
                {pricing.loyaltyDiscountPaise > 0 && (
                  <div className="flex justify-between text-[#16803C] font-semibold">
                    <span>Loyalty Redeemed ({pricing.loyaltyPointsRedeemed} pts)</span>
                    <span className="tabular-nums">−₹{Math.round(pricing.loyaltyDiscountPaise / 100).toLocaleString("en-IN")}</span>
                  </div>
                )}
                <div className="flex justify-between"><span>Shipping (Pan-India)</span><span>{pricing.shippingPaise === 0 ? "FREE" : `₹${Math.round(pricing.shippingPaise / 100)}`}</span></div>
                <div className="border-t border-[#D1D5DB] pt-2 flex justify-between text-sm font-extrabold">
                  <span>Payable Total</span>
                  <span data-testid="checkout-payable-total" className="tabular-nums">₹{Math.round(pricing.totalPaise / 100).toLocaleString("en-IN")}</span>
                </div>
              </div>
              {error && <p className="text-xs text-[#B91C1C] font-semibold">{error}</p>}
              <button
                type="button"
                data-testid="checkout-submit-btn"
                onClick={() => {
                  const res = checkout({
                    customerName: customerName.trim() || "Guest Demo",
                    city,
                    couponCode: pricing.couponCode || undefined,
                    redeemPoints: pricing.loyaltyPointsRedeemed,
                    paymentMethod,
                    idempotencyKey: idempKey,
                  });
                  if (res.ok) setCompleted(res.order);
                  else setError(res.error);
                }}
                className="w-full h-12 rounded-md bg-[#D90429] text-white text-xs font-bold uppercase tracking-wider hover:bg-[#B80323]"
              >
                Place Simulated Order · ₹{Math.round(pricing.totalPaise / 100).toLocaleString("en-IN")}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
