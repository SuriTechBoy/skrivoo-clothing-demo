"use client";

import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import type { DemoExpense, DemoHeroOverride, DemoOrder, DemoProduct, DemoState, DemoSupplier, DemoVyaparSync, PaymentSplit } from "@/lib/demo-db/schema";
import {
  applyAddExpense,
  applyBatchStockReceive,
  applyCreateProduct,
  applyOnlineCheckout,
  applyOrderStatusChange,
  applyPosSale,
  applyStockAdjustment,
  cloneState,
  findVariant,
  getPrimaryImage,
  loadDemoState,
  persistAndBroadcast,
  resetDemoStorageOnly,
  subscribeCrossTab,
  type CsvReceivePreview,
} from "@/lib/demo-db/engine";
import { runBrowserCustomerAi } from "@/lib/demo-db/ai";

interface ToastMsg {
  id: string;
  text: string;
  tone: "ok" | "warn" | "err";
}

interface DemoContextValue {
  ready: boolean;
  state: DemoState | null;
  toast: (text: string, tone?: "ok" | "warn" | "err") => void;
  addToBag: (variantId: string, qty?: number) => { ok: boolean; error?: string };
  updateBagQty: (variantId: string, qty: number) => void;
  removeFromBag: (variantId: string) => void;
  toggleWishlist: (productId: string) => void;
  checkout: (opts: { customerName: string; city: string; couponCode?: string; redeemPoints?: number; paymentMethod: "UPI" | "CARD" | "COD"; idempotencyKey: string }) => { ok: true; order: DemoOrder } | { ok: false; error: string };
  quickOnlineBuy: (opts: { variantId: string; qty?: number; customerName?: string; city?: string }) => { ok: true; order: DemoOrder } | { ok: false; error: string };
  posSale: (opts: { lines: { variantId: string; qty: number }[]; discountPaise: number; customerName?: string; paymentSplits: PaymentSplit[]; idempotencyKey: string }) => { ok: true; order: DemoOrder } | { ok: false; error: string };
  adjustStock: (opts: { variantId: string; delta: number; type: "RECEIVE" | "ADJUST" | "DAMAGED" | "SYNC_DEMO"; reason: string; actor?: string; newCostPaise?: number }) => { ok: boolean; error?: string };
  batchReceiveStock: (csvText: string, options?: { actor?: string; reference?: string }) => { ok: boolean; error?: string; updatedCount?: number; totalUnitsAdded?: number; preview?: CsvReceivePreview };
  createProduct: (product: DemoProduct) => void;
  updateProduct: (product: DemoProduct) => void;
  duplicateProduct: (productId: string) => void;
  archiveProduct: (productId: string, archive: boolean) => void;
  addCategory: (department: DemoProduct["department"], name: string) => void;
  addExpense: (exp: Omit<DemoExpense, "id">) => void;
  setOrderStatus: (orderId: string, status: DemoOrder["status"]) => void;
  markNotificationsRead: (audience?: "CUSTOMER" | "OWNER") => void;
  clearNotifications: (audience?: "CUSTOMER" | "OWNER") => void;
  sendWhatsApp: (threadId: string, text: string) => void;
  toggleWaConsent: (threadId: string, optIn: boolean) => void;
  toggleWaHuman: (threadId: string, human: boolean) => void;
  clearWaThread: (threadId: string) => void;
  advanceDemoClock: (mins: number) => void;
  launchCampaign: (name: string, audience: string) => void;
  triggerAbandonedCartReminder: () => void;
  saveSupplier: (supplier: DemoSupplier) => void;
  addVyaparSync: (sync: Omit<DemoVyaparSync, "id" | "createdAt">) => void;
  toggleEmployee: (empId: string) => void;
  saveHeroOverride: (ov: DemoHeroOverride) => void;
  resetHeroOverrides: () => void;
  resetAllDemoData: () => Promise<void>;
}

const DemoContext = createContext<DemoContextValue | null>(null);

