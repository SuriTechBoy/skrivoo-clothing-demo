import { describe, expect, it } from "vitest";
import {
  applyBatchStockReceive,
  applyOnlineCheckout,
  applyOrderStatusChange,
  applyPosSale,
  applyStockAdjustment,
  buildInitialState,
  previewCsvStockReceive,
} from "@/lib/demo-db/engine";
import { computeCeoMetrics } from "@/lib/demo-db/analytics";
import { calculateCartPricing, validateCoupon } from "@/lib/demo-db/pricing";
import { runBrowserBusinessAi, runBrowserCustomerAi } from "@/lib/demo-db/ai";
import type { DemoProduct, SeedPayload } from "@/lib/demo-db/schema";

function makeProduct(idx: number): DemoProduct {
  const code = `DEMO-${String(idx).padStart(3, "0")}`;
  return {
    id: `p_${idx}`,
    styleCode: code,
    slug: `style-${idx}`,
    title: `Style ${idx}`,
    description: "Test",
    department: "Men",
    alsoInDepartment: null,
    category: "Casual Shirt",
    fit: "Regular",
    fabric: "Cotton",
    sourcing: "own",
    pricePaise: 119900,
    compareAtPaise: 149900,
    costPaise: 60000,
    status: "PUBLISHED",
    isNewArrival: true,
    isBestseller: false,
    isShivaEdit: false,
    photoVerified: true,
    media: [{ id: `m_${idx}`, colour: "Black", url: "/media/brand/skrivoo-logo-black.webp", sortOrder: 0 }],
    variants: [
      { id: `v_${idx}`, sku: `${code}-01`, colour: "Black", size: "L", barcode: `8900000${String(idx).padStart(6, "0")}`, qtyAvailable: 3, qtyReserved: 0, reorderPoint: 2 },
    ],
    createdAt: "2026-12-01T00:00:00.000Z",
  };
}

