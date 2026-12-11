export type FoodStatus = "Pending" | "Assigned" | "Delivered" | "Failed" | "Expired";

export interface ScoreBreakdown {
  expiryScore: number;
  quantityScore: number;
  demandScore: number;
  feasibilityScore: number;
  totalScore: number;
}

export interface FoodRecord {
  foodId: number;
  name: string;
  category: string;
  quantity: number;
  initialQuantity: number;
  expiredQuantity: number;
  expiryHoursLeft: number;
  donor: string;
  area: string;
  originalPrice: number;
  discountedPrice: number;
  discountPercent: number;
  status: FoodStatus;
  priorityScore: number;
  assignedOrgId: number;
  buyerName: string;
  pickupCode: string;
  attemptCount: number;
  createdAtHour: number;
  breakdown: ScoreBreakdown;
}

export interface OrderRecord {
  orderId: number;
  foodId: number;
  orgId: number;
  customerName: string;
  ownerId?: string;
  portions: number;
  totalOriginalPrice: number;
  totalPaidPrice: number;
  pickupCode: string;
  status: FoodStatus;
  createdAtHour: number;
  notes: string;
}

export interface OrganizationRecord {
  orgId: number;
  name: string;
  demandLevel: number;
  distanceKm: number;
  area: string;
}

export interface DeliveryHistoryEntry {
  historyId: number;
  foodId: number;
  orgId: number;
  status: FoodStatus;
  timestampHour: number;
  notes: string;
}

export interface FoodRequest {
  requestId: number;
  orgId: number;
  categoryNeeded: string;
  quantityNeeded: number;
  createdAtHour: number;
  failedFoodId: number;
}

export interface WasteReport {
  totalFoodRecords: number;
  totalServingsDonated: number;
  totalServingsDelivered: number;
  totalServingsExpired: number;
  totalServingsActive: number;
  pendingCount: number;
  assignedCount: number;
  deliveredCount: number;
  failedCount: number;
  expiredCount: number;
  expiringSoonCount: number;
  rescueRatePercent: number;
  totalOriginalValue: number;
  totalRescuedRevenue: number;
  totalCustomerSavings: number;
}

export interface MatchAttempt {
  matched: boolean;
  foodId: number;
  foodName: string;
  orgId: number;
  orgName: string;
  requestId: number;
  viaFailedRetryQueue: boolean;
  reason: string;
}

export interface AlgoMetrics {
  algorithmName: string;
  comparisons: number;
  durationMicros: number;
}

export interface SearchSortPayload {
  mode: "linear" | "sort";
  records: FoodRecord[];
  metrics: AlgoMetrics;
}

export interface DbStatus {
  enabled: boolean;
  connected: boolean;
  mode: string;
  lastSyncedAt?: string;
  error?: string;
}

export interface FoodLoopSnapshot {
  ok: boolean;
  message: string;
  errorCode?: string | null;
  simulationHour: number;
  actionResult:
    | null
    | {
        createdFoodId?: number;
        createdOrgId?: number;
        createdRequestId?: number;
        newlyExpiredCount?: number;
        pickupCode?: string;
        foodId?: number;
      }
    | { matches: MatchAttempt[] }
    | SearchSortPayload;
  foods: FoodRecord[];
  organizations: OrganizationRecord[];
  orders: OrderRecord[];
  minHeap: {
    isValid: boolean;
    nodes: Array<{
      index: number;
      foodId: number;
      foodName: string;
      expiryHoursLeft: number;
      priorityScore: number;
    }>;
  };
  deliveryHistoryList: DeliveryHistoryEntry[];
  pendingRequestsQueue: FoodRequest[];
  failedDeliveryQueue: FoodRequest[];
  expiringAlerts: FoodRecord[];
  wasteReport: WasteReport;
  dbStatus?: DbStatus;
}
