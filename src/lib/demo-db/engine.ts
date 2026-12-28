import type {
  DemoCategory,
  DemoExpense,
  DemoOrder,
  DemoOrderItem,
  DemoProduct,
  DemoState,
  PaymentSplit,
  SeedPayload,
} from "./schema";

const DB_NAME = "skrivoo_public_demo_v1";
const DB_VERSION = 1;
const STORE_NAME = "kv";
const STATE_KEY = "state";
const BC_NAME = "skrivoo_public_demo_sync";

let seedCache: SeedPayload | null = null;
let memState: DemoState | null = null;
let bc: BroadcastChannel | null = null;

function uid(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 9);
  return `${prefix}_${Date.now().toString(36)}_${rand}`;
}

export function getPrimaryImage(product: DemoProduct, colour?: string): string {
  if (colour) {
    const match = product.media.find((m) => m.colour.toLowerCase() === colour.toLowerCase());
    if (match) return match.url;
  }
  return product.media[0]?.url || "/media/brand/skrivoo-logo-black.webp";
}

export function buildInitialState(seed: SeedPayload): DemoState {
  const now = new Date().toISOString();
  const sampleSyncProd = seed.products.find((p) => p.styleCode === "DEMO-001") || seed.products.find((p) => p.photoVerified);
  const sampleSyncVar = sampleSyncProd?.variants.find((v) => v.size === "L") || sampleSyncProd?.variants[0];

  const initialOrders: DemoOrder[] = [];
  // Keep Current Store Data cleanly starting with zero fake duplicates — visitor builds live transactions!

  return {
    version: 1,
    initializedAt: now,
    activeCustomerId: seed.customers[0]?.id || "cust_demo_01",
    products: JSON.parse(JSON.stringify(seed.products)),
    categories: JSON.parse(JSON.stringify(seed.categories)),
    coupons: JSON.parse(JSON.stringify(seed.coupons)),
    customers: JSON.parse(JSON.stringify(seed.customers)),
    cart: [],
    wishlistIds: [],
    orders: initialOrders,
    stockMovements: [
      {
        id: uid("mov"),
        variantId: sampleSyncVar?.id || "var_demo",
        sku: sampleSyncVar?.sku || "DEMO-001-L",
        productTitle: sampleSyncProd?.title || "Studio Casual Shirt",
        type: "RECEIVE",
        delta: sampleSyncVar?.qtyAvailable || 5,
        prevQty: 0,
        newQty: sampleSyncVar?.qtyAvailable || 5,
        reason: "Opening synthetic stock (Tirupati Flagship)",
        actor: "System Seed",
        createdAt: now,
      },
    ],
    expenses: [
      {
        id: uid("exp"),
        name: "Tirupati Flagship Electricity (Demo Entry)",
        category: "Electricity",
        amountPaise: 420000,
        expenseDate: now.slice(0, 10),
        paymentMethod: "UPI_BUSINESS",
        frequency: "RECURRING",
        isStockExpenditure: false,
      },
    ],
    notifications: [
      {
        id: uid("ntf"),
        audience: "CUSTOMER",
        type: "WELCOME",
        title: "Welcome to SKRIVOO Public Demo",
        body: "Explore Tirupati Flagship streetwear, add items to your bag, or test live POS stock sync.",
        href: "/men/",
        read: false,
        createdAt: now,
      },
      {
        id: uid("ntf"),
        audience: "OWNER",
        type: "SYSTEM",
        title: "Public Client Demonstration Ready",
        body: "All edits, POS bills, and orders save strictly inside your browser's local IndexedDB.",
        href: "/demo-access/",
        read: false,
        createdAt: now,
      },
    ],
    waThreads: seed.customers.map((c, idx) => ({
      id: `wa_${idx + 1}`,
      customerId: c.id,
      customerName: c.name,
      phone: c.phone,
      optedIn: c.optIn,
      humanHandling: false,
      messages: [
        {
          id: uid("wm"),
          direction: "OUTBOUND",
          eventType: "WELCOME",
          body: `Welcome to SKRIVOO, ${c.name}! Ask in English, తెలుగు or हिन्दी for gym wear, black shirts, oversized tees, footwear, or outfits. Reply STOP to opt out.`,
          createdAt: now,
        },
      ],
    })),
    loyaltyTxs: seed.customers.map((c) => ({
      id: uid("ltx"),
      customerId: c.id,
      type: "BONUS",
      points: c.loyaltyPoints,
      note: "Opening synthetic loyalty balance",
      createdAt: now,
    })),
    staffActivity: [
      {
        id: uid("act"),
        actor: "Demo Initializer",
        role: "System",
        action: `Seeded ${seed.products.length} styles (${seed.products.filter((p) => p.photoVerified).length} photo-verified) & Tirupati single-store config`,
        createdAt: now,
      },
    ],
    campaigns: [
      {
        id: uid("cmp"),
        name: "After Dark New Arrivals",
        channel: "WhatsApp (Simulated)",
        audience: "Opted-in Customers",
        sentCount: seed.customers.filter((c) => c.optIn).length,
        createdAt: now,
      },
    ],
    demoClockOffsetMins: 0,
    syncDemoVariantId: sampleSyncVar?.id || "",
    demoBusinessOrders: seed.demoBusinessOrders,
    demoBusinessExpenses: seed.demoBusinessExpenses,
    demoBusinessProductAgg: seed.demoBusinessProductAgg,
    demoBusinessDeptMonthly: seed.demoBusinessDeptMonthly,
  };
}

