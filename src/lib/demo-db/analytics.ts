import type { DatasetMode, DemoState } from "./schema";

export interface CeoMetrics {
  datasetMode: DatasetMode;
  datasetLabel: string;
  windowLabel: string;
  totalOrders: number;
  activePaidOrders: number;
  cancelledOrders: number;
  returnedOrders: number;
  pendingOrders: number;
  grossSalesPaise: number;
  discountsPaise: number;
  returnsRefundsPaise: number;
  netRevenuePaise: number;
  shippingIncomePaise: number;
  cogsPaise: number;
  grossProfitPaise: number;
  operatingExpensesPaise: number;
  totalExpensesPaise: number;
  estimatedNetProfitPaise: number;
  grossMarginPct: number;
  netMarginPct: number;
  aovPaise: number;
  unitsSold: number;
  onlineRevenuePaise: number;
  onlineOrders: number;
  offlineRevenuePaise: number;
  offlineOrders: number;
  newCustomers: number;
  returningCustomers: number;
  inventoryUnits: number;
  lowStockSkus: number;
  outOfStockSkus: number;
  inventoryCostValuePaise: number;
  inventoryRetailValuePaise: number;
  waterfall: { step: string; amountInr: number; type: "positive" | "negative" | "total" | "final" }[];
  monthlySeries: { month: string; netSalesInr: number; netProfitInr: number; orders: number }[];
  departmentSales: { department: string; revenueInr: number }[];
  paymentMethods: { method: string; revenueInr: number; orders: number }[];
  topProducts: { styleCode: string; title: string; department: string; category: string; units: number; revenuePaise: number; profitPaise: number; marginPct: number; imageUrl: string }[];
  sourcing: {
    ownUnits: number; ownRevenuePaise: number; ownCostPaise: number; ownProfitPaise: number; ownMarginPct: number;
    extUnits: number; extRevenuePaise: number; extCostPaise: number; extProfitPaise: number; extMarginPct: number;
  };
  recentOrders: { orderNumber: string; channel: string; city: string; status: string; netSalesPaise: number; createdAt: string }[];
  expensesList: { id: string; name: string; category: string; amountPaise: number; expenseDate: string; frequency: string; isStockExpenditure: boolean }[];
}

