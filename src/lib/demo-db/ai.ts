import type { DatasetMode, DemoProduct, DemoState, DepartmentName } from "./schema";
import { sortSizes } from "@/lib/catalog/size-sort";
import { computeCeoMetrics } from "./analytics";
import { FLAT_SHIPPING_PAISE, FREE_SHIPPING_THRESHOLD_PAISE } from "./pricing";

export interface DemoAiProduct {
  styleCode: string;
  slug: string;
  title: string;
  department: DepartmentName;
  category: string;
  pricePaise: number;
  imageUrl: string;
  availableSizes: string[];
}

export interface DemoAiResult {
  reply: string;
  intent: string;
  products: DemoAiProduct[];
  context: {
    department?: DepartmentName;
    category?: string;
    colour?: string;
    size?: string;
    maxPricePaise?: number;
  };
}

function toAiCard(p: DemoProduct, colour?: string): DemoAiProduct {
  const inStockVars = p.variants.filter((v) => v.qtyAvailable > 0 && (!colour || v.colour.toLowerCase().includes(colour.toLowerCase())));
  return {
    styleCode: p.styleCode,
    slug: p.slug,
    title: p.title,
    department: p.department,
    category: p.category,
    pricePaise: p.pricePaise,
    imageUrl: (colour ? p.media.find((m) => m.colour.toLowerCase().includes(colour.toLowerCase()))?.url : null) || p.media[0]?.url || "/media/brand/skrivoo-logo-black.webp",
    availableSizes: sortSizes(Array.from(new Set(inStockVars.map((v) => v.size)))),
  };
}

function extractBudgetPaise(q: string): number | undefined {
  const m =
    q.match(/(?:under|below|less than|within|upto|up to|లోపు|कम|₹|rs\.?)\s*(\d{3,5})/i) ||
    q.match(/(\d{3,5})\s*(?:లోపు|lopu|से कम|under|below)/i);
  return m?.[1] ? Number(m[1]) * 100 : undefined;
}