function openIdb(): Promise<IDBDatabase | null> {
  if (typeof window === "undefined" || typeof indexedDB === "undefined") {
    return Promise.resolve(null);
  }
  return new Promise((resolve) => {
    try {
      const req = indexedDB.open(DB_NAME, DB_VERSION);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(STORE_NAME)) {
          db.createObjectStore(STORE_NAME);
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

async function idbGet(): Promise<DemoState | null> {
  const db = await openIdb();
  if (!db) return null;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, "readonly");
      const req = tx.objectStore(STORE_NAME).get(STATE_KEY);
      req.onsuccess = () => resolve((req.result as DemoState | undefined) || null);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

async function idbSet(state: DemoState): Promise<void> {
  const db = await openIdb();
  if (!db) return;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, "readwrite");
      tx.objectStore(STORE_NAME).put(state, STATE_KEY);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    } catch {
      resolve();
    }
  });
}

async function idbClear(): Promise<void> {
  const db = await openIdb();
  if (!db) return;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, "readwrite");
      tx.objectStore(STORE_NAME).delete(STATE_KEY);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    } catch {
      resolve();
    }
  });
}

export async function fetchSeed(): Promise<SeedPayload> {
  if (seedCache) return seedCache;
  const res = await fetch("/data/demo-seed.json", { cache: "force-cache" });
  if (!res.ok) throw new Error("Failed to load demo seed dataset.");
  seedCache = (await res.json()) as SeedPayload;
  return seedCache;
}

export function setMemorySeedForTests(seed: SeedPayload): DemoState {
  seedCache = seed;
  memState = buildInitialState(seed);
  return memState;
}

export async function loadDemoState(): Promise<DemoState> {
  if (typeof window === "undefined") {
    if (memState) return memState;
    throw new Error("loadDemoState requires browser or seeded test context.");
  }
  const existing = await idbGet();
  if (existing && existing.products && existing.products.length > 0) {
    memState = existing;
    return existing;
  }
  const seed = await fetchSeed();
  const initial = buildInitialState(seed);
  memState = initial;
  await idbSet(initial);
  return initial;
}

function getChannel(): BroadcastChannel | null {
  if (typeof window === "undefined" || typeof BroadcastChannel === "undefined") return null;
  if (!bc) bc = new BroadcastChannel(BC_NAME);
  return bc;
}