const MOCK_SEED: SeedPayload = {
  generatedAt: "2026-12-27T00:00:00.000Z",
  categories: [
    { department: "Men", name: "Casual Shirt" },
    { department: "Gym Wear", name: "Compression Top" },
    { department: "Accessories", name: "Perfumes" },
  ],
  coupons: [
    { code: "AFTERDARK10", type: "PERCENT", value: 10, minOrderPaise: 99900, active: true, description: "10% off above ₹999" },
    { code: "SHIVA200", type: "FLAT", value: 20000, minOrderPaise: 149900, active: true, description: "₹200 flat off above ₹1,499" },
    { code: "EXPIRED50", type: "FLAT", value: 5000, minOrderPaise: 10000, expiresAt: "2020-01-01", active: true, description: "Expired offer" },
    { code: "MEGA5000", type: "FLAT", value: 500000, minOrderPaise: 10000, maxDiscountPaise: 30000, active: true, description: "Capped ₹300 max" },
  ],
  customers: [
    { id: "c1", name: "Arjun Demo", phone: "+91 90000 00001", city: "Tirupati", loyaltyPoints: 150, optIn: true, segment: "VIP" },
  ],
  products: [
    ...Array.from({ length: 50 }, (_, i) => makeProduct(i + 1)),
    {
      id: "p_gym", styleCode: "DEMO-GYM", slug: "gym-comp", title: "Compression Training Tee", description: "Test",
      department: "Gym Wear", alsoInDepartment: null, category: "Compression Top", fit: "Athletic", fabric: "Poly-Spandex",
      sourcing: "own", pricePaise: 89900, compareAtPaise: null, costPaise: 40000,
      status: "PUBLISHED", isNewArrival: false, isBestseller: false, isShivaEdit: false, photoVerified: true,
      media: [{ id: "mg", colour: "Black", url: "/media/brand/skrivoo-logo-black.webp", sortOrder: 0 }],
      variants: [{ id: "v_gym", sku: "DEMO-GYM-01", colour: "Black", size: "M", barcode: "8900000099902", qtyAvailable: 5, qtyReserved: 0, reorderPoint: 2 }],
      createdAt: "2026-12-01T00:00:00.000Z",
    },
    {
      id: "p_prf", styleCode: "DEMO-PRF", slug: "night-perfume", title: "Oud Night Perfume", description: "Test",
      department: "Accessories", alsoInDepartment: "Gym Wear", category: "Perfumes", fit: "Regular", fabric: "Glass",
      sourcing: "external", pricePaise: 99900, compareAtPaise: null, costPaise: 50000,
      status: "PUBLISHED", isNewArrival: false, isBestseller: false, isShivaEdit: false, photoVerified: true,
      media: [{ id: "mp", colour: "Black", url: "/media/brand/skrivoo-logo-black.webp", sortOrder: 0 }],
      variants: [{ id: "v_prf", sku: "DEMO-PRF-01", colour: "Black", size: "100ml", barcode: "8900000099903", qtyAvailable: 5, qtyReserved: 0, reorderPoint: 2 }],
      createdAt: "2026-12-01T00:00:00.000Z",
    },
  ],
  demoBusinessOrders: [
    {
      id: "ho1", orderNumber: "SYN-001", channel: "ONLINE", paymentMethod: "UPI", status: "DELIVERED", paymentStatus: "SUCCESS",
      customerIsNew: true, city: "Hyderabad", state: "Telangana", source: "Web", subtotalPaise: 150000, discountPaise: 0, shippingPaise: 0,
      gstPaise: 0, returnDeductionPaise: 0, refundPaise: 0, netSalesPaise: 150000, gatewayFeePaise: 3000, courierCostPaise: 5000, packagingCostPaise: 1500,
      createdAt: "2026-11-10T10:00:00.000Z",
    },
  ],
  demoBusinessExpenses: [
    { id: "e1", name: "Rent", category: "Rent", amountPaise: 50000, expenseDate: "2026-11-01", paymentMethod: "BANK", frequency: "RECURRING", isStockExpenditure: false },
  ],
  demoBusinessProductAgg: [
    { styleCode: "DEMO-001", title: "Style 1", department: "Men", category: "Casual Shirt", sourcing: "own", units: 10, revenuePaise: 150000, costPaise: 90000 },
  ],
  demoBusinessDeptMonthly: [
    { month: "2026-11", department: "Men", revenuePaise: 150000 },
  ],
};

function sumStock(state: ReturnType<typeof buildInitialState>): number {
  return state.products.reduce((s, p) => s + p.variants.reduce((vs, v) => vs + v.qtyAvailable, 0), 0);
}