export function runBrowserCustomerAi(
  state: DemoState,
  message: string,
  prevContext: DemoAiResult["context"] = {}
): DemoAiResult {
  const raw = message.trim();
  const q = raw.toLowerCase().replace(/(\d),(\d{3})/g, "$1$2");

  if (/^(clear|reset|new\s*chat|restart)[!. ]*$/i.test(q)) {
    return {
      intent: "CLEARED",
      reply: "Conversation reset! Ask me in English, Telugu, Tenglish, or Hindi for gym wear, black shirts, oversized tees, footwear, delivery, or offers.",
      products: [],
      context: {},
    };
  }

  // Confidentiality guard
  if (/(profit|margin|salary|cost_paise|wholesale\s*cost|manufacturing\s*cost|revenue\s*report)/i.test(q)) {
    return {
      intent: "BLOCKED",
      reply: "Private store financials, profit margins, costs, and salaries are restricted to the CEO portal.",
      products: [],
      context: prevContext,
    };
  }

  // BUG-014 FIX: Delivery / Shipping / Pan-India coverage BEFORE catalogue search!
  if (/(deliver(y|ies)?\s*(to|in|across|available|charges?|fee|cost|days?|time|unda|chestara)?|do you deliver|can you deliver|shipping\s*(to|charges?|fee|cost|days?|time|across)|how many days|courier|cod\b|pan[- ]?india|hyderabad ki delivery)/i.test(q)) {
    const freeMin = Math.round(FREE_SHIPPING_THRESHOLD_PAISE / 100).toLocaleString("en-IN");
    const fee = Math.round(FLAT_SHIPPING_PAISE / 100);
    return {
      intent: "DELIVERY_INFO",
      reply: `Yes! All online orders are dispatched from our single physical store in Tirupati, Andhra Pradesh with Pan-India delivery (including Hyderabad, Bengaluru, Chennai, Mumbai & Delhi), subject to pin-code serviceability.\n• Demo shipping policy: FREE shipping on eligible orders of ₹${freeMin} and above (₹${fee} flat below ₹${freeMin}).\n• Exact courier ETA depends on destination pin code and dispatch policies.`,
      products: [],
      context: prevContext,
    };
  }

  if (/(order\s*(status|id|number|tracking)?|track\s*(my|the|an|order|parcel|shipment)|where\s*is\s*my|ఆర్డర్|ऑर्डर)/i.test(q) && !/\btrack\s*pants?\b/i.test(q)) {
    const latest = state.orders[0];
    if (!latest) {
      return {
        intent: "ORDER_NONE",
        reply: "No online orders have been placed in this demo browser yet. Add an item to your bag and complete simulated checkout to track it here!",
        products: [],
        context: prevContext,
      };
    }
    return {
      intent: "ORDER_TRACKING",
      reply: `Latest order: ${latest.orderNumber} · Status: ${latest.status} · Total: ₹${Math.round(latest.totalPaise / 100).toLocaleString("en-IN")} · City: ${latest.customerCity} (Simulated).`,
      products: [],
      context: prevContext,
    };
  }

  if (/(store|branch|tirupati|ekkada|location|address|shop\s*ekkada|స్టోర్|स्टोर|hyderabad.*branch)/i.test(q)) {
    return {
      intent: "STORE_INFO",
      reply: "SKRIVOO's only active physical retail store is the SKRIVOO Tirupati Flagship (Tirupati, Andhra Pradesh). We do not have a Hyderabad branch — however, we offer Pan-India online delivery including Hyderabad, Bengaluru, Chennai, Mumbai & Delhi.",
      products: [],
      context: prevContext,
    };
  }

  if (/(offer|coupon|discount|కూపన్|ऑफ़र)/i.test(q)) {
    return {
      intent: "OFFERS",
      reply: "Active demo coupons at checkout: AFTERDARK10 (10% off above ₹999) and SHIVA200 (₹200 flat off above ₹1,499). See all details at /offers/!",
      products: [],
      context: prevContext,
    };
  }

  const rules: [RegExp, { dept?: DepartmentName; cats?: string[] }][] = [
    [/(gym\s*shoes?|training\s*shoes?|gym\s*footwear|జిమ్.*షూ|जिम.*जूते)/i, { dept: "Gym Wear", cats: ["Gym Footwear"] }],
    [/(gym\s*accessor|gym\s*gear|gym\s*equipment)/i, { dept: "Gym Wear", cats: ["Bottle", "Shaker", "Lifting Straps", "Gym Bag"] }],
    [/(gym\s*bag|duffel|జిమ్\s*బ్యాగ్|जिम\s*बैग)/i, { dept: "Gym Wear", cats: ["Gym Bag"] }],
    [/(bottle|బాటిల్|बोतल)/i, { dept: "Gym Wear", cats: ["Bottle"] }],
    [/(shaker|షేకర్|शेकर)/i, { dept: "Gym Wear", cats: ["Shaker"] }],
    [/(strap|straps)/i, { dept: "Gym Wear", cats: ["Lifting Straps"] }],
    [/(compression)/i, { dept: "Gym Wear", cats: ["Compression Top"] }],
    [/(pump\s*cover)/i, { dept: "Gym Wear", cats: ["Pump Cover"] }],
    [/(gym\s*shorts?|training\s*shorts?)/i, { dept: "Gym Wear", cats: ["Training Shorts"] }],
    [/(gym\s*(bottoms?|joggers?|pants?)|training\s*bottoms?)/i, { dept: "Gym Wear", cats: ["Training Bottoms"] }],
    [/(gym\b.*\b(tee|tees|t-?shirts?|tshirts?|shirts?|tops?)|జిమ్.*షర్ట్|जिम.*शर्ट)/i, { dept: "Gym Wear", cats: ["Compression Top", "Pump Cover"] }],
    [/(gym\s*(wear|clothes|dress|outfit)|workout\s*wear|జిమ్\s*వేర్|जिम\s*के\s*कपड़े|जिम\s*वियर)/i, { dept: "Gym Wear", cats: ["Compression Top", "Pump Cover", "Training Shorts", "Training Bottoms"] }],
    [/(sweatshirts?)/i, { dept: "Men", cats: ["Sweatshirt"] }],
    [/(oversized\s*(t-?shirt|tees?))/i, { dept: "Men", cats: ["Oversized Tee"] }],
    [/(formal\s*shirts?)/i, { dept: "Men", cats: ["Formal Shirt"] }],
    [/(casual\s*shirts?)/i, { dept: "Men", cats: ["Casual Shirt"] }],
    [/(t-?shirts?|tees?\b|టీ\s*షర్ట్)/i, { dept: "Men", cats: ["Oversized Tee"] }],
    [/(shirts?|షర్ట్స్?|షర్ట్|शर्ट)/i, { dept: "Men", cats: ["Casual Shirt", "Formal Shirt", "Drop Shoulder Shirt"] }],
    [/(cargos?|cargo\s*pants?)/i, { dept: "Men", cats: ["Cargo"] }],
    [/(jeans|baggy\s*jeans)/i, { dept: "Men", cats: ["Jeans"] }],
    [/(track\s*pants?|tracks\b)/i, { dept: "Men", cats: ["Track Pants"] }],
    [/(trousers?|pants?\b)/i, { dept: "Men", cats: ["Trouser"] }],
    [/(hoodies?)/i, { dept: "Men", cats: ["Hoodie"] }],
    [/(jackets?)/i, { dept: "Men", cats: ["Jacket"] }],
    [/(blazers?)/i, { dept: "Men", cats: ["Blazer"] }],
    [/(polos?)/i, { dept: "Men", cats: ["Polo"] }],
    [/(kurtas?)/i, { dept: "Men", cats: ["Kurta"] }],
    [/(perfumes?|fragrance|పర్ఫ్యూమ్|परफ्यूम)/i, { dept: "Accessories", cats: ["Perfumes"] }],
    [/(watch|watches|వాచ్|घड़ी)/i, { dept: "Accessories", cats: ["Watches"] }],
    [/(caps?)/i, { dept: "Accessories", cats: ["Caps"] }],
    [/(wallets?)/i, { dept: "Accessories", cats: ["Wallets"] }],
    [/(sunglasses|shades)/i, { dept: "Accessories", cats: ["Sunglasses"] }],
    [/(sneakers?|స్నీకర్|स्नीकर|स्नीकर्स)/i, { dept: "Footwear", cats: ["Sneakers"] }],
    [/(loafers?)/i, { dept: "Footwear", cats: ["Loafers"] }],
    [/(boots?)/i, { dept: "Footwear", cats: ["Boots"] }],
    [/(formal\s*shoes?)/i, { dept: "Footwear", cats: ["Formal Shoes"] }],
    [/(casual\s*shoes?)/i, { dept: "Footwear", cats: ["Casual Shoes"] }],
    [/(shoes?|footwear|షూ|जूते)/i, { dept: "Footwear" }],
  ];

  const match = rules.find(([re]) => re.test(q))?.[1];
  const colour = [
    [/\bblack\b|బ్లాక్|काले|काला/i, "Black"],
    [/\bwhite\b|తెలుపు|सफेद/i, "White"],
    [/\bivory\b/i, "Ivory"],
    [/\bnavy\b|\bblue\b/i, "Navy"],
    [/\bolive\b/i, "Olive"],
    [/\bburgundy\b/i, "Burgundy"],
    [/\bgrey\b|\bgray\b/i, "Grey"],
  ].find(([re]) => (re as RegExp).test(q))?.[1] as string | undefined;

  const size = ["xl", "xxl", "3xl", "xs", "l", "m", "s", "uk 7", "uk 8", "uk 9", "uk 10", "30", "32", "34", "36"].find((s) =>
    new RegExp(`\\b${s}\\b`, "i").test(q)
  )?.toUpperCase();
  const maxPricePaise = extractBudgetPaise(q);

  const dept = match ? match.dept : prevContext.department;
  const cats = match ? match.cats : prevContext.category ? prevContext.category.split("|") : undefined;
  const effColour = match ? colour : colour || prevContext.colour;
  const effSize = match ? size : size || prevContext.size;
  const effBudget = match ? maxPricePaise : maxPricePaise ?? prevContext.maxPricePaise;

  // STRICT primary-department filtering — Gym Wear NEVER pulls cross-listed Perfumes!
  const filtered = state.products.filter((p) => {
    if (p.status !== "PUBLISHED" || !p.photoVerified) return false;
    if (dept && p.department !== dept) return false;
    if (cats && cats.length > 0 && !cats.includes(p.category)) return false;
    if (effBudget !== undefined && p.pricePaise > effBudget) return false;
    return p.variants.some((v) => {
      if (v.qtyAvailable <= 0) return false;
      if (effColour && !v.colour.toLowerCase().includes(effColour.toLowerCase())) return false;
      if (effSize && v.size.toUpperCase() !== effSize.toUpperCase()) return false;
      return true;
    });
  });

  const nextContext = {
    department: dept,
    category: cats ? cats.join("|") : undefined,
    colour: effColour,
    size: effSize,
    maxPricePaise: effBudget,
  };

  if (filtered.length === 0) {
    return {
      intent: "NO_EXACT_MATCH",
      reply: `No exact in-stock match found for your filters${dept ? ` in ${dept}` : ""}. Try clearing a filter, checking New Arrivals (/new-arrivals/), or asking for another category!`,
      products: [],
      context: nextContext,
    };
  }

  return {
    intent: "PRODUCT_DISCOVERY",
    reply:
      dept === "Gym Wear" && cats?.includes("Compression Top")
        ? "Here are verified in-stock Gym Wear apparel matches from Tirupati (ask 'Show gym shoes' or 'Show gym accessories' for footwear & gear):"
        : "Here are verified in-stock matches from our Tirupati catalogue:",
    products: filtered.slice(0, 4).map((p) => toAiCard(p, effColour)),
    context: nextContext,
  };
}