export function subscribeCrossTab(onUpdate: (state: DemoState) => void): () => void {
  const ch = getChannel();
  if (!ch) return () => {};
  const handler = (ev: MessageEvent) => {
    if (ev.data?.type === "STATE_UPDATED" && ev.data?.state) {
      memState = ev.data.state as DemoState;
      onUpdate(memState);
    } else if (ev.data?.type === "STATE_RESET") {
      void loadDemoState().then(onUpdate);
    }
  };
  ch.addEventListener("message", handler);
  return () => ch.removeEventListener("message", handler);
}

export async function persistAndBroadcast(next: DemoState): Promise<DemoState> {
  memState = next;
  await idbSet(next);
  try {
    getChannel()?.postMessage({ type: "STATE_UPDATED", state: next, at: Date.now() });
  } catch {
    // ignore postMessage errors in older browsers
  }
  return next;
}

export async function resetDemoStorageOnly(): Promise<DemoState> {
  await idbClear();
  if (typeof window !== "undefined") {
    const removeKeys: string[] = [];
    for (let i = 0; i < window.localStorage.length; i++) {
      const k = window.localStorage.key(i);
      if (k && k.startsWith("skrivoo_")) removeKeys.push(k);
    }
    for (const k of removeKeys) window.localStorage.removeItem(k);
  }
  const seed = await fetchSeed();
  const fresh = buildInitialState(seed);
  memState = fresh;
  await idbSet(fresh);
  try {
    getChannel()?.postMessage({ type: "STATE_RESET", at: Date.now() });
  } catch {
    // ignore
  }
  return fresh;
}

// ============================================================
// ATOMIC BROWSER-LOCAL MUTATION HELPERS (Share 1 Single State)
// ============================================================

export function cloneState(s: DemoState): DemoState {
  return typeof structuredClone === "function" ? structuredClone(s) : JSON.parse(JSON.stringify(s));
}

export function findVariant(state: DemoState, variantId: string) {
  for (const product of state.products) {
    const variant = product.variants.find((v) => v.id === variantId);
    if (variant) return { product, variant };
  }
  return null;
}

export function findVariantByBarcodeOrSku(state: DemoState, code: string) {
  const norm = code.trim().toLowerCase();
  if (!norm) return null;
  for (const product of state.products) {
    const variant = product.variants.find(
      (v) => v.barcode.toLowerCase() === norm || v.sku.toLowerCase() === norm
    );
    if (variant) return { product, variant };
  }
  return null;
}