export function DemoProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<DemoState | null>(null);
  const latestStateRef = useRef<DemoState | null>(null);
  const [ready, setReady] = useState(false);
  const [toasts, setToasts] = useState<ToastMsg[]>([]);

  const toast = useCallback((text: string, tone: "ok" | "warn" | "err" = "ok") => {
    const id = `t_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev.slice(-2), { id, text, tone }]);
    setTimeout(() => setToasts((prev) => prev.filter((x) => x.id !== id)), 3000);
  }, []);

  useEffect(() => {
    let active = true;
    void loadDemoState().then((s) => {
      if (active) {
        latestStateRef.current = s;
        setState(s);
        setReady(true);
      }
    });
    const unsub = subscribeCrossTab((updated) => {
      if (active) {
        latestStateRef.current = updated;
        setState(updated);
      }
    });
    return () => {
      active = false;
      unsub();
    };
  }, []);

  const commit = useCallback((next: DemoState) => {
    latestStateRef.current = next;
    setState(next);
    void persistAndBroadcast(next);
  }, []);

  const addToBag = useCallback(
    (variantId: string, qty = 1) => {
      if (!state) return { ok: false, error: "Demo initializing." };
      const found = findVariant(state, variantId);
      if (!found) return { ok: false, error: "Variant not found." };
      const existing = state.cart.find((c) => c.variantId === variantId);
      const nextQty = (existing?.qty || 0) + qty;
      if (found.variant.qtyAvailable < nextQty) {
        const msg = found.variant.qtyAvailable === 0 ? "This size is sold out." : `Only ${found.variant.qtyAvailable} unit(s) left in stock.`;
        toast(msg, "err");
        return { ok: false, error: msg };
      }
      const next = cloneState(state);
      const item = next.cart.find((c) => c.variantId === variantId);
      if (item) item.qty = nextQty;
      else {
        next.cart.push({
          variantId,
          productId: found.product.id,
          styleCode: found.product.styleCode,
          slug: found.product.slug,
          title: found.product.title,
          colour: found.variant.colour,
          size: found.variant.size,
          imageUrl: getPrimaryImage(found.product, found.variant.colour),
          pricePaise: found.product.pricePaise,
          costPaise: found.product.costPaise,
          qty,
        });
      }
      next.notifications.unshift({
        id: `ntf_${Date.now()}`,
        audience: "CUSTOMER",
        type: "BAG_ADD",
        title: "Added to Bag",
        body: `${found.product.title} (${found.variant.colour} · ${found.variant.size})`,
        href: "/bag/",
        read: false,
        createdAt: new Date().toISOString(),
      });
      commit(next);
      toast(`Added ${found.product.title} (${found.variant.size}) to bag`);
      return { ok: true };
    },
    [state, commit, toast]
  );

  const updateBagQty = useCallback(
    (variantId: string, qty: number) => {
      if (!state) return;
      const next = cloneState(state);
      if (qty <= 0) {
        next.cart = next.cart.filter((c) => c.variantId !== variantId);
        commit(next);
        return;
      }
      const found = findVariant(next, variantId);
      if (found && qty > found.variant.qtyAvailable) {
        toast(`Only ${found.variant.qtyAvailable} available.`, "warn");
        return;
      }
      const ci = next.cart.find((c) => c.variantId === variantId);
      if (ci) ci.qty = qty;
      commit(next);
    },
    [state, commit, toast]
  );

  const removeFromBag = useCallback(
    (variantId: string) => {
      if (!state) return;
      const next = cloneState(state);
      next.cart = next.cart.filter((c) => c.variantId !== variantId);
      commit(next);
    },
    [state, commit]
  );

  const toggleWishlist = useCallback(
    (productId: string) => {
      if (!state) return;
      const next = cloneState(state);
      const exists = next.wishlistIds.includes(productId);
      next.wishlistIds = exists ? next.wishlistIds.filter((id) => id !== productId) : [...next.wishlistIds, productId];
      if (!exists) {
        const p = next.products.find((x) => x.id === productId);
        next.notifications.unshift({
          id: `ntf_${Date.now()}`,
          audience: "CUSTOMER",
          type: "WISHLIST",
          title: "Saved to Wishlist",
          body: p ? p.title : "Item saved for later",
          href: "/wishlist/",
          read: false,
          createdAt: new Date().toISOString(),
        });
        toast("Saved to wishlist");
      } else {
        toast("Removed from wishlist", "warn");
      }
      commit(next);
    },
    [state, commit, toast]
  );

  const checkout = useCallback(
    (opts: Parameters<DemoContextValue["checkout"]>[0]) => {
      if (!state) return { ok: false as const, error: "Demo not ready." };
      const res = applyOnlineCheckout(state, opts);
      if (!res.ok) {
        toast(res.error, "err");
        return res;
      }
      commit(res.state);
      toast(`Order ${res.order.orderNumber} confirmed! (+${res.order.loyaltyPointsEarned} pts)`);
      return { ok: true as const, order: res.order };
    },
    [state, commit, toast]
  );

  const quickOnlineBuy = useCallback(
    ({ variantId, qty = 1, customerName = "Sync Tester", city = "Tirupati" }: { variantId: string; qty?: number; customerName?: string; city?: string }) => {
      if (!state) return { ok: false as const, error: "Demo not ready." };
      const found = findVariant(state, variantId);
      if (!found) return { ok: false as const, error: "Variant not found." };
      if (found.variant.qtyAvailable < qty) {
        const msg = found.variant.qtyAvailable === 0 ? "Sold out!" : `Only ${found.variant.qtyAvailable} left.`;
        toast(msg, "err");
        return { ok: false as const, error: msg };
      }
      const draft = cloneState(state);
      draft.cart = [{
        variantId,
        productId: found.product.id,
        styleCode: found.product.styleCode,
        slug: found.product.slug,
        title: found.product.title,
        colour: found.variant.colour,
        size: found.variant.size,
        imageUrl: getPrimaryImage(found.product, found.variant.colour),
        pricePaise: found.product.pricePaise,
        costPaise: found.product.costPaise,
        qty,
      }];
      const res = applyOnlineCheckout(draft, {
        customerName,
        city,
        paymentMethod: "UPI",
        idempotencyKey: `sync_web_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      });
      if (!res.ok) {
        toast(res.error, "err");
        return res;
      }
      commit(res.state);
      toast(`Online order ${res.order.orderNumber} synced live!`);
      return { ok: true as const, order: res.order };
    },
    [state, commit, toast]
  );

  const posSale = useCallback(
    (opts: Parameters<DemoContextValue["posSale"]>[0]) => {
      if (!state) return { ok: false as const, error: "Demo not ready." };
      const res = applyPosSale(state, opts);
      if (!res.ok) {
        toast(res.error, "err");
        return res;
      }
      commit(res.state);
      toast(`Invoice ${res.order.invoiceNumber} completed!`);
      return { ok: true as const, order: res.order };
    },
    [state, commit, toast]
  );

  const adjustStock = useCallback(
    (opts: Parameters<DemoContextValue["adjustStock"]>[0]) => {
      const current = latestStateRef.current;
      if (!current) return { ok: false, error: "Demo not ready." };
      const res = applyStockAdjustment(current, opts);
      if (!res.ok) {
        toast(res.error, "err");
        return res;
      }
      commit(res.state);
      toast("Inventory updated across all tabs & modules");
      return { ok: true };
    },
    [commit, toast]
  );

  const batchReceiveStock = useCallback(
    (csvText: string, options?: { actor?: string; reference?: string }) => {
      const current = latestStateRef.current;
      if (!current) return { ok: false, error: "Demo not ready." };
      const res = applyBatchStockReceive(current, csvText, options);
      if (!res.ok) {
        toast(res.error, "err");
        return { ok: false, error: res.error, preview: res.preview };
      }
      commit(res.state);
      toast(`Received ${res.updatedCount} SKU(s) (+${res.totalUnitsAdded} units) atomically!`);
      return { ok: true, updatedCount: res.updatedCount, totalUnitsAdded: res.totalUnitsAdded, preview: res.preview };
    },
    [commit, toast]
  );

  const createProduct = useCallback(
    (product: DemoProduct) => {
      if (!state) return;
      commit(applyCreateProduct(state, product));
      toast(`Created "${product.title}" — live on storefront, POS & AI!`);
    },
    [state, commit, toast]
  );

  const updateProduct = useCallback(
    (product: DemoProduct) => {
      if (!state) return;
      const next = cloneState(state);
      const idx = next.products.findIndex((p) => p.id === product.id);
      if (idx !== -1) next.products[idx] = product;
      commit(next);
      toast(`Saved changes to "${product.title}"`);
    },
    [state, commit, toast]
  );

  const duplicateProduct = useCallback(
    (productId: string) => {
      if (!state) return;
      const orig = state.products.find((p) => p.id === productId);
      if (!orig) return;
      const stamp = Date.now().toString(36).slice(-4).toUpperCase();
      const copy: DemoProduct = {
        ...JSON.parse(JSON.stringify(orig)),
        id: `prod_dup_${Date.now()}`,
        styleCode: `${orig.styleCode}-C${stamp}`,
        slug: `${orig.slug}-copy-${stamp.toLowerCase()}`,
        title: `${orig.title} (Draft Copy)`,
        status: "DRAFT",
        createdAt: new Date().toISOString(),
      };
      copy.variants = copy.variants.map((v, i) => ({
        ...v,
        id: `var_dup_${Date.now()}_${i}`,
        sku: `${copy.styleCode}-${v.size}`,
        barcode: `89099${Math.floor(1000000 + Math.random() * 8999999)}`,
      }));
      commit(applyCreateProduct(state, copy));
      toast(`Duplicated as draft "${copy.title}"`);
    },
    [state, commit, toast]
  );

  const archiveProduct = useCallback(
    (productId: string, archive: boolean) => {
      if (!state) return;
      const next = cloneState(state);
      const p = next.products.find((x) => x.id === productId);
      if (p) p.status = archive ? "ARCHIVED" : "PUBLISHED";
      commit(next);
      toast(archive ? "Product archived" : "Product restored");
    },
    [state, commit, toast]
  );

  const addCategory = useCallback(
    (department: DemoProduct["department"], name: string) => {
      if (!state || !name.trim()) return;
      const next = cloneState(state);
      if (!next.categories.some((c) => c.department === department && c.name.toLowerCase() === name.trim().toLowerCase())) {
        next.categories.push({ department, name: name.trim(), count: 0 });
        commit(next);
        toast(`Category "${name.trim()}" added`);
      }
    },
    [state, commit, toast]
  );

  const addExpense = useCallback(
    (exp: Omit<DemoExpense, "id">) => {
      if (!state) return;
      commit(applyAddExpense(state, exp));
      toast("Expense recorded & Current Store P&L recalculated");
    },
    [state, commit, toast]
  );

  const setOrderStatus = useCallback(
    (orderId: string, status: DemoOrder["status"]) => {
      if (!state) return;
      commit(applyOrderStatusChange(state, orderId, status));
      toast(`Order updated to ${status.replace(/_/g, " ")}`);
    },
    [state, commit, toast]
  );

  const markNotificationsRead = useCallback(
    (audience?: "CUSTOMER" | "OWNER") => {
      if (!state) return;
      const next = cloneState(state);
      for (const n of next.notifications) {
        if (!audience || n.audience === audience) n.read = true;
      }
      commit(next);
    },
    [state, commit]
  );

  const clearNotifications = useCallback(
    (audience?: "CUSTOMER" | "OWNER") => {
      if (!state) return;
      const next = cloneState(state);
      next.notifications = audience ? next.notifications.filter((n) => n.audience !== audience) : [];
      commit(next);
    },
    [state, commit]
  );

  const sendWhatsApp = useCallback(
    (threadId: string, text: string) => {
      if (!state || !text.trim()) return;
      const next = cloneState(state);
      const thr = next.waThreads.find((t) => t.id === threadId);
      if (!thr) return;
      const now = new Date(Date.now() + next.demoClockOffsetMins * 60_000).toISOString();
      const upper = text.trim().toUpperCase();
      thr.messages.push({ id: `wm_${Date.now()}_in`, direction: "INBOUND", eventType: "CUSTOMER_MSG", body: text.trim(), createdAt: now });

      if (upper === "STOP") {
        thr.optedIn = false;
        thr.messages.push({ id: `wm_${Date.now()}_out`, direction: "OUTBOUND", eventType: "OPT_OUT", body: "Opted out of promotional updates. Order alerts remain active. Reply START anytime.", createdAt: now });
      } else if (upper === "START") {
        thr.optedIn = true;
        thr.messages.push({ id: `wm_${Date.now()}_out`, direction: "OUTBOUND", eventType: "OPT_IN", body: "Welcome back! You are opted in to SKRIVOO drop alerts.", createdAt: now });
      } else if (!thr.humanHandling) {
        const ai = runBrowserCustomerAi(next, text, {
          department: thr.lastDepartment,
          category: thr.lastCategory,
          colour: thr.lastColour,
          size: thr.lastSize,
          maxPricePaise: thr.lastMaxPricePaise,
        });
        thr.lastDepartment = ai.context.department;
        thr.lastCategory = ai.context.category;
        thr.lastColour = ai.context.colour;
        thr.lastSize = ai.context.size;
        thr.lastMaxPricePaise = ai.context.maxPricePaise;
        thr.lastIntent = ai.intent;
        thr.messages.push({
          id: `wm_${Date.now()}_ai`,
          direction: "OUTBOUND",
          eventType: ai.intent,
          body: ai.reply,
          products: ai.products,
          createdAt: now,
        });
      }
      commit(next);
    },
    [state, commit]
  );

  const toggleWaConsent = useCallback(
    (threadId: string, optIn: boolean) => {
      if (!state) return;
      const next = cloneState(state);
      const thr = next.waThreads.find((t) => t.id === threadId);
      if (!thr) return;
      thr.optedIn = optIn;
      const c = next.customers.find((x) => x.id === thr.customerId);
      if (c) c.optIn = optIn;
      commit(next);
      toast(optIn ? "Customer opted in" : "Customer opted out (STOP)");
    },
    [state, commit, toast]
  );

  const toggleWaHuman = useCallback(
    (threadId: string, human: boolean) => {
      if (!state) return;
      const next = cloneState(state);
      const thr = next.waThreads.find((t) => t.id === threadId);
      if (thr) thr.humanHandling = human;
      commit(next);
      toast(human ? "Switched to Human Staff Takeover" : "Automated AI replies resumed");
    },
    [state, commit, toast]
  );

  const clearWaThread = useCallback(
    (threadId: string) => {
      if (!state) return;
      const next = cloneState(state);
      const thr = next.waThreads.find((t) => t.id === threadId);
      if (!thr) return;
      thr.lastDepartment = undefined;
      thr.lastCategory = undefined;
      thr.lastColour = undefined;
      thr.lastSize = undefined;
      thr.lastMaxPricePaise = undefined;
      thr.humanHandling = false;
      thr.messages = [{ id: `wm_${Date.now()}`, direction: "OUTBOUND", eventType: "WELCOME", body: `Chat cleared for ${thr.customerName}. Ask for gym wear, black shirts, footwear, or outfits!`, createdAt: new Date().toISOString() }];
      commit(next);
    },
    [state, commit]
  );

  const advanceDemoClock = useCallback(
    (mins: number) => {
      if (!state) return;
      const next = cloneState(state);
      next.demoClockOffsetMins += mins;
      commit(next);
      toast(`Simulated clock advanced +${mins >= 60 ? `${mins / 60}h` : `${mins}m`}`);
    },
    [state, commit, toast]
  );

  const launchCampaign = useCallback(
    (name: string, audience: string) => {
      if (!state) return;
      const next = cloneState(state);
      const recipients = next.waThreads.filter((t) => t.optedIn);
      const now = new Date(Date.now() + next.demoClockOffsetMins * 60_000).toISOString();
      for (const thr of recipients) {
        thr.messages.push({
          id: `wm_cmp_${Date.now()}_${thr.id}`,
          direction: "OUTBOUND",
          eventType: "CAMPAIGN",
          body: `SKRIVOO Offer (Simulated): ${name} — Explore fresh drops at Tirupati Flagship or online! Reply STOP to opt out.`,
          createdAt: now,
        });
      }
      next.campaigns.unshift({ id: `cmp_${Date.now()}`, name, channel: "WhatsApp (Simulated)", audience, sentCount: recipients.length, createdAt: now });
      commit(next);
      toast(`Simulated campaign sent to ${recipients.length} opted-in customer(s)`);
    },
    [state, commit, toast]
  );

  const triggerAbandonedCartReminder = useCallback(() => {
    if (!state) return;
    const next = cloneState(state);
    const thr = next.waThreads[0];
    if (!thr || !thr.optedIn) {
      toast("First customer is opted out — reminder suppressed.", "warn");
      return;
    }
    const itemsText = next.cart.length > 0 ? next.cart.map((c) => `${c.title} (${c.size})`).join(", ") : "your favourite streetwear";
    const now = new Date(Date.now() + next.demoClockOffsetMins * 60_000).toISOString();
    thr.messages.push({
      id: `wm_cart_${Date.now()}`,
      direction: "OUTBOUND",
      eventType: "ABANDONED_CART",
      body: `Hey ${thr.customerName}! Still thinking about ${itemsText}? Return to your SKRIVOO bag anytime (Simulated reminder).`,
      createdAt: now,
    });
    commit(next);
    toast("Simulated abandoned-cart reminder delivered to WhatsApp Studio!");
  }, [state, commit, toast]);

  const saveSupplier = useCallback((supplier: DemoSupplier) => {
    if (!state) return;
    const next = cloneState(state);
    const list = [...(next.suppliers || [])];
    const idx = list.findIndex((s) => s.id === supplier.id);
    if (idx !== -1) list[idx] = supplier;
    else list.unshift(supplier);
    next.suppliers = list;
    commit(next);
    toast(`Supplier "${supplier.name}" saved`);
  }, [state, commit, toast]);

  const addVyaparSync = useCallback((sync: Omit<DemoVyaparSync, "id" | "createdAt">) => {
    if (!state) return;
    const next = cloneState(state);
    next.vyaparSyncs = [{ ...sync, id: `vyp_${Date.now()}`, createdAt: new Date().toISOString() }, ...(next.vyaparSyncs || [])];
    commit(next);
    toast(`Vyapar sync logged (${sync.rowsProcessed} rows)`);
  }, [state, commit, toast]);

  const toggleEmployee = useCallback((empId: string) => {
    if (!state) return;
    const next = cloneState(state);
    next.employees = (next.employees || []).map((e) => (e.id === empId ? { ...e, active: !e.active } : e));
    commit(next);
    toast("Employee status updated");
  }, [state, commit, toast]);

  const saveHeroOverride = useCallback((ov: DemoHeroOverride) => {
    if (!state) return;
    const next = cloneState(state);
    const list = [...(next.heroOverrides || [])].filter((x) => x.lookId !== ov.lookId);
    list.push(ov);
    next.heroOverrides = list;
    commit(next);
    toast(`Hero CMS updated for ${ov.lookId}`);
  }, [state, commit, toast]);

  const resetHeroOverrides = useCallback(() => {
    if (!state) return;
    const next = cloneState(state);
    next.heroOverrides = [];
    commit(next);
    toast("Hero restored to default Phase 8.1 campaign");
  }, [state, commit, toast]);

  const resetAllDemoData = useCallback(async () => {
    const fresh = await resetDemoStorageOnly();
    setState(fresh);
    toast("SKRIVOO demonstration data reset to original synthetic baseline!");
  }, [toast]);

  return (
    <DemoContext.Provider
      value={{
        ready, state, toast, addToBag, updateBagQty, removeFromBag, toggleWishlist,
        checkout, quickOnlineBuy, posSale, adjustStock, batchReceiveStock, createProduct, updateProduct, duplicateProduct,
        archiveProduct, addCategory, addExpense, setOrderStatus, markNotificationsRead,
        clearNotifications, sendWhatsApp, toggleWaConsent, toggleWaHuman, clearWaThread,
        advanceDemoClock, launchCampaign, triggerAbandonedCartReminder, saveSupplier, addVyaparSync, toggleEmployee, saveHeroOverride, resetHeroOverrides, resetAllDemoData,
      }}
    >
      {children}
      {/* Unobtrusive Toast Notifications (top-right, never overlaps footer or Sync table) */}
      <div className="fixed top-[104px] right-4 z-50 flex flex-col gap-2 pointer-events-none max-w-xs">
        {toasts.map((t) => (
          <div
            key={t.id}
            className={`px-3.5 py-2.5 rounded-lg shadow-xl text-[12px] font-semibold border backdrop-blur-sm ${
              t.tone === "err"
                ? "bg-[#991B1B]/95 text-white border-[#EF4444]"
                : t.tone === "warn"
                  ? "bg-[#92400E]/95 text-white border-[#F59E0B]"
                  : "bg-[#09090B]/95 text-white border-[#D4B483]/50"
            }`}
          >
            {t.text}
          </div>
        ))}
      </div>
    </DemoContext.Provider>
  );
}

export function useDemo() {
  const ctx = useContext(DemoContext);
  if (!ctx) throw new Error("useDemo must be used within DemoProvider");
  return ctx;
}