export function computeCeoMetrics(state: DemoState, mode: DatasetMode, windowPreset: string = "all"): CeoMetrics {
  const prodByCode = new Map(state.products.map((p) => [p.styleCode, p]));
  let inventoryUnits = 0;
  let lowStockSkus = 0;
  let outOfStockSkus = 0;
  let inventoryCostValuePaise = 0;
  let inventoryRetailValuePaise = 0;

  for (const p of state.products) {
    for (const v of p.variants) {
      inventoryUnits += v.qtyAvailable;
      if (v.qtyAvailable === 0) outOfStockSkus += 1;
      else if (v.qtyAvailable <= v.reorderPoint) lowStockSkus += 1;
      inventoryCostValuePaise += v.qtyAvailable * p.costPaise;
      inventoryRetailValuePaise += v.qtyAvailable * p.pricePaise;
    }
  }

  if (mode === "LIVE_LOCAL") {
    const orders = state.orders;
    const active = orders.filter((o) => o.status !== "CANCELLED" && o.status !== "REFUNDED" && o.paymentStatus === "SUCCESS");
    const cancelledOrders = orders.filter((o) => o.status === "CANCELLED").length;
    const returnedOrders = orders.filter((o) => o.status === "RETURNED" || o.status === "RETURN_REQUESTED" || o.status === "REFUNDED").length;
    const pendingOrders = orders.filter((o) => o.status === "CONFIRMED" || o.status === "PACKED").length;

    let gross = 0, disc = 0, refunds = 0, ship = 0, cogs = 0, units = 0;
    let onlineRev = 0, onlineCnt = 0, offlineRev = 0, offlineCnt = 0;
    const payMap = new Map<string, { revenueInr: number; orders: number }>();
    const deptMap = new Map<string, number>([["Men", 0], ["Footwear", 0], ["Accessories", 0], ["Gym Wear", 0]]);
    const prodMap = new Map<string, { units: number; rev: number; cost: number; title: string; dept: string; cat: string; img: string }>();
    let ownUnits = 0, ownRev = 0, ownCost = 0, extUnits = 0, extRev = 0, extCost = 0;

    for (const o of active) {
      gross += o.subtotalPaise;
      disc += o.discountPaise + o.loyaltyDiscountPaise;
      refunds += o.refundedPaise;
      ship += o.shippingPaise;
      const ordNet = Math.max(0, o.subtotalPaise - o.discountPaise - o.loyaltyDiscountPaise - o.refundedPaise);
      if (o.channel === "ONLINE") { onlineRev += ordNet; onlineCnt += 1; }
      else { offlineRev += ordNet; offlineCnt += 1; }

      const pm = payMap.get(o.paymentMethod) || { revenueInr: 0, orders: 0 };
      pm.revenueInr += Math.round(ordNet / 100);
      pm.orders += 1;
      payMap.set(o.paymentMethod, pm);

      for (const it of o.items) {
        units += it.qty;
        const c = it.unitCostPaise * it.qty;
        cogs += c;
        deptMap.set(it.department, (deptMap.get(it.department) || 0) + Math.round(it.lineTotalPaise / 100));
        const pa = prodMap.get(it.styleCode) || { units: 0, rev: 0, cost: 0, title: it.title, dept: it.department, cat: it.category, img: it.imageUrl };
        pa.units += it.qty; pa.rev += it.lineTotalPaise; pa.cost += c;
        prodMap.set(it.styleCode, pa);
        if (it.sourcing === "own") { ownUnits += it.qty; ownRev += it.lineTotalPaise; ownCost += c; }
        else { extUnits += it.qty; extRev += it.lineTotalPaise; extCost += c; }
      }
    }

    const activeExp = state.expenses.filter((e) => !e.archived && !e.isStockExpenditure);
    const opEx = activeExp.reduce((a, b) => a + b.amountPaise, 0);
    const netRev = Math.max(0, gross - disc - refunds);
    const gp = netRev - cogs;
    const estNet = gp + ship - opEx;
    const aov = active.length > 0 ? Math.round(netRev / active.length) : 0;

    const topProducts = Array.from(prodMap.entries())
      .map(([styleCode, x]) => ({
        styleCode, title: x.title, department: x.dept, category: x.cat,
        units: x.units, revenuePaise: x.rev, profitPaise: x.rev - x.cost,
        marginPct: x.rev > 0 ? Number((((x.rev - x.cost) / x.rev) * 100).toFixed(1)) : 0,
        imageUrl: x.img,
      }))
      .sort((a, b) => b.revenuePaise - a.revenuePaise)
      .slice(0, 8);

    return {
      datasetMode: mode,
      datasetLabel: "Current Store Data",
      windowLabel: "Browser Session Transactions",
      totalOrders: orders.length,
      activePaidOrders: active.length,
      cancelledOrders,
      returnedOrders,
      pendingOrders,
      grossSalesPaise: gross,
      discountsPaise: disc,
      returnsRefundsPaise: refunds,
      netRevenuePaise: netRev,
      shippingIncomePaise: ship,
      cogsPaise: cogs,
      grossProfitPaise: gp,
      operatingExpensesPaise: opEx,
      totalExpensesPaise: opEx,
      estimatedNetProfitPaise: estNet,
      grossMarginPct: netRev > 0 ? Number(((gp / netRev) * 100).toFixed(1)) : 0,
      netMarginPct: netRev > 0 ? Number(((estNet / netRev) * 100).toFixed(1)) : 0,
      aovPaise: aov,
      unitsSold: units,
      onlineRevenuePaise: onlineRev,
      onlineOrders: onlineCnt,
      offlineRevenuePaise: offlineRev,
      offlineOrders: offlineCnt,
      newCustomers: state.customers.length,
      returningCustomers: orders.length > 1 ? 1 : 0,
      inventoryUnits, lowStockSkus, outOfStockSkus, inventoryCostValuePaise, inventoryRetailValuePaise,
      waterfall: [
        { step: "Gross Sales", amountInr: Math.round(gross / 100), type: "positive" },
        { step: "Discounts & Refunds", amountInr: -Math.round((disc + refunds) / 100), type: "negative" },
        { step: "Net Revenue", amountInr: Math.round(netRev / 100), type: "total" },
        { step: "COGS", amountInr: -Math.round(cogs / 100), type: "negative" },
        { step: "Gross Profit", amountInr: Math.round(gp / 100), type: "total" },
        { step: "Shipping Income", amountInr: Math.round(ship / 100), type: "positive" },
        { step: "Operating Expenses", amountInr: -Math.round(opEx / 100), type: "negative" },
        { step: "Est. Net Profit", amountInr: Math.round(estNet / 100), type: "final" },
      ],
      monthlySeries: [{ month: new Date().toISOString().slice(0, 7), netSalesInr: Math.round(netRev / 100), netProfitInr: Math.round(estNet / 100), orders: active.length }],
      departmentSales: Array.from(deptMap.entries()).map(([department, revenueInr]) => ({ department, revenueInr })),
      paymentMethods: Array.from(payMap.entries()).map(([method, v]) => ({ method, ...v })).sort((a, b) => b.revenueInr - a.revenueInr),
      topProducts,
      sourcing: {
        ownUnits, ownRevenuePaise: ownRev, ownCostPaise: ownCost, ownProfitPaise: ownRev - ownCost,
        ownMarginPct: ownRev > 0 ? Number((((ownRev - ownCost) / ownRev) * 100).toFixed(1)) : 0,
        extUnits, extRevenuePaise: extRev, extCostPaise: extCost, extProfitPaise: extRev - extCost,
        extMarginPct: extRev > 0 ? Number((((extRev - extCost) / extRev) * 100).toFixed(1)) : 0,
      },
      recentOrders: orders.slice(0, 10).map((o) => ({
        orderNumber: o.orderNumber, channel: o.channel === "ONLINE" ? "Online" : "Tirupati POS",
        city: o.customerCity, status: o.status, netSalesPaise: o.totalPaise, createdAt: o.createdAt,
      })),
      expensesList: state.expenses.filter((e) => !e.archived),
    };
  }

  // Strictly isolated synthetic "Demo Business Data" (5,112 orders over 12 months)
  const rawOrders = state.demoBusinessOrders;
  const months = Array.from(new Set(rawOrders.map((o) => o.createdAt.slice(0, 7)))).sort();
  const latestMonth = months[months.length - 1] || "2026-12";
  const prevFullMonth = months[months.length - 2] || latestMonth;

  let filteredOrders = rawOrders;
  let windowLabel = "Full 12 Months (Synthetic)";
  if (windowPreset === "last_month") {
    filteredOrders = rawOrders.filter((o) => o.createdAt.slice(0, 7) === prevFullMonth);
    windowLabel = `Full Month (${prevFullMonth})`;
  } else if (windowPreset === "this_month") {
    filteredOrders = rawOrders.filter((o) => o.createdAt.slice(0, 7) === latestMonth);
    windowLabel = `Month to Date (${latestMonth})`;
  }

  const active = filteredOrders.filter((o) => o.status !== "CANCELLED" && o.paymentStatus === "SUCCESS");
  const cancelledOrders = filteredOrders.filter((o) => o.status === "CANCELLED").length;
  const returnedOrders = filteredOrders.filter((o) => o.status === "RETURNED").length;
  const pendingOrders = filteredOrders.filter((o) => o.status === "CONFIRMED" || o.status === "PACKED").length;

  let gross = 0, disc = 0, refunds = 0, netRev = 0, ship = 0, gw = 0, cour = 0, pack = 0;
  let onlineRev = 0, onlineCnt = 0, offlineRev = 0, offlineCnt = 0, newCust = 0, retCust = 0;
  const payMap = new Map<string, { revenueInr: number; orders: number }>();

  for (const o of active) {
    gross += o.subtotalPaise;
    disc += o.discountPaise;
    refunds += o.returnDeductionPaise + o.refundPaise;
    netRev += o.netSalesPaise;
    ship += o.shippingPaise;
    gw += o.gatewayFeePaise;
    cour += o.courierCostPaise;
    pack += o.packagingCostPaise;
    if (o.channel === "ONLINE") { onlineRev += o.netSalesPaise; onlineCnt += 1; }
    else { offlineRev += o.netSalesPaise; offlineCnt += 1; }
    if (o.customerIsNew) newCust += 1; else retCust += 1;
    const pm = payMap.get(o.paymentMethod) || { revenueInr: 0, orders: 0 };
    pm.revenueInr += Math.round(o.netSalesPaise / 100);
    pm.orders += 1;
    payMap.set(o.paymentMethod, pm);
  }

  // Monthly trend series (always all 12 months)
  const monthlyMap = new Map<string, { netSalesPaise: number; orders: number }>();
  for (const o of rawOrders.filter((x) => x.status !== "CANCELLED" && x.paymentStatus === "SUCCESS")) {
    const mk = o.createdAt.slice(0, 7);
    const entry = monthlyMap.get(mk) || { netSalesPaise: 0, orders: 0 };
    entry.netSalesPaise += o.netSalesPaise;
    entry.orders += 1;
    monthlyMap.set(mk, entry);
  }
  const expByMonth = new Map<string, number>();
  for (const e of state.demoBusinessExpenses) {
    if (!e.isStockExpenditure) {
      const mk = e.expenseDate.slice(0, 7);
      expByMonth.set(mk, (expByMonth.get(mk) || 0) + e.amountPaise);
    }
  }
  const monthlySeries = months.map((mk) => {
    const row = monthlyMap.get(mk) || { netSalesPaise: 0, orders: 0 };
    const estCogs = Math.round(row.netSalesPaise * 0.675);
    const estExp = expByMonth.get(mk) || 10500000;
    return {
      month: mk,
      netSalesInr: Math.round(row.netSalesPaise / 100),
      netProfitInr: Math.round((row.netSalesPaise - estCogs - estExp) / 100),
      orders: row.orders,
    };
  });

  // Operating expenses in window
  const expRows =
    windowPreset === "last_month"
      ? state.demoBusinessExpenses.filter((e) => e.expenseDate.slice(0, 7) === prevFullMonth)
      : windowPreset === "this_month"
        ? state.demoBusinessExpenses.filter((e) => e.expenseDate.slice(0, 7) === latestMonth)
        : state.demoBusinessExpenses;
  const opEx = expRows.filter((e) => !e.isStockExpenditure).reduce((a, b) => a + b.amountPaise, 0);
  const totalExp = opEx + gw + cour + pack;

  // Approximate COGS ratio strictly consistent with synthetic aggregate
  const totalAggRev = Math.max(1, state.demoBusinessProductAgg.reduce((a, b) => a + b.revenuePaise, 0));
  const totalAggCost = state.demoBusinessProductAgg.reduce((a, b) => a + b.costPaise, 0);
  const cogsRatio = totalAggCost / totalAggRev;
  const cogs = Math.round(netRev * cogsRatio);
  const gp = netRev - cogs;
  const estNet = gp + ship - totalExp;
  const aov = active.length > 0 ? Math.round(netRev / active.length) : 0;

  // Department mix
  const deptMap = new Map<string, number>();
  for (const row of state.demoBusinessDeptMonthly) {
    if (windowPreset === "last_month" && row.month !== prevFullMonth) continue;
    if (windowPreset === "this_month" && row.month !== latestMonth) continue;
    deptMap.set(row.department, (deptMap.get(row.department) || 0) + Math.round(row.revenuePaise / 100));
  }

  // Sourcing split
  let ownUnits = 0, ownRev = 0, ownCost = 0, extUnits = 0, extRev = 0, extCost = 0;
  for (const pa of state.demoBusinessProductAgg) {
    if (pa.sourcing === "own") { ownUnits += pa.units; ownRev += pa.revenuePaise; ownCost += pa.costPaise; }
    else { extUnits += pa.units; extRev += pa.revenuePaise; extCost += pa.costPaise; }
  }

  const topProducts = [...state.demoBusinessProductAgg]
    .sort((a, b) => b.revenuePaise - a.revenuePaise)
    .slice(0, 8)
    .map((p) => {
      const sp = prodByCode.get(p.styleCode);
      return {
        styleCode: p.styleCode, title: p.title, department: p.department, category: p.category,
        units: p.units, revenuePaise: p.revenuePaise, profitPaise: p.revenuePaise - p.costPaise,
        marginPct: p.revenuePaise > 0 ? Number((((p.revenuePaise - p.costPaise) / p.revenuePaise) * 100).toFixed(1)) : 0,
        imageUrl: sp?.media[0]?.url || "/media/brand/skrivoo-logo-black.webp",
      };
    });

  return {
    datasetMode: mode,
    datasetLabel: "Demo Business Data",
    windowLabel,
    totalOrders: filteredOrders.length,
    activePaidOrders: active.length,
    cancelledOrders,
    returnedOrders,
    pendingOrders,
    grossSalesPaise: gross,
    discountsPaise: disc,
    returnsRefundsPaise: refunds,
    netRevenuePaise: netRev,
    shippingIncomePaise: ship,
    cogsPaise: cogs,
    grossProfitPaise: gp,
    operatingExpensesPaise: opEx,
    totalExpensesPaise: totalExp,
    estimatedNetProfitPaise: estNet,
    grossMarginPct: netRev > 0 ? Number(((gp / netRev) * 100).toFixed(1)) : 0,
    netMarginPct: netRev > 0 ? Number(((estNet / netRev) * 100).toFixed(1)) : 0,
    aovPaise: aov,
    unitsSold: state.demoBusinessProductAgg.reduce((a, b) => a + b.units, 0),
    onlineRevenuePaise: onlineRev,
    onlineOrders: onlineCnt,
    offlineRevenuePaise: offlineRev,
    offlineOrders: offlineCnt,
    newCustomers: newCust,
    returningCustomers: retCust,
    inventoryUnits, lowStockSkus, outOfStockSkus, inventoryCostValuePaise, inventoryRetailValuePaise,
    waterfall: [
      { step: "Gross Sales", amountInr: Math.round(gross / 100), type: "positive" },
      { step: "Discounts & Returns", amountInr: -Math.round((disc + refunds) / 100), type: "negative" },
      { step: "Net Revenue", amountInr: Math.round(netRev / 100), type: "total" },
      { step: "COGS", amountInr: -Math.round(cogs / 100), type: "negative" },
      { step: "Gross Profit", amountInr: Math.round(gp / 100), type: "total" },
      { step: "Shipping Income", amountInr: Math.round(ship / 100), type: "positive" },
      { step: "OpEx & Fulfilment", amountInr: -Math.round(totalExp / 100), type: "negative" },
      { step: "Est. Net Profit", amountInr: Math.round(estNet / 100), type: "final" },
    ],
    monthlySeries,
    departmentSales: Array.from(deptMap.entries()).map(([department, revenueInr]) => ({ department, revenueInr })).sort((a, b) => b.revenueInr - a.revenueInr),
    paymentMethods: Array.from(payMap.entries()).map(([method, v]) => ({ method, ...v })).sort((a, b) => b.revenueInr - a.revenueInr),
    topProducts,
    sourcing: {
      ownUnits, ownRevenuePaise: ownRev, ownCostPaise: ownCost, ownProfitPaise: ownRev - ownCost,
      ownMarginPct: ownRev > 0 ? Number((((ownRev - ownCost) / ownRev) * 100).toFixed(1)) : 0,
      extUnits, extRevenuePaise: extRev, extCostPaise: extCost, extProfitPaise: extRev - extCost,
      extMarginPct: extRev > 0 ? Number((((extRev - extCost) / extRev) * 100).toFixed(1)) : 0,
    },
    recentOrders: [...filteredOrders].reverse().slice(0, 12).map((o) => ({
      orderNumber: o.orderNumber, channel: o.channel === "ONLINE" ? "Online" : "Tirupati POS",
      city: o.city, status: o.status, netSalesPaise: o.netSalesPaise, createdAt: o.createdAt,
    })),
    expensesList: expRows,
  };
}