export function applyOnlineCheckout(
  state: DemoState,
  opts: {
    customerName: string;
    city: string;
    couponCode?: string;
    redeemPoints?: number;
    paymentMethod: "UPI" | "CARD" | "COD";
    idempotencyKey: string;
  }
): { ok: true; state: DemoState; order: DemoOrder } | { ok: false; error: string } {
  if (state.orders.some((o) => o.idempotencyKey && o.idempotencyKey === opts.idempotencyKey)) {
    return { ok: false, error: "Duplicate payment submission blocked." };
  }
  if (state.cart.length === 0) return { ok: false, error: "Your shopping bag is empty." };

  const next = cloneState(state);
  const now = new Date(Date.now() + next.demoClockOffsetMins * 60_000).toISOString();
  const orderItems: DemoOrderItem[] = [];
  let subtotal = 0;

  for (const ci of next.cart) {
    const found = findVariant(next, ci.variantId);
    if (!found) return { ok: false, error: `Item unavailable: ${ci.title}` };
    if (found.variant.qtyAvailable < ci.qty) {
      return { ok: false, error: `Insufficient stock for ${found.product.title} (${found.variant.size}). Only ${found.variant.qtyAvailable} left.` };
    }
    const prevQty = found.variant.qtyAvailable;
    found.variant.qtyAvailable -= ci.qty;
    subtotal += found.product.pricePaise * ci.qty;

    next.stockMovements.unshift({
      id: uid("mov"),
      variantId: found.variant.id,
      sku: found.variant.sku,
      productTitle: found.product.title,
      type: "ONLINE_SALE",
      delta: -ci.qty,
      prevQty,
      newQty: found.variant.qtyAvailable,
      reason: "Simulated online order",
      actor: opts.customerName,
      createdAt: now,
    });

    orderItems.push({
      variantId: found.variant.id,
      productId: found.product.id,
      styleCode: found.product.styleCode,
      slug: found.product.slug,
      title: found.product.title,
      department: found.product.department,
      category: found.product.category,
      colour: found.variant.colour,
      size: found.variant.size,
      sourcing: found.product.sourcing,
      imageUrl: getPrimaryImage(found.product, found.variant.colour),
      qty: ci.qty,
      unitPricePaise: found.product.pricePaise,
      unitCostPaise: found.product.costPaise,
      lineTotalPaise: found.product.pricePaise * ci.qty,
    });
  }

  let discount = 0;
  let usedCoupon: string | undefined;
  if (opts.couponCode) {
    const c = next.coupons.find((x) => x.active && x.code.toUpperCase() === opts.couponCode!.trim().toUpperCase());
    if (c && subtotal >= c.minOrderPaise) {
      usedCoupon = c.code;
      discount = c.type === "PERCENT" ? Math.round((subtotal * c.value) / 100) : Math.min(subtotal, c.value);
    }
  }

  const cust = next.customers.find((c) => c.id === next.activeCustomerId) || next.customers[0];
  const reqPts = Math.max(0, Math.min(opts.redeemPoints || 0, cust?.loyaltyPoints || 0, 500));
  const loyaltyDisc = reqPts * 100; // 1 pt = ₹1
  const shipping = subtotal - discount >= 99900 ? 0 : 7900;
  const total = Math.max(0, subtotal - discount - loyaltyDisc + shipping);
  const earnPts = Math.max(5, Math.floor(total / 5000)); // 1 pt per ₹50
  const orderNumber = `SKR-DEMO-${Math.floor(100000 + Math.random() * 899999)}`;

  const order: DemoOrder = {
    id: uid("ord"),
    orderNumber,
    channel: "ONLINE",
    customerId: cust?.id || "cust_demo_01",
    customerName: opts.customerName || cust?.name || "Demo Customer",
    customerCity: opts.city || cust?.city || "Tirupati",
    status: "CONFIRMED",
    paymentStatus: "SUCCESS",
    paymentMethod: opts.paymentMethod,
    subtotalPaise: subtotal,
    discountPaise: discount,
    couponCode: usedCoupon,
    loyaltyDiscountPaise: loyaltyDisc,
    loyaltyPointsRedeemed: reqPts,
    loyaltyPointsEarned: earnPts,
    shippingPaise: shipping,
    totalPaise: total,
    refundedPaise: 0,
    idempotencyKey: opts.idempotencyKey,
    items: orderItems,
    createdAt: now,
  };

  next.orders.unshift(order);
  next.cart = [];

  if (cust) {
    cust.loyaltyPoints = Math.max(0, cust.loyaltyPoints - reqPts + earnPts);
    if (reqPts > 0) {
      next.loyaltyTxs.unshift({
        id: uid("ltx"),
        customerId: cust.id,
        orderNumber,
        type: "REDEEM",
        points: -reqPts,
        note: `Redeemed on ${orderNumber}`,
        createdAt: now,
      });
    }
    next.loyaltyTxs.unshift({
      id: uid("ltx"),
      customerId: cust.id,
      orderNumber,
      type: "EARN",
      points: earnPts,
      note: `Earned on ${orderNumber}`,
      createdAt: now,
    });
  }

  // Notifications
  next.notifications.unshift({
    id: uid("ntf"),
    audience: "CUSTOMER",
    type: "ORDER_CONFIRMED",
    title: `Order ${orderNumber} Confirmed!`,
    body: `Total ₹${Math.round(total / 100).toLocaleString("en-IN")} · +${earnPts} loyalty points added (Simulated).`,
    href: "/account/",
    read: false,
    createdAt: now,
  });
  next.notifications.unshift({
    id: uid("ntf"),
    audience: "OWNER",
    type: "NEW_ORDER",
    title: `New Online Order: ${orderNumber}`,
    body: `${order.customerName} (${order.customerCity}) · ₹${Math.round(total / 100).toLocaleString("en-IN")}`,
    href: "/admin/",
    read: false,
    createdAt: now,
  });

  // Automatic simulated WhatsApp receipt
  const wa = next.waThreads.find((t) => t.customerId === cust?.id) || next.waThreads[0];
  if (wa) {
    wa.messages.push({
      id: uid("wm"),
      direction: "OUTBOUND",
      eventType: "ORDER_CONFIRMED",
      body: `SKRIVOO (Simulated Receipt): Order ${orderNumber} confirmed!\nItems: ${orderItems.length} · Total: ₹${Math.round(total / 100).toLocaleString("en-IN")}\nShipping to: ${order.customerCity}\n+${earnPts} loyalty points earned.`,
      createdAt: now,
    });
  }

  next.staffActivity.unshift({
    id: uid("act"),
    actor: order.customerName,
    role: "Online Customer",
    action: `Placed simulated online order ${orderNumber} (₹${Math.round(total / 100).toLocaleString("en-IN")})`,
    createdAt: now,
  });

  return { ok: true, state: next, order };
}

