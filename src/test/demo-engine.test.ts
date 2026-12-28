import { describe, expect, it } from "vitest";
import {
  applyOnlineCheckout,
  applyOrderStatusChange,
  applyPosSale,
  applyStockAdjustment,
  buildInitialState,
} from "@/lib/demo-db/engine";
import { computeCeoMetrics } from "@/lib/demo-db/analytics";
import { runBrowserCustomerAi } from "@/lib/demo-db/ai";
import type { SeedPayload } from "@/lib/demo-db/schema";

const MOCK_SEED: SeedPayload = {
  generatedAt: "2026-12-27T00:00:00.000Z",
  categories: [
    { department: "Men", name: "Casual Shirt" },
    { department: "Gym Wear", name: "Compression Top" },
    { department: "Accessories", name: "Perfumes" },
  ],
  coupons: [
    { code: "AFTERDARK10", type: "PERCENT", value: 10, minOrderPaise: 99900, active: true, description: "10% off" },
  ],
  customers: [
    { id: "c1", name: "Arjun Demo", phone: "+91 90000 00001", city: "Tirupati", loyaltyPoints: 150, optIn: true, segment: "VIP" },
  ],
  products: [
    {
      id: "p1", styleCode: "DEMO-001", slug: "studio-shirt", title: "Black Studio Shirt", description: "Test",
      department: "Men", alsoInDepartment: null, category: "Casual Shirt", fit: "Regular", fabric: "Cotton",
      sourcing: "own", pricePaise: 119900, compareAtPaise: 149900, costPaise: 60000,
      status: "PUBLISHED", isNewArrival: true, isBestseller: true, isShivaEdit: false, photoVerified: true,
      media: [{ id: "m1", colour: "Black", url: "/media/brand/skrivoo-logo-black.webp", sortOrder: 0 }],
      variants: [{ id: "v1", sku: "DEMO-001-L", colour: "Black", size: "L", barcode: "890000000001", qtyAvailable: 3, qtyReserved: 0, reorderPoint: 2 }],
      createdAt: "2026-12-01T00:00:00.000Z",
    },
    {
      id: "p2", styleCode: "DEMO-GYM", slug: "gym-comp", title: "Compression Training Tee", description: "Test",
      department: "Gym Wear", alsoInDepartment: null, category: "Compression Top", fit: "Athletic", fabric: "Poly-Spandex",
      sourcing: "own", pricePaise: 89900, compareAtPaise: null, costPaise: 40000,
      status: "PUBLISHED", isNewArrival: false, isBestseller: false, isShivaEdit: false, photoVerified: true,
      media: [{ id: "m2", colour: "Black", url: "/media/brand/skrivoo-logo-black.webp", sortOrder: 0 }],
      variants: [{ id: "v2", sku: "DEMO-GYM-M", colour: "Black", size: "M", barcode: "890000000002", qtyAvailable: 5, qtyReserved: 0, reorderPoint: 2 }],
      createdAt: "2026-12-01T00:00:00.000Z",
    },
    {
      id: "p3", styleCode: "DEMO-PRF", slug: "night-perfume", title: "Oud Night Perfume", description: "Test",
      department: "Accessories", alsoInDepartment: "Gym Wear", category: "Perfumes", fit: "Regular", fabric: "Glass",
      sourcing: "external", pricePaise: 99900, compareAtPaise: null, costPaise: 50000,
      status: "PUBLISHED", isNewArrival: false, isBestseller: false, isShivaEdit: false, photoVerified: true,
      media: [{ id: "m3", colour: "Black", url: "/media/brand/skrivoo-logo-black.webp", sortOrder: 0 }],
      variants: [{ id: "v3", sku: "DEMO-PRF-100", colour: "Black", size: "100ml", barcode: "890000000003", qtyAvailable: 5, qtyReserved: 0, reorderPoint: 2 }],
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
    { styleCode: "DEMO-001", title: "Black Studio Shirt", department: "Men", category: "Casual Shirt", sourcing: "own", units: 10, revenuePaise: 150000, costPaise: 90000 },
  ],
  demoBusinessDeptMonthly: [
    { month: "2026-11", department: "Men", revenuePaise: 150000 },
  ],
};

describe("SKRIVOO Public Demo Engine", () => {
  it("keeps Demo Business Data and Current Store Data strictly isolated", () => {
    const s = buildInitialState(MOCK_SEED);
    const sample = computeCeoMetrics(s, "SAMPLE_12M", "all");
    const live = computeCeoMetrics(s, "LIVE_LOCAL", "all");
    expect(sample.datasetLabel).toBe("Demo Business Data");
    expect(sample.netRevenuePaise).toBe(150000);
    expect(live.datasetLabel).toBe("Current Store Data");
    expect(live.netRevenuePaise).toBe(0);
  });

  it("handles live sync 3 -> POS 2 -> Online 1 -> 0 sold out and blocks negative stock", () => {
    let s = buildInitialState(MOCK_SEED);
    const posRes = applyPosSale(s, { lines: [{ variantId: "v1", qty: 1 }], discountPaise: 0, paymentSplits: [{ method: "UPI", amountPaise: 119900 }], idempotencyKey: "k1" });
    expect(posRes.ok).toBe(true);
    if (!posRes.ok) return;
    s = posRes.state;
    expect(s.products[0]!.variants[0]!.qtyAvailable).toBe(2);

    // Duplicate idempotency key is rejected
    const dup = applyPosSale(s, { lines: [{ variantId: "v1", qty: 1 }], discountPaise: 0, paymentSplits: [{ method: "UPI", amountPaise: 119900 }], idempotencyKey: "k1" });
    expect(dup.ok).toBe(false);

    // Online checkout drops 2 -> 1
    s.cart = [{ variantId: "v1", productId: "p1", styleCode: "DEMO-001", slug: "studio-shirt", title: "Black Studio Shirt", colour: "Black", size: "L", imageUrl: "", pricePaise: 119900, costPaise: 60000, qty: 2 }];
    const chk = applyOnlineCheckout(s, { customerName: "Arjun", city: "Hyderabad", couponCode: "AFTERDARK10", redeemPoints: 0, paymentMethod: "UPI", idempotencyKey: "chk1" });
    expect(chk.ok).toBe(true);
    if (!chk.ok) return;
    s = chk.state;
    expect(s.products[0]!.variants[0]!.qtyAvailable).toBe(0);

    // Cannot oversell 0 stock
    const over = applyStockAdjustment(s, { variantId: "v1", delta: -1, type: "ADJUST", reason: "test" });
    expect(over.ok).toBe(false);

    // Refund restores stock & reverses loyalty
    const refState = applyOrderStatusChange(s, chk.order.id, "REFUNDED");
    expect(refState.products[0]!.variants[0]!.qtyAvailable).toBe(2);
  });

  it("never returns Perfumes when customer asks for Gym Wear", () => {
    const s = buildInitialState(MOCK_SEED);
    const res = runBrowserCustomerAi(s, "Show gym wear");
    expect(res.products.length).toBeGreaterThan(0);
    expect(res.products.every((p) => p.department === "Gym Wear")).toBe(true);
    expect(res.products.some((p) => /perfume/i.test(p.title) || /perfume/i.test(p.category))).toBe(false);
  });
});
