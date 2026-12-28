export type DepartmentName = "Men" | "Footwear" | "Accessories" | "Gym Wear";
export type DemoRole = "customer" | "pos" | "admin" | "ceo";
export type DatasetMode = "SAMPLE_12M" | "LIVE_LOCAL";

export interface DemoMedia {
  id: string;
  colour: string;
  url: string;
  sortOrder: number;
}

export interface DemoVariant {
  id: string;
  sku: string;
  colour: string;
  size: string;
  barcode: string;
  qtyAvailable: number;
  qtyReserved: number;
  reorderPoint: number;
}

export interface DemoProduct {
  id: string;
  styleCode: string;
  slug: string;
  title: string;
  description: string;
  department: DepartmentName;
  alsoInDepartment: DepartmentName | null;
  category: string;
  fit: string;
  fabric: string;
  sourcing: "own" | "external";
  pricePaise: number;
  compareAtPaise: number | null;
  costPaise: number;
  status: "PUBLISHED" | "DRAFT" | "ARCHIVED";
  isNewArrival: boolean;
  isBestseller: boolean;
  isShivaEdit: boolean;
  photoVerified: boolean;
  media: DemoMedia[];
  variants: DemoVariant[];
  createdAt: string;
}

export interface DemoCategory {
  department: DepartmentName;
  name: string;
  count?: number;
}

export interface DemoCoupon {
  code: string;
  type: "PERCENT" | "FLAT";
  value: number;
  minOrderPaise: number;
  maxDiscountPaise?: number;
  expiresAt?: string;
  active: boolean;
  description: string;
}

export interface DemoSupplier {
  id: string;
  name: string;
  contact: string;
  city: string;
  categories: string;
  leadTimeDays: number;
  outstandingPaise: number;
  purchasesCount: number;
}

export interface DemoVyaparSync {
  id: string;
  fileName: string;
  rowsProcessed: number;
  errorsCount: number;
  status: "SUCCESS" | "PARTIAL" | "ERROR";
  summary: string;
  createdAt: string;
}

export interface DemoEmployee {
  id: string;
  name: string;
  role: "Owner" | "Store Manager" | "Cashier" | "Inventory Lead";
  phone: string;
  active: boolean;
  salesCount: number;
  salesPaise: number;
  lastActive: string;
}

export interface DemoHeroOverride {
  lookId: string;
  headline?: string;
  title?: string;
  description?: string;
  visible: boolean;
  order: number;
}

export interface DemoCustomer {
  id: string;
  name: string;
  phone: string;
  city: string;
  loyaltyPoints: number;
  optIn: boolean;
  segment: "VIP" | "Repeat" | "New";
}

export interface DemoCartItem {
  variantId: string;
  productId: string;
  styleCode: string;
  slug: string;
  title: string;
  colour: string;
  size: string;
  imageUrl: string;
  pricePaise: number;
  costPaise: number;
  qty: number;
}

export interface DemoOrderItem {
  variantId: string;
  productId: string;
  styleCode: string;
  slug: string;
  title: string;
  department: DepartmentName;
  category: string;
  colour: string;
  size: string;
  sourcing: "own" | "external";
  imageUrl: string;
  qty: number;
  unitPricePaise: number;
  unitCostPaise: number;
  lineTotalPaise: number;
}

export interface PaymentSplit {
  method: "CASH" | "UPI" | "CARD" | "COD";
  amountPaise: number;
}

export interface DemoOrder {
  id: string;
  orderNumber: string;
  invoiceNumber?: string;
  channel: "ONLINE" | "OFFLINE_POS";
  customerId: string;
  customerName: string;
  customerCity: string;
  status: "CONFIRMED" | "PACKED" | "DISPATCHED" | "DELIVERED" | "CANCELLED" | "RETURN_REQUESTED" | "RETURNED" | "REFUNDED";
  paymentStatus: "SUCCESS" | "FAILED" | "REFUNDED";
  paymentMethod: string;
  paymentSplits?: PaymentSplit[];
  subtotalPaise: number;
  discountPaise: number;
  couponCode?: string;
  loyaltyDiscountPaise: number;
  loyaltyPointsRedeemed: number;
  loyaltyPointsEarned: number;
  shippingPaise: number;
  totalPaise: number;
  refundedPaise: number;
  idempotencyKey?: string;
  items: DemoOrderItem[];
  createdAt: string;
}