export function applyPosSale(
  state: DemoState,
  opts: {
    lines: { variantId: string; qty: number }[];
    discountPaise: number;
    customerName?: string;
    paymentSplits: PaymentSplit[];
    idempotencyKey: string;
  }
): { ok: true; state: DemoState; order: DemoOrder } | { ok: false; error: string } {
  if (state.orders.some((o) => o.idempotencyKey && o.idempotencyKey === opts.idempotencyKey)) {
    return { ok: false, error: "Duplicate POS invoice submission blocked." };
  }
  if (opts.lines.length === 0) return { ok: false, error: "Add at least one item to the bill." };

  const next = cloneState(state);
  const now = new Date(Date.now() + next.demoClockOffsetMins * 60_000).toISOString();
  const orderItems: DemoOrderItem[] = [];
  let subtotal = 0;

  for (const line of opts.lines) {
    if (line.qty <= 0) continue;
    const found = findVariant(next, line.variantId);
    if (!found) return { ok: false, error: "Product variant not found." };
    if (found.variant.qtyAvailable < line.qty) {
      return { ok: false, error: `Only ${found.variant.qtyAvailable} unit(s) available for ${found.product.title} (${found.variant.size}).` };
    }
    const prevQty = found.variant.qtyAvailable;
    found.variant.qtyAvailable -= line.qty;
    subtotal += found.product.pricePaise * line.qty;

    next.stockMovements.unshift({
      id: uid("mov"),
      variantId: found.variant.id,
      sku: found.variant.sku,
      productTitle: found.product.title,
      type: "POS_SALE",
      delta: -line.qty,
      prevQty,
      newQty: found.variant.qtyAvailable,
      reason: "Tirupati Flagship POS counter sale",
      actor: "POS Cashier (Demo)",
      createdAt: now,
    });

    orderItems.push({
      variantId: found.variant.id,
      productId: found.product.id,
      styleCode: found.product.styleCode,
      slug: found.product.slug,
      title: found.product.title,
      department: found.product.department,
      category: found.product.category,
      colour: found.variant.colour,
      size: found.variant.size,
      sourcing: found.product.sourcing,
      imageUrl: getPrimaryImage(found.product, found.variant.colour),
      qty: line.qty,
      unitPricePaise: found.product.pricePaise,
      unitCostPaise: found.product.costPaise,
      lineTotalPaise: found.product.pricePaise * line.qty,
    });
  }

  const discount = Math.min(subtotal, Math.max(0, opts.discountPaise));
  const total = Math.max(0, subtotal - discount);
  const splitSum = opts.paymentSplits.reduce((a, b) => a + b.amountPaise, 0);
  if (splitSum < total) {
    return { ok: false, error: `Payment received (₹${Math.round(splitSum / 100)}) is less than bill total (₹${Math.round(total / 100)}).` };
  }

  const invoiceNumber = `INV-TPT-${Math.floor(10000 + Math.random() * 89999)}`;
  const orderNumber = `POS-${invoiceNumber.slice(-5)}`;
  const methodLabel =
    opts.paymentSplits.length > 1
      ? `SPLIT (${opts.paymentSplits.map((s) => s.method).join("+")})`
      : opts.paymentSplits[0]?.method || "CASH";

  const order: DemoOrder = {
    id: uid("posord"),
    orderNumber,
    invoiceNumber,
    channel: "OFFLINE_POS",
    customerId: "cust_walkin",
    customerName: opts.customerName?.trim() || "Walk-in Customer",
    customerCity: "Tirupati",
    status: "DELIVERED",
    paymentStatus: "SUCCESS",
    paymentMethod: methodLabel,
    paymentSplits: opts.paymentSplits,
    subtotalPaise: subtotal,
    discountPaise: discount,
    loyaltyDiscountPaise: 0,
    loyaltyPointsRedeemed: 0,
    loyaltyPointsEarned: 0,
    shippingPaise: 0,
    totalPaise: total,
    refundedPaise: 0,
    idempotencyKey: opts.idempotencyKey,
    items: orderItems,
    createdAt: now,
  };

  next.orders.unshift(order);
  next.staffActivity.unshift({
    id: uid("act"),
    actor: "POS Cashier (Demo)",
    role: "Employee",
    action: `Billed POS invoice ${invoiceNumber} — ₹${Math.round(total / 100).toLocaleString("en-IN")} (${methodLabel})`,
    createdAt: now,
  });

  return { ok: true, state: next, order };
}

