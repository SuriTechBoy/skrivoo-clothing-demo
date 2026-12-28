import type { DatasetMode, DemoProduct, DemoState, DepartmentName } from "./schema";
import { sortSizes } from "@/lib/catalog/size-sort";
import { computeCeoMetrics } from "./analytics";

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
      reply: "Conversation reset! Ask me in English, Telugu, Tenglish, or Hindi for gym wear, black shirts, oversized tees, footwear, or outfits.",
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

  if (/(store|branch|tirupati|ekkada|location|address|స్టోర్|स्टोर)/i.test(q)) {
    return {
      intent: "STORE_INFO",
      reply: "SKRIVOO Tirupati Flagship (Tirupati, Andhra Pradesh) is our active physical store. We also deliver online Pan-India (including Hyderabad, Bengaluru, Chennai, Mumbai & Delhi).",
      products: [],
      context: prevContext,
    };
  }

  if (/(offer|coupon|discount|కూపన్|ऑफ़र)/i.test(q)) {
    return {
      intent: "OFFERS",
      reply: "Active demo coupons at checkout: AFTERDARK10 (10% off above ₹999) and SHIVA200 (₹200 flat off above ₹1,499).",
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
      reply: `No exact in-stock match found for your filters${dept ? ` in ${dept}` : ""}. Try clearing a filter or exploring another category!`,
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

export function runBrowserBusinessAi(state: DemoState, query: string, mode: DatasetMode): { headline: string; summary: string; metrics: [string, string][] } {
  const m = computeCeoMetrics(state, mode, mode === "SAMPLE_12M" ? "last_month" : "all");
  const q = query.toLowerCase();
  const fmt = (paise: number) => `₹${Math.round(paise / 100).toLocaleString("en-IN")}`;

  if (/(profit|margin|earn|net)/i.test(q)) {
    return {
      headline: `${m.datasetLabel} — Profitability Summary`,
      summary: `Estimated net profit stands at ${fmt(m.estimatedNetProfitPaise)} (${m.netMarginPct}% net margin) after ${fmt(m.cogsPaise)} COGS and ${fmt(m.totalExpensesPaise)} operating/fulfilment expenses.`,
      metrics: [
        ["Net Revenue", fmt(m.netRevenuePaise)],
        ["Gross Profit", `${fmt(m.grossProfitPaise)} (${m.grossMarginPct}%)`],
        ["Est. Net Profit", fmt(m.estimatedNetProfitPaise)],
        ["Total Expenses", fmt(m.totalExpensesPaise)],
      ],
    };
  }
  if (/(stock|inventory|restock|out of stock|low)/i.test(q)) {
    return {
      headline: "Tirupati Inventory Health",
      summary: `${m.inventoryUnits} available units across ${state.products.length} styles. ${m.outOfStockSkus} SKUs are out of stock and ${m.lowStockSkus} SKUs are running low.`,
      metrics: [
        ["Available Units", String(m.inventoryUnits)],
        ["Low Stock SKUs", String(m.lowStockSkus)],
        ["Out of Stock SKUs", String(m.outOfStockSkus)],
        ["Inventory Retail Value", fmt(m.inventoryRetailValuePaise)],
      ],
    };
  }
  if (/(top|best|highest|selling)/i.test(q)) {
    const top = m.topProducts[0];
    return {
      headline: top ? `Top Seller: ${top.title}` : "No sales recorded yet",
      summary: top
        ? `${top.title} leads with ${top.units} units sold and ${fmt(top.revenuePaise)} revenue (${top.marginPct}% gross margin).`
        : "Complete a simulated online or POS sale to populate Current Store Data.",
      metrics: m.topProducts.slice(0, 4).map((p) => [p.title, `${p.units} units · ${fmt(p.revenuePaise)}`]),
    };
  }
  if (/(manufactur|wholesale|sourc)/i.test(q)) {
    return {
      headline: "Own Manufacturing vs External Wholesale",
      summary: `Own manufacturing generated ${fmt(m.sourcing.ownRevenuePaise)} (${m.sourcing.ownMarginPct}% margin) vs external wholesale ${fmt(m.sourcing.extRevenuePaise)} (${m.sourcing.extMarginPct}% margin).`,
      metrics: [
        ["Own Manufacturing Rev", fmt(m.sourcing.ownRevenuePaise)],
        ["Own Margin", `${m.sourcing.ownMarginPct}%`],
        ["Wholesale Revenue", fmt(m.sourcing.extRevenuePaise)],
        ["Wholesale Margin", `${m.sourcing.extMarginPct}%`],
      ],
    };
  }
  return {
    headline: `${m.datasetLabel} — Executive Snapshot`,
    summary: `Across ${m.activePaidOrders} paid orders (${m.totalOrders} total incl. cancelled), Net Revenue is ${fmt(m.netRevenuePaise)} with Average Order Value ${fmt(m.aovPaise)}.`,
    metrics: [
      ["Net Revenue", fmt(m.netRevenuePaise)],
      ["Gross Profit", fmt(m.grossProfitPaise)],
      ["Est. Net Profit", fmt(m.estimatedNetProfitPaise)],
      ["AOV (paid orders)", fmt(m.aovPaise)],
    ],
  };
}