export interface DemoStockMovement {
  id: string;
  variantId: string;
  sku: string;
  productTitle: string;
  type: "ONLINE_SALE" | "POS_SALE" | "RECEIVE" | "ADJUST" | "DAMAGED" | "RETURN_RESTORE" | "SYNC_DEMO";
  delta: number;
  prevQty: number;
  newQty: number;
  reason: string;
  actor: string;
  createdAt: string;
}

export interface DemoExpense {
  id: string;
  name: string;
  category: string;
  amountPaise: number;
  expenseDate: string;
  paymentMethod: string;
  frequency: "ONE_TIME" | "RECURRING";
  isStockExpenditure: boolean;
  archived?: boolean;
}

export interface DemoNotification {
  id: string;
  audience: "CUSTOMER" | "OWNER";
  type: string;
  title: string;
  body: string;
  href?: string;
  read: boolean;
  createdAt: string;
}

export interface DemoWaMessage {
  id: string;
  direction: "INBOUND" | "OUTBOUND";
  body: string;
  eventType: string;
  products?: {
    styleCode: string;
    slug: string;
    title: string;
    department: string;
    category: string;
    pricePaise: number;
    imageUrl: string;
    availableSizes: string[];
  }[];
  createdAt: string;
}

export interface DemoWaThread {
  id: string;
  customerId: string;
  customerName: string;
  phone: string;
  optedIn: boolean;
  humanHandling: boolean;
  lastIntent?: string;
  lastDepartment?: DepartmentName;
  lastCategory?: string;
  lastColour?: string;
  lastSize?: string;
  lastMaxPricePaise?: number;
  messages: DemoWaMessage[];
}

export interface DemoLoyaltyTx {
  id: string;
  customerId: string;
  orderNumber?: string;
  type: "EARN" | "BONUS" | "REDEEM" | "REVERSAL" | "ADJUST";
  points: number;
  note: string;
  createdAt: string;
}

export interface DemoHistoricalOrder {
  id: string;
  orderNumber: string;
  channel: "ONLINE" | "OFFLINE_POS";
  paymentMethod: string;
  status: string;
  paymentStatus: string;
  customerIsNew: boolean;
  city: string;
  state: string;
  source: string;
  subtotalPaise: number;
  discountPaise: number;
  shippingPaise: number;
  gstPaise: number;
  returnDeductionPaise: number;
  refundPaise: number;
  netSalesPaise: number;
  gatewayFeePaise: number;
  courierCostPaise: number;
  packagingCostPaise: number;
  createdAt: string;
}

export interface DemoProductAgg {
  styleCode: string;
  title: string;
  department: string;
  category: string;
  sourcing: "own" | "external";
  units: number;
  revenuePaise: number;
  costPaise: number;
}

export interface DemoState {
  version: number;
  initializedAt: string;
  activeCustomerId: string;
  products: DemoProduct[];
  categories: DemoCategory[];
  coupons: DemoCoupon[];
  customers: DemoCustomer[];
  cart: DemoCartItem[];
  wishlistIds: string[];
  orders: DemoOrder[];
  stockMovements: DemoStockMovement[];
  expenses: DemoExpense[];
  notifications: DemoNotification[];
  waThreads: DemoWaThread[];
  loyaltyTxs: DemoLoyaltyTx[];
  staffActivity: { id: string; actor: string; role: string; action: string; createdAt: string }[];
  campaigns: { id: string; name: string; channel: string; audience: string; sentCount: number; createdAt: string }[];
  suppliers?: DemoSupplier[];
  vyaparSyncs?: DemoVyaparSync[];
  employees?: DemoEmployee[];
  heroOverrides?: DemoHeroOverride[];
  receivedBatchHashes?: string[];
  demoClockOffsetMins: number;
  syncDemoVariantId: string;
  // Strictly isolated synthetic historical baseline ("Demo Business Data")
  demoBusinessOrders: DemoHistoricalOrder[];
  demoBusinessExpenses: DemoExpense[];
  demoBusinessProductAgg: DemoProductAgg[];
  demoBusinessDeptMonthly: { month: string; department: string; revenuePaise: number }[];
}

export interface SeedPayload {
  generatedAt: string;
  products: DemoProduct[];
  categories: DemoCategory[];
  coupons: DemoCoupon[];
  customers: DemoCustomer[];
  demoBusinessOrders: DemoHistoricalOrder[];
  demoBusinessExpenses: DemoExpense[];
  demoBusinessProductAgg: DemoProductAgg[];
  demoBusinessDeptMonthly: { month: string; department: string; revenuePaise: number }[];
}