export function applyStockAdjustment(
  state: DemoState,
  opts: {
    variantId: string;
    delta: number;
    type: "RECEIVE" | "ADJUST" | "DAMAGED" | "SYNC_DEMO";
    reason: string;
    actor?: string;
    newCostPaise?: number;
  }
): { ok: true; state: DemoState } | { ok: false; error: string } {
  const next = cloneState(state);
  const found = findVariant(next, opts.variantId);
  if (!found) return { ok: false, error: "Variant not found." };
  const prevQty = found.variant.qtyAvailable;
  const newQty = prevQty + opts.delta;
  if (newQty < 0) return { ok: false, error: "Cannot reduce stock below zero." };
  found.variant.qtyAvailable = newQty;
  if (opts.type === "RECEIVE" && opts.newCostPaise && opts.newCostPaise > 0) {
    found.product.costPaise = opts.newCostPaise;
  }
  const now = new Date().toISOString();
  next.stockMovements.unshift({
    id: uid("mov"),
    variantId: found.variant.id,
    sku: found.variant.sku,
    productTitle: found.product.title,
    type: opts.type,
    delta: opts.delta,
    prevQty,
    newQty,
    reason: opts.reason || opts.type,
    actor: opts.actor || "Admin (Demo)",
    createdAt: now,
  });
  next.staffActivity.unshift({
    id: uid("act"),
    actor: opts.actor || "Admin (Demo)",
    role: "Admin",
    action: `${opts.type} ${found.variant.sku}: ${prevQty} → ${newQty} (${opts.reason})`,
    createdAt: now,
  });
  return { ok: true, state: next };
}