export interface BusinessAiResponse {
  intent: string;
  headline: string;
  summary: string;
  datasetLabel: string;
  metrics: [string, string][];
}

/**
 * BUG-010 UPGRADE: 26+ distinct, deterministic, parameterized owner-level Business AI intents.
 * All figures computed directly from the selected dataset (Demo Business Data vs Current Store Data).
 * Supports English, Telugu, Tenglish, and Hindi keywords without inventing numbers.
 */
export function runBrowserBusinessAi(state: DemoState, query: string, mode: DatasetMode): BusinessAiResponse {
  const m = computeCeoMetrics(state, mode, "all");
  const mMonth = computeCeoMetrics(state, mode, mode === "SAMPLE_12M" ? "last_month" : "all");
  const mCurMonth = computeCeoMetrics(state, mode, mode === "SAMPLE_12M" ? "this_month" : "all");
  const q = query.toLowerCase().trim();
  const fmt = (paise: number) => `₹${Math.round(paise / 100).toLocaleString("en-IN")}`;
  const fmtInr = (inr: number) => `₹${Math.round(inr).toLocaleString("en-IN")}`;
  const base = { datasetLabel: m.datasetLabel };

  // Precompute real variant stock lists
  const allVars = state.products.flatMap((p) => p.variants.map((v) => ({ p, v })));
  const outVars = allVars.filter(({ v }) => v.qtyAvailable === 0);
  const lowVars = allVars.filter(({ v }) => v.qtyAvailable > 0 && v.qtyAvailable <= v.reorderPoint);
  const slowMoving = [...state.products]
    .filter((p) => p.status === "PUBLISHED")
    .map((p) => ({
      title: p.title,
      code: p.styleCode,
      stock: p.variants.reduce((a, b) => a + b.qtyAvailable, 0),
      sold: state.demoBusinessProductAgg.find((x) => x.styleCode === p.styleCode)?.units || 0,
    }))
    .filter((x) => x.stock > 20)
    .sort((a, b) => a.sold - b.sold)
    .slice(0, 4);

  // 1. Hyderabad branch clarification
  if (/(hyderabad.*branch|other branch|multi[- ]?branch|how many branch|stores? do we have)/i.test(q)) {
    return {
      ...base,
      intent: "STORE_SCOPE",
      headline: "Single Physical Store Scope — Tirupati Flagship",
      summary: "SKRIVOO currently operates exclusively one physical store in Tirupati, Andhra Pradesh. Hyderabad is a Pan-India online delivery destination only — not an active branch.",
      metrics: [["Active Physical Stores", "1 (Tirupati)"], ["Hyderabad Branch", "Not Active"], ["Online Delivery", "Pan-India"], ["Shared Inventory Units", String(m.inventoryUnits)]],
    };
  }

  // 2. Daily briefing / recommendations
  if (/(briefing|daily summary|executive summary|recommend|what should i do|action plan|next step)/i.test(q)) {
    return {
      ...base,
      intent: "DAILY_BRIEFING",
      headline: `${m.datasetLabel} — Management Briefing`,
      summary: `Revenue is ${fmt(m.netRevenuePaise)} (${m.grossMarginPct}% gross, ${m.netMarginPct}% net). Immediate priorities: restock ${m.outOfStockSkus} out-of-stock SKUs, monitor ${m.lowStockSkus} low-stock SKUs, and review ${slowMoving.length} slow-moving high-stock styles.`,
      metrics: [["Net Revenue", fmt(m.netRevenuePaise)], ["Est. Net Profit", fmt(m.estimatedNetProfitPaise)], ["Out-of-Stock SKUs", String(m.outOfStockSkus)], ["Low-Stock SKUs", String(m.lowStockSkus)]],
    };
  }

  // 3. Today / Yesterday sales
  if (/(today|aaj|ఈరోజు|yesterday|kal|నిన్న)/i.test(q)) {
    const isYest = /(yesterday|kal|నిన్న)/i.test(q);
    if (mode === "LIVE_LOCAL") {
      return {
        ...base,
        intent: isYest ? "YESTERDAY_SALES" : "TODAY_SALES",
        headline: isYest ? "Yesterday's Sales (Current Store Data)" : "Today's Sales (Current Store Data)",
        summary: isYest
          ? "No historical yesterday records exist inside Current Store Data (browser session only). Switch to Demo Business Data for historical periods."
          : `Current browser session recorded ${m.activePaidOrders} paid order(s) totaling ${fmt(m.netRevenuePaise)} (Online ${fmt(m.onlineRevenuePaise)}, POS ${fmt(m.offlineRevenuePaise)}).`,
        metrics: [["Net Revenue", fmt(m.netRevenuePaise)], ["Paid Orders", String(m.activePaidOrders)], ["Online", fmt(m.onlineRevenuePaise)], ["POS Counter", fmt(m.offlineRevenuePaise)]],
      };
    }
    const dayEst = Math.round(mCurMonth.netRevenuePaise / 28);
    return {
      ...base,
      intent: isYest ? "YESTERDAY_SALES" : "TODAY_SALES",
      headline: isYest ? "Yesterday's Run-Rate Estimate (Demo Data)" : "Today's Run-Rate (Demo Data)",
      summary: `Based on the active synthetic period (${mCurMonth.windowLabel}: ${fmt(mCurMonth.netRevenuePaise)}), daily average net sales are approximately ${fmt(dayEst)}. Switch to Current Store Data for real session checkouts & POS bills.`,
      metrics: [["MTD Net Sales", fmt(mCurMonth.netRevenuePaise)], ["Avg Daily Run-Rate", fmt(dayEst)], ["Last Full Month", fmt(mMonth.netRevenuePaise)], ["AOV", fmt(m.aovPaise)]],
    };
  }

  // 4. Weekly / Monthly / Comparison
  if (/(last\s*7|weekly|this\s*week|last\s*week)/i.test(q)) {
    const wkEst = mode === "SAMPLE_12M" ? Math.round(mMonth.netRevenuePaise / 4.3) : m.netRevenuePaise;
    return {
      ...base,
      intent: "WEEKLY_SALES",
      headline: `${m.datasetLabel} — Weekly Sales`,
      summary: mode === "SAMPLE_12M"
        ? `Estimated weekly average from the last full synthetic month (${mMonth.windowLabel}) is ${fmt(wkEst)}.`
        : `Session orders total ${fmt(m.netRevenuePaise)} across ${m.activePaidOrders} paid order(s).`,
      metrics: [["Weekly Net Sales", fmt(wkEst)], ["Last Full Month", fmt(mMonth.netRevenuePaise)], ["MTD Net Sales", fmt(mCurMonth.netRevenuePaise)], ["Paid Orders (All)", String(m.activePaidOrders)]],
    };
  }
  if (/(compare.*month|month[- ]over[- ]month|this\s*month|last\s*month|monthly)/i.test(q)) {
    const growthPct = mMonth.netRevenuePaise > 0 ? (((mCurMonth.netRevenuePaise - mMonth.netRevenuePaise) / mMonth.netRevenuePaise) * 100).toFixed(1) : "0.0";
    return {
      ...base,
      intent: "MONTHLY_COMPARISON",
      headline: "Monthly Sales Comparison",
      summary: `${mCurMonth.windowLabel} stands at ${fmt(mCurMonth.netRevenuePaise)} vs ${mMonth.windowLabel} at ${fmt(mMonth.netRevenuePaise)} (${growthPct}%). Full 12M total: ${fmt(m.netRevenuePaise)}.`,
      metrics: [["Latest Month (MTD)", fmt(mCurMonth.netRevenuePaise)], ["Previous Full Month", fmt(mMonth.netRevenuePaise)], ["Variance", `${growthPct}%`], ["12M Total", fmt(m.netRevenuePaise)]],
    };
  }

  // 5. Out-of-stock / Restock / Low stock
  if (/(out[- ]?of[- ]?stock|zero\s*stock|sold\s*out)/i.test(q)) {
    return {
      ...base,
      intent: "OUT_OF_STOCK",
      headline: `Out-of-Stock Variants (${outVars.length} SKUs)`,
      summary: outVars.length === 0 ? "Zero variants are currently out of stock." : `Top sold-out SKUs: ${outVars.slice(0, 4).map((x) => `${x.v.sku} (${x.p.title} · ${x.v.size})`).join(", ")}.`,
      metrics: [["Out-of-Stock SKUs", String(outVars.length)], ["Low-Stock SKUs", String(lowVars.length)], ["Total Available Units", String(m.inventoryUnits)], ["Styles", String(state.products.length)]],
    };
  }
  if (/(restock|reorder|low[- ]?stock|shortage)/i.test(q)) {
    return {
      ...base,
      intent: "RESTOCK_RECOMMENDATIONS",
      headline: "Restock Priority Queue (Tirupati)",
      summary: `${outVars.length} sold-out and ${lowVars.length} low-stock SKUs need replenishment. Priority SKUs: ${[...outVars, ...lowVars].slice(0, 4).map((x) => `${x.v.sku} (${x.v.qtyAvailable} left)`).join(", ") || "All healthy"}.`,
      metrics: [["Out of Stock", String(outVars.length)], ["Low Stock (≤2)", String(lowVars.length)], ["Total Units", String(m.inventoryUnits)], ["Cost Value", fmt(m.inventoryCostValuePaise)]],
    };
  }

  // 6. Slow-moving & Inventory ageing
  if (/(slow[- ]?mov|dead\s*stock|unsold|ageing|aging)/i.test(q)) {
    return {
      ...base,
      intent: "SLOW_MOVING_INVENTORY",
      headline: "Slow-Moving / High-Stock Styles",
      summary: slowMoving.length > 0 ? `Watch high-stock low-velocity items: ${slowMoving.map((x) => `${x.title} (${x.stock} units, ${x.sold} sold)`).join("; ")}.` : "No severe slow-moving styles detected in current threshold.",
      metrics: [["Inventory Cost Value", fmt(m.inventoryCostValuePaise)], ["Potential Retail Value", fmt(m.inventoryRetailValuePaise)], ["Total Units", String(m.inventoryUnits)], ["Flagged Styles", String(slowMoving.length)]],
    };
  }

  // 7. Inventory valuation / general stock
  if (/(valuation|worth|inventory|stock|units)/i.test(q)) {
    return {
      ...base,
      intent: "INVENTORY_HEALTH",
      headline: "Tirupati Inventory Health & Valuation",
      summary: `${m.inventoryUnits} available units across ${state.products.length} styles (${fmt(m.inventoryCostValuePaise)} at cost, ${fmt(m.inventoryRetailValuePaise)} retail value). ${m.outOfStockSkus} SKUs sold out, ${m.lowStockSkus} low.`,
      metrics: [["Available Units", String(m.inventoryUnits)], ["Cost Valuation", fmt(m.inventoryCostValuePaise)], ["Retail Valuation", fmt(m.inventoryRetailValuePaise)], ["Out / Low SKUs", `${m.outOfStockSkus} / ${m.lowStockSkus}`]],
    };
  }

  // 8. Worst-performing vs Most profitable vs Best-selling
  if (/(worst|lowest|least|bottom\s*sell)/i.test(q)) {
    const worst = [...state.demoBusinessProductAgg].sort((a, b) => a.revenuePaise - b.revenuePaise).slice(0, 4);
    return {
      ...base,
      intent: "WORST_PRODUCTS",
      headline: "Lowest-Performing Products (Demo 12M)",
      summary: worst.length > 0 ? `Lowest revenue styles: ${worst.map((x) => `${x.title} (${fmt(x.revenuePaise)})`).join(", ")}.` : "Insufficient sales history.",
      metrics: worst.map((p) => [p.title, `${p.units} units · ${fmt(p.revenuePaise)}`]),
    };
  }
  if (/(most\s*profit|highest\s*margin|best\s*margin|profitable\s*product)/i.test(q)) {
    const topProf = [...m.topProducts].sort((a, b) => b.profitPaise - a.profitPaise).slice(0, 4);
    return {
      ...base,
      intent: "MOST_PROFITABLE",
      headline: topProf[0] ? `Most Profitable: ${topProf[0].title}` : "No Profit Data Yet",
      summary: topProf[0] ? `${topProf[0].title} contributed ${fmt(topProf[0].profitPaise)} gross profit (${topProf[0].marginPct}% margin).` : "Complete a sale to see profit leaders.",
      metrics: topProf.map((p) => [p.title, `${fmt(p.profitPaise)} (${p.marginPct}%)`]),
    };
  }
  if (/(top|best|highest\s*sell|selling\s*most|popular)/i.test(q)) {
    const top = m.topProducts[0];
    return {
      ...base,
      intent: "TOP_PRODUCTS",
      headline: top ? `Best Seller: ${top.title}` : "No sales recorded yet",
      summary: top ? `${top.title} leads with ${top.units} units sold and ${fmt(top.revenuePaise)} revenue (${top.marginPct}% gross margin).` : "Complete a simulated online or POS sale to populate Current Store Data.",
      metrics: m.topProducts.slice(0, 4).map((p) => [p.title, `${p.units} units · ${fmt(p.revenuePaise)}`]),
    };
  }

  // 9. Online vs POS
  if (/(online|website|pos|offline|counter|channel)/i.test(q)) {
    return {
      ...base,
      intent: "CHANNEL_SPLIT",
      headline: "Online vs Tirupati POS Sales",
      summary: `Online generated ${fmt(m.onlineRevenuePaise)} (${m.onlineOrders} orders) vs Tirupati POS counter ${fmt(m.offlineRevenuePaise)} (${m.offlineOrders} bills).`,
      metrics: [["Online Revenue", fmt(m.onlineRevenuePaise)], ["Online Orders", String(m.onlineOrders)], ["POS Revenue", fmt(m.offlineRevenuePaise)], ["POS Bills", String(m.offlineOrders)]],
    };
  }

  // 10. Payment methods
  if (/(payment|upi|cash|card|cod|paid\s*most)/i.test(q)) {
    const topPm = m.paymentMethods[0];
    return {
      ...base,
      intent: "PAYMENT_MIX",
      headline: topPm ? `Top Payment Method: ${topPm.method}` : "Payment Method Breakdown",
      summary: topPm ? `${topPm.method} leads with ${fmtInr(topPm.revenueInr)} across ${topPm.orders} paid orders.` : "No paid orders in this dataset yet.",
      metrics: m.paymentMethods.slice(0, 4).map((pm) => [pm.method, `${fmtInr(pm.revenueInr)} (${pm.orders})`]),
    };
  }

  // 11. Department / Category performance
  if (/(department|category|categories|leading\s*dept)/i.test(q)) {
    const topD = m.departmentSales[0];
    return {
      ...base,
      intent: "CATEGORY_PERFORMANCE",
      headline: topD ? `Leading Department: ${topD.department}` : "Department Performance",
      summary: topD ? `${topD.department} leads revenue with ${fmtInr(topD.revenueInr)}.` : "No department sales recorded yet.",
      metrics: m.departmentSales.slice(0, 4).map((d) => [d.department, fmtInr(d.revenueInr)]),
    };
  }

  // 12. Returns / Refunds / Cancellations
  if (/(return|refund|cancel)/i.test(q)) {
    const rate = m.totalOrders > 0 ? ((m.returnedOrders / m.totalOrders) * 100).toFixed(1) : "0.0";
    return {
      ...base,
      intent: "RETURNS_REFUNDS",
      headline: "Returns, Refunds & Cancellations",
      summary: `${m.returnedOrders} returned order(s) (${rate}% return rate), ${m.cancelledOrders} cancelled, totaling ${fmt(m.returnsRefundsPaise)} in return/refund deductions.`,
      metrics: [["Return Deductions", fmt(m.returnsRefundsPaise)], ["Returned Orders", String(m.returnedOrders)], ["Cancelled Orders", String(m.cancelledOrders)], ["Return Rate", `${rate}%`]],
    };
  }

  // 13. Discounts / Coupons / Shipping
  if (/(coupon|discount|shipping|freight)/i.test(q)) {
    return {
      ...base,
      intent: "COUPONS_SHIPPING",
      headline: "Discounts, Coupons & Shipping Income",
      summary: `Total discounts issued: ${fmt(m.discountsPaise)}. Shipping income collected: ${fmt(m.shippingIncomePaise)}. Active demo coupons: ${state.coupons.filter((c) => c.active).map((c) => c.code).join(", ")}.`,
      metrics: [["Total Discounts", fmt(m.discountsPaise)], ["Shipping Income", fmt(m.shippingIncomePaise)], ["Active Coupons", String(state.coupons.filter((c) => c.active).length)], ["Gross Sales", fmt(m.grossSalesPaise)]],
    };
  }

  // 14. Expenses / Operating costs
  if (/(expense|rent|salary|electricity|overhead|losing\s*money|cost\s*breakdown)/i.test(q)) {
    return {
      ...base,
      intent: "EXPENSES",
      headline: "Operating Expenses & Fulfilment Costs",
      summary: `Operating expenses total ${fmt(m.operatingExpensesPaise)}; combined with gateway/courier/packaging fees, total expenses are ${fmt(m.totalExpensesPaise)}.`,
      metrics: [["Operating Expenses", fmt(m.operatingExpensesPaise)], ["Total Expenses", fmt(m.totalExpensesPaise)], ["COGS", fmt(m.cogsPaise)], ["Expense Entries", String(m.expensesList.length)]],
    };
  }

  // 15. Manufacturing vs Wholesale
  if (/(manufactur|own\s*brand|wholesale|sourc)/i.test(q)) {
    return {
      ...base,
      intent: "SOURCING_SPLIT",
      headline: "Own Manufacturing vs External Wholesale",
      summary: `Own manufacturing generated ${fmt(m.sourcing.ownRevenuePaise)} (${m.sourcing.ownMarginPct}% gross margin) vs external wholesale ${fmt(m.sourcing.extRevenuePaise)} (${m.sourcing.extMarginPct}% gross margin).`,
      metrics: [["Own Mfg Revenue", fmt(m.sourcing.ownRevenuePaise)], ["Own Mfg Margin", `${m.sourcing.ownMarginPct}%`], ["Wholesale Revenue", fmt(m.sourcing.extRevenuePaise)], ["Wholesale Margin", `${m.sourcing.extMarginPct}%`]],
    };
  }

  // 16. Customers / Retention / Repeat
  if (/(customer|repeat|retention|new\s*buyer|returning|loyalty)/i.test(q)) {
    const totalC = m.newCustomers + m.returningCustomers;
    const repPct = totalC > 0 ? ((m.returningCustomers / totalC) * 100).toFixed(1) : "0.0";
    return {
      ...base,
      intent: "CUSTOMER_RETENTION",
      headline: "Customer Count & Retention",
      summary: `${m.newCustomers} new and ${m.returningCustomers} returning customer orders (${repPct}% repeat share). Active demo directory profiles: ${state.customers.length}.`,
      metrics: [["New Orders", String(m.newCustomers)], ["Returning Orders", String(m.returningCustomers)], ["Repeat Share", `${repPct}%`], ["Demo Profiles", String(state.customers.length)]],
    };
  }

  // 17. Campaigns / Abandoned carts / Wishlist
  if (/(campaign|marketing|abandoned|recover|cart)/i.test(q)) {
    return {
      ...base,
      intent: "MARKETING_CARTS",
      headline: "Campaigns & Cart Recovery (Demo)",
      summary: `${state.campaigns.length} simulated WhatsApp campaign(s) sent; ${state.cart.length} item(s) currently in the active demo bag (potential abandoned-cart recovery target).`,
      metrics: [["Campaigns Sent", String(state.campaigns.length)], ["Active Bag Items", String(state.cart.length)], ["Opted-In Customers", String(state.customers.filter((c) => c.optIn).length)], ["Opted-Out (STOP)", String(state.customers.filter((c) => !c.optIn).length)]],
    };
  }
  if (/(wishlist|saved|favourite|favorite)/i.test(q)) {
    return {
      ...base,
      intent: "WISHLIST_POPULARITY",
      headline: "Wishlist Interest",
      summary: `${state.wishlistIds.length} product(s) are currently saved in this browser's wishlist.`,
      metrics: [["Saved Items", String(state.wishlistIds.length)], ["Published Styles", String(state.products.filter((p) => p.status === "PUBLISHED").length)], ["Photo-Verified", String(state.products.filter((p) => p.photoVerified).length)], ["Active Bag Items", String(state.cart.length)]],
    };
  }

  // 18. AOV / Orders count
  if (/(aov|average\s*order|how\s*many\s*orders|order\s*count)/i.test(q)) {
    return {
      ...base,
      intent: "ORDERS_AOV",
      headline: "Orders & Average Order Value",
      summary: `Across ${m.activePaidOrders} paid orders (${m.totalOrders} total incl. cancelled), AOV is ${fmt(m.aovPaise)}.`,
      metrics: [["Paid Orders", String(m.activePaidOrders)], ["Total Orders", String(m.totalOrders)], ["AOV (paid)", fmt(m.aovPaise)], ["Pending Orders", String(m.pendingOrders)]],
    };
  }

  // 19. Gross / Net Profit / Margin
  if (/(profit|margin|earn|net|లాభం|मुनाफा|कमाई)/i.test(q)) {
    return {
      ...base,
      intent: "PROFITABILITY",
      headline: `${m.datasetLabel} — Profitability Summary`,
      summary: `Gross profit is ${fmt(m.grossProfitPaise)} (${m.grossMarginPct}%) and estimated net profit is ${fmt(m.estimatedNetProfitPaise)} (${m.netMarginPct}%) after ${fmt(m.totalExpensesPaise)} total expenses.`,
      metrics: [["Net Revenue", fmt(m.netRevenuePaise)], ["Gross Profit", `${fmt(m.grossProfitPaise)} (${m.grossMarginPct}%)`], ["Est. Net Profit", fmt(m.estimatedNetProfitPaise)], ["Total Expenses", fmt(m.totalExpensesPaise)]],
    };
  }

  // 20. General revenue / sales
  if (/(revenue|sales|sell|turnover|income|సేల్స్|बिक्री)/i.test(q)) {
    return {
      ...base,
      intent: "REVENUE_SUMMARY",
      headline: `${m.datasetLabel} — Revenue Summary`,
      summary: `Net revenue is ${fmt(m.netRevenuePaise)} across ${m.activePaidOrders} paid orders (Gross ${fmt(m.grossSalesPaise)}, Discounts ${fmt(m.discountsPaise)}, Refunds ${fmt(m.returnsRefundsPaise)}).`,
      metrics: [["Net Revenue", fmt(m.netRevenuePaise)], ["Gross Sales", fmt(m.grossSalesPaise)], ["Online", fmt(m.onlineRevenuePaise)], ["POS Counter", fmt(m.offlineRevenuePaise)]],
    };
  }

  // Honest clarification instead of blind Executive Snapshot!
  return {
    ...base,
    intent: "CLARIFICATION_NEEDED",
    headline: "Please Clarify Your Business Question",
    summary: `I couldn't map "${query.slice(0, 60)}" to a verified ${m.datasetLabel} query. Try asking about revenue, today/yesterday/monthly sales, profit, expenses, out-of-stock SKUs, restock priorities, top/worst products, manufacturing vs wholesale, payment methods, returns, or customer retention.`,
    metrics: [["Dataset", m.datasetLabel], ["Paid Orders", String(m.activePaidOrders)], ["Net Revenue", fmt(m.netRevenuePaise)], ["Available Units", String(m.inventoryUnits)]],
  };
}
