import type { AuthUser } from "./auth";
import type { FoodLoopSnapshot, FoodRecord } from "./types";

export function sameName(a: string, b: string) {
  return a.trim().toLowerCase() === b.trim().toLowerCase();
}

/** Each user only receives the data their role needs (no one else's pickup codes). */
export function filterForUser(snap: FoodLoopSnapshot, user: AuthUser): FoodLoopSnapshot {
  const own =
    user.role === "partner"
      ? new Set(
          snap.foods.filter((f) => sameName(f.donor, user.organizationName)).map((f) => f.foodId)
        )
      : new Set<number>();
  // Buyer names and pickup codes are visible only to the store that owns the box.
  const hide = (f: FoodRecord): FoodRecord =>
    own.has(f.foodId) ? f : { ...f, buyerName: "", pickupCode: "" };

  // Search and sort results carry food records too, so they get the same treatment.
  let actionResult = snap.actionResult;
  if (actionResult && "records" in actionResult) {
    actionResult = { ...actionResult, records: actionResult.records.map(hide) };
  }

  let orders = snap.orders;
  if (user.role === "partner") {
    // A store sees only its own shoppers' orders (plus shelter dispatches), never other stores' codes.
    orders = orders.filter((o) => o.orgId > 0 || own.has(o.foodId));
  } else if (user.role === "customer") {
    orders = orders.filter((o) => o.ownerId === user.id);
  } else if (user.role === "ngo") {
    orders = orders.filter((o) => o.orgId > 0);
  }

  return {
    ...snap,
    actionResult,
    orders,
    foods: snap.foods.map(hide),
    deliveryHistoryList: [],
  };
}