describe("SKRIVOO Phase 9.3 — Atomic CSV Batch Stock Receiving (BUG-005)", () => {
  it.each([1, 5, 10, 50])("atomically receives %d product(s) with exact per-SKU & total deltas", (count) => {
    const s = buildInitialState(MOCK_SEED);
    const beforeTotal = sumStock(s);
    const lines = ["SKU,Quantity,UnitCostINR"];
    let expectedAdd = 0;
    for (let i = 1; i <= count; i++) {
      const qty = (i % 7) + 1;
      expectedAdd += qty;
      lines.push(`DEMO-${String(i).padStart(3, "0")}-01,${qty},${i === 1 ? 650 : ""}`);
    }
    const csv = lines.join("\n");
    const res = applyBatchStockReceive(s, csv, { actor: "QA Bot", reference: `BATCH-${count}` });
    expect(res.ok).toBe(true);
    if (!res.ok) return;
    expect(res.updatedCount).toBe(count);
    expect(res.totalUnitsAdded).toBe(expectedAdd);
    expect(sumStock(res.state)).toBe(beforeTotal + expectedAdd);
    for (let i = 1; i <= count; i++) {
      const qty = (i % 7) + 1;
      expect(res.state.products[i - 1]!.variants[0]!.qtyAvailable).toBe(3 + qty);
    }
    expect(res.state.products[0]!.costPaise).toBe(65000);
    // Stock movement history preserved per row
    expect(res.state.stockMovements.length).toBe(s.stockMovements.length + count);

    // Duplicate upload of identical CSV is explicitly rejected
    const dup = applyBatchStockReceive(res.state, csv, { actor: "QA Bot" });
    expect(dup.ok).toBe(false);
    if (!dup.ok) expect(dup.preview.duplicateBatch).toBe(true);
  });

  it("rejects repeated SKU, invalid SKU, negative qty, empty qty, and invalid cost with ZERO partial writes", () => {
    const s = buildInitialState(MOCK_SEED);
    const beforeTotal = sumStock(s);

    const cases: [string, string, string][] = [
      ["repeated SKU", "DEMO-001-01,5\nDEMO-002-01,3\nDEMO-001-01,2", "DUPLICATE_SKU"],
      ["invalid SKU", "DEMO-001-01,5\nNO-SUCH-SKU,4", "INVALID_SKU"],
      ["negative qty", "DEMO-001-01,5\nDEMO-002-01,-2", "NEGATIVE_QTY"],
      ["empty qty", "DEMO-001-01,5\nDEMO-002-01,", "EMPTY_QTY"],
      ["invalid cost", "DEMO-001-01,5,-10", "INVALID_COST"],
    ];

    for (const [, csv, expectedStatus] of cases) {
      const preview = previewCsvStockReceive(s, csv);
      expect(preview.canCommit).toBe(false);
      expect(preview.rows.some((r) => r.status === expectedStatus)).toBe(true);
      const res = applyBatchStockReceive(s, csv);
      expect(res.ok).toBe(false);
      // Verify zero partial writes on original state
      expect(sumStock(s)).toBe(beforeTotal);
      expect(s.products[0]!.variants[0]!.qtyAvailable).toBe(3);
    }
  });
});

