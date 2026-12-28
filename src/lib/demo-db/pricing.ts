import type { DemoCoupon } from "./schema";

export const FREE_SHIPPING_THRESHOLD_PAISE = 99900; // ₹999
export const FLAT_SHIPPING_PAISE = 7900; // ₹79
export const LOYALTY_POINT_VALUE_PAISE = 100; // 1 pt = ₹1
export const LOYALTY_MAX_REDEEM_POINTS = 500;

export interface CouponValidationResult {
  valid: boolean;
  coupon: DemoCoupon | null;
  discountPaise: number;
  message: string;
  tone: "idle" | "ok" | "err";
}

export interface CartPricingBreakdown {
  subtotalPaise: number;
  couponCode?: string;
  couponDiscountPaise: number;
  couponValidation: CouponValidationResult;
  loyaltyPointsRedeemed: number;
  loyaltyDiscountPaise: number;
  afterDiscountPaise: number;
  shippingPaise: number;
  totalPaise: number;
  estimatedEarnPoints: number;
}

/**
 * Single authoritative coupon validator using integer paise strictly throughout.
 * NOTE: For FLAT coupons, coupon.value is ALREADY stored in integer paise (e.g. 20000 = ₹200).
 * For PERCENT coupons, coupon.value is percentage points (e.g. 10 = 10%).
 */
export function validateCoupon(
  coupons: DemoCoupon[],
  rawCode: string | undefined,
  subtotalPaise: number,
  options?: { alreadyAppliedCode?: string; nowIso?: string }
): CouponValidationResult {
  const code = (rawCode || "").trim().toUpperCase();
  if (!code) {
    return { valid: false, coupon: null, discountPaise: 0, message: "", tone: "idle" };
  }

  if (options?.alreadyAppliedCode && options.alreadyAppliedCode.toUpperCase() === code) {
    const existing = coupons.find((c) => c.code.toUpperCase() === code) || null;
    if (existing) {
      const disc = computeRawCouponDiscountPaise(existing, subtotalPaise);
      return {
        valid: true,
        coupon: existing,
        discountPaise: disc,
        message: "This coupon is already applied.",
        tone: "ok",
      };
    }
  }

  if (subtotalPaise <= 0) {
    return {
      valid: false,
      coupon: null,
      discountPaise: 0,
      message: "Add items to your bag before applying a coupon.",
      tone: "err",
    };
  }

  const coupon = coupons.find((c) => c.code.toUpperCase() === code);
  if (!coupon) {
    return {
      valid: false,
      coupon: null,
      discountPaise: 0,
      message: "This coupon code is invalid.",
      tone: "err",
    };
  }

  if (!coupon.active) {
    return {
      valid: false,
      coupon,
      discountPaise: 0,
      message: "This offer is no longer active.",
      tone: "err",
    };
  }

  const nowMs = options?.nowIso ? Date.parse(options.nowIso) : Date.now();
  if (coupon.expiresAt && Number.isFinite(Date.parse(coupon.expiresAt)) && Date.parse(coupon.expiresAt) < nowMs) {
    return {
      valid: false,
      coupon,
      discountPaise: 0,
      message: "This offer has expired.",
      tone: "err",
    };
  }

  if (subtotalPaise < coupon.minOrderPaise) {
    const minInr = Math.round(coupon.minOrderPaise / 100).toLocaleString("en-IN");
    return {
      valid: false,
      coupon,
      discountPaise: 0,
      message: `Your cart does not meet the minimum order value of ₹${minInr}.`,
      tone: "err",
    };
  }

  const discountPaise = computeRawCouponDiscountPaise(coupon, subtotalPaise);
  const discInr = Math.round(discountPaise / 100).toLocaleString("en-IN");
  return {
    valid: true,
    coupon,
    discountPaise,
    message: `Coupon applied successfully! You save ₹${discInr}.`,
    tone: "ok",
  };
}

function computeRawCouponDiscountPaise(coupon: DemoCoupon, subtotalPaise: number): number {
  let raw = 0;
  if (coupon.type === "PERCENT") {
    raw = Math.round((subtotalPaise * coupon.value) / 100);
  } else {
    // FLAT coupon.value is strictly in integer paise (20000 paise = ₹200).
    raw = Math.round(coupon.value);
  }
  if (typeof coupon.maxDiscountPaise === "number" && coupon.maxDiscountPaise >= 0) {
    raw = Math.min(raw, coupon.maxDiscountPaise);
  }
  return Math.max(0, Math.min(subtotalPaise, raw));
}

/**
 * Single authoritative cart/order pricing breakdown shared across:
 * Shopping Bag, Checkout Preview, Order Creation, Confirmations, Receipts & Invoices.
 */
export function calculateCartPricing(params: {
  lines: { pricePaise: number; qty: number }[];
  coupons: DemoCoupon[];
  couponCode?: string;
  availableLoyaltyPoints?: number;
  requestedRedeemPoints?: number;
  nowIso?: string;
}): CartPricingBreakdown {
  const subtotalPaise = params.lines.reduce(
    (sum, line) => sum + Math.max(0, Math.round(line.pricePaise)) * Math.max(0, Math.round(line.qty)),
    0
  );

  const couponValidation = validateCoupon(params.coupons, params.couponCode, subtotalPaise, {
    nowIso: params.nowIso,
  });

  const couponDiscountPaise = couponValidation.valid ? couponValidation.discountPaise : 0;
  const afterCoupon = Math.max(0, subtotalPaise - couponDiscountPaise);

  const maxAvail = Math.max(0, Math.floor(params.availableLoyaltyPoints || 0));
  const maxBySubtotal = Math.floor(afterCoupon / LOYALTY_POINT_VALUE_PAISE);
  const req = Math.max(0, Math.floor(params.requestedRedeemPoints || 0));
  const loyaltyPointsRedeemed = Math.min(req, maxAvail, LOYALTY_MAX_REDEEM_POINTS, maxBySubtotal);
  const loyaltyDiscountPaise = loyaltyPointsRedeemed * LOYALTY_POINT_VALUE_PAISE;

  const afterDiscountPaise = Math.max(0, afterCoupon - loyaltyDiscountPaise);
  const shippingPaise =
    subtotalPaise === 0 || afterCoupon >= FREE_SHIPPING_THRESHOLD_PAISE ? 0 : FLAT_SHIPPING_PAISE;
  const totalPaise = Math.max(0, afterDiscountPaise + shippingPaise);
  const estimatedEarnPoints = totalPaise > 0 ? Math.max(5, Math.floor(totalPaise / 5000)) : 0;

  return {
    subtotalPaise,
    couponCode: couponValidation.valid ? couponValidation.coupon?.code : undefined,
    couponDiscountPaise,
    couponValidation,
    loyaltyPointsRedeemed,
    loyaltyDiscountPaise,
    afterDiscountPaise,
    shippingPaise,
    totalPaise,
    estimatedEarnPoints,
  };
}