export function applyCreateProduct(state: DemoState, product: DemoProduct): DemoState {
  const next = cloneState(state);
  next.products.unshift(product);
  const now = new Date().toISOString();
  for (const v of product.variants) {
    next.stockMovements.unshift({
      id: uid("mov"),
      variantId: v.id,
      sku: v.sku,
      productTitle: product.title,
      type: "RECEIVE",
      delta: v.qtyAvailable,
      prevQty: 0,
      newQty: v.qtyAvailable,
      reason: "New product opening stock",
      actor: "Admin (Demo)",
      createdAt: now,
    });
  }
  const existingCat = next.categories.find(
    (c: DemoCategory) => c.department === product.department && c.name.toLowerCase() === product.category.toLowerCase()
  );
  if (!existingCat) {
    next.categories.push({ department: product.department, name: product.category, count: 1 });
  }
  next.staffActivity.unshift({
    id: uid("act"),
    actor: "Admin (Demo)",
    role: "Admin",
    action: `Created product "${product.title}" (${product.styleCode})`,
    createdAt: now,
  });
  return next;
}

export function applyAddExpense(state: DemoState, exp: Omit<DemoExpense, "id">): DemoState {
  const next = cloneState(state);
  next.expenses.unshift({ ...exp, id: uid("exp") });
  next.staffActivity.unshift({
    id: uid("act"),
    actor: "CEO / Owner (Demo)",
    role: "CEO",
    action: `Recorded expense "${exp.name}" (₹${Math.round(exp.amountPaise / 100).toLocaleString("en-IN")})`,
    createdAt: new Date().toISOString(),
  });
  return next;
}

export function applyOrderStatusChange(
  state: DemoState,
  orderId: string,
  newStatus: DemoOrder["status"]
): DemoState {
  const next = cloneState(state);
  const ord = next.orders.find((o) => o.id === orderId);
  if (!ord || ord.status === newStatus) return state;
  const prevStatus = ord.status;
  ord.status = newStatus;
  const now = new Date(Date.now() + next.demoClockOffsetMins * 60_000).toISOString();

  if ((newStatus === "REFUNDED" || newStatus === "CANCELLED") && prevStatus !== "REFUNDED" && prevStatus !== "CANCELLED") {
    ord.paymentStatus = "REFUNDED";
    ord.refundedPaise = ord.totalPaise;
    // Restore sellable stock
    for (const it of ord.items) {
      const found = findVariant(next, it.variantId);
      if (found) {
        const pq = found.variant.qtyAvailable;
        found.variant.qtyAvailable += it.qty;
        next.stockMovements.unshift({
          id: uid("mov"),
          variantId: it.variantId,
          sku: found.variant.sku,
          productTitle: it.title,
          type: "RETURN_RESTORE",
          delta: it.qty,
          prevQty: pq,
          newQty: found.variant.qtyAvailable,
          reason: `${newStatus} on ${ord.orderNumber}`,
          actor: "Admin (Demo)",
          createdAt: now,
        });
      }
    }
    // Reverse loyalty points earned
    const cust = next.customers.find((c) => c.id === ord.customerId);
    if (cust && ord.loyaltyPointsEarned > 0) {
      cust.loyaltyPoints = Math.max(0, cust.loyaltyPoints - ord.loyaltyPointsEarned);
      next.loyaltyTxs.unshift({
        id: uid("ltx"),
        customerId: cust.id,
        orderNumber: ord.orderNumber,
        type: "REVERSAL",
        points: -ord.loyaltyPointsEarned,
        note: `Reversed due to ${newStatus} on ${ord.orderNumber}`,
        createdAt: now,
      });
    }
  }

  next.notifications.unshift({
    id: uid("ntf"),
    audience: "CUSTOMER",
    type: `ORDER_${newStatus}`,
    title: `Order ${ord.orderNumber}: ${newStatus.replace(/_/g, " ")}`,
    body: `Your order status has been updated to ${newStatus.replace(/_/g, " ")} (Simulated).`,
    href: "/account/",
    read: false,
    createdAt: now,
  });

  const wa = next.waThreads.find((t) => t.customerId === ord.customerId) || next.waThreads[0];
  if (wa) {
    wa.messages.push({
      id: uid("wm"),
      direction: "OUTBOUND",
      eventType: `ORDER_${newStatus}`,
      body: `SKRIVOO Update (Simulated): Order ${ord.orderNumber} is now ${newStatus.replace(/_/g, " ")}.`,
      createdAt: now,
    });
  }

  return next;
}