describe("SKRIVOO Phase 9.3 — Pricing, AI, Isolation & Sync Regression", () => {
  it("BUG-001: SHIVA200 deducts exactly ₹200 (20000 paise), NOT ₹20,000", () => {
    const res = calculateCartPricing({
      lines: [{ pricePaise: 119900, qty: 2 }],
      coupons: MOCK_SEED.coupons,
      couponCode: "SHIVA200",
    });
    expect(res.subtotalPaise).toBe(239800);
    expect(res.couponDiscountPaise).toBe(20000);
    expect(res.shippingPaise).toBe(0);
    expect(res.totalPaise).toBe(219800);
  });

  it("BUG-007: validates invalid, expired, minimum order, already-applied, and max-discount coupons", () => {
    expect(validateCoupon(MOCK_SEED.coupons, "BADCODE", 200000).message).toBe("This coupon code is invalid.");
    expect(validateCoupon(MOCK_SEED.coupons, "EXPIRED50", 200000).message).toBe("This offer has expired.");
    expect(validateCoupon(MOCK_SEED.coupons, "SHIVA200", 50000).message).toMatch(/minimum order value/i);
    expect(validateCoupon(MOCK_SEED.coupons, "SHIVA200", 200000, { alreadyAppliedCode: "SHIVA200" }).message).toBe("This coupon is already applied.");
    expect(validateCoupon(MOCK_SEED.coupons, "MEGA5000", 200000).discountPaise).toBe(30000);
    expect(validateCoupon(MOCK_SEED.coupons, "SHIVA200", 0).valid).toBe(false);
    const p10 = calculateCartPricing({ lines: [{ pricePaise: 120000, qty: 1 }], coupons: MOCK_SEED.coupons, couponCode: "AFTERDARK10" });
    expect(p10.couponDiscountPaise).toBe(12000);
    expect(p10.totalPaise).toBe(108000);
  });

  it("BUG-014: handles delivery questions before catalogue search", () => {
    const s = buildInitialState(MOCK_SEED);
    const res = runBrowserCustomerAi(s, "Do you deliver to Hyderabad?", { department: "Men", category: "Jeans" });
    expect(res.intent).toBe("DELIVERY_INFO");
    expect(res.products.length).toBe(0);
    expect(res.reply).toMatch(/Tirupati/i);
    expect(res.reply).toMatch(/Pan-India/i);
  });

  it("BUG-010: Business AI routes distinct owner intents accurately", () => {
    const s = buildInitialState(MOCK_SEED);
    expect(runBrowserBusinessAi(s, "What are my expenses?", "SAMPLE_12M").intent).toBe("EXPENSES");
    expect(runBrowserBusinessAi(s, "Which products are out of stock?", "SAMPLE_12M").intent).toBe("OUT_OF_STOCK");
    expect(runBrowserBusinessAi(s, "Show worst performing products", "SAMPLE_12M").intent).toBe("WORST_PRODUCTS");
    expect(runBrowserBusinessAi(s, "Do we have a Hyderabad branch?", "SAMPLE_12M").intent).toBe("STORE_SCOPE");
    expect(runBrowserBusinessAi(s, "What is our return rate?", "SAMPLE_12M").intent).toBe("RETURNS_REFUNDS");
    expect(runBrowserBusinessAi(s, "Daily business briefing", "SAMPLE_12M").intent).toBe("DAILY_BRIEFING");
    expect(runBrowserBusinessAi(s, "blorp quantum xyzzy", "SAMPLE_12M").intent).toBe("CLARIFICATION_NEEDED");
  });

  it("keeps Demo Business Data and Current Store Data isolated", () => {
    const s = buildInitialState(MOCK_SEED);
    expect(computeCeoMetrics(s, "SAMPLE_12M", "all").netRevenuePaise).toBe(150000);
    expect(computeCeoMetrics(s, "LIVE_LOCAL", "all").netRevenuePaise).toBe(0);
  });

  it("handles live sync 3 -> POS 2 -> Online 0 sold out, blocks oversell & refunds", () => {
    let s = buildInitialState(MOCK_SEED);
    const posRes = applyPosSale(s, { lines: [{ variantId: "v_1", qty: 1 }], discountPaise: 0, paymentSplits: [{ method: "UPI", amountPaise: 119900 }], idempotencyKey: "k1" });
    expect(posRes.ok).toBe(true);
    if (!posRes.ok) return;
    s = posRes.state;
    expect(s.products[0]!.variants[0]!.qtyAvailable).toBe(2);
    expect(applyPosSale(s, { lines: [{ variantId: "v_1", qty: 1 }], discountPaise: 0, paymentSplits: [{ method: "UPI", amountPaise: 119900 }], idempotencyKey: "k1" }).ok).toBe(false);

    s.cart = [{ variantId: "v_1", productId: "p_1", styleCode: "DEMO-001", slug: "style-1", title: "Style 1", colour: "Black", size: "L", imageUrl: "", pricePaise: 119900, costPaise: 60000, qty: 2 }];
    const chk = applyOnlineCheckout(s, { customerName: "Arjun", city: "Hyderabad", couponCode: "SHIVA200", redeemPoints: 0, paymentMethod: "UPI", idempotencyKey: "chk1" });
    expect(chk.ok).toBe(true);
    if (!chk.ok) return;
    expect(chk.order.discountPaise).toBe(20000);
    expect(chk.order.totalPaise).toBe(219800);
    s = chk.state;
    expect(s.products[0]!.variants[0]!.qtyAvailable).toBe(0);
    expect(applyStockAdjustment(s, { variantId: "v_1", delta: -1, type: "ADJUST", reason: "test" }).ok).toBe(false);
    expect(applyOrderStatusChange(s, chk.order.id, "REFUNDED").products[0]!.variants[0]!.qtyAvailable).toBe(2);
  });

  it("never returns Perfumes for Gym Wear queries", () => {
    const s = buildInitialState(MOCK_SEED);
    const res = runBrowserCustomerAi(s, "Show gym wear");
    expect(res.products.every((p) => p.department === "Gym Wear")).toBe(true);
    expect(res.products.some((p) => /perfume/i.test(p.title))).toBe(false);
  });
});
