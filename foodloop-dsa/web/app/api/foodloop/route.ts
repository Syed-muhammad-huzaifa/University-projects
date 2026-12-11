import { NextRequest, NextResponse } from "next/server";
import { getSessionUser, type AuthUser } from "@/lib/auth";
import { runCppBridge } from "@/lib/cppBridge";
import { getDbStatus } from "@/lib/dbSync";
import { canPerform, isMutatingAction, type EngineAction } from "@/lib/permissions";
import type { FoodLoopSnapshot } from "@/lib/types";

export const runtime = "nodejs";

type Payload = Record<string, unknown>;

/** Each user only receives the data their role needs (no one else's pickup codes). */
function filterForUser(snap: FoodLoopSnapshot, user: AuthUser): FoodLoopSnapshot {
  if (user.role === "customer") {
    return {
      ...snap,
      orders: snap.orders.filter((o) => o.ownerId === user.id),
      deliveryHistoryList: [],
      foods: snap.foods.map((f) => ({ ...f, buyerName: "", pickupCode: "" })),
    };
  }
  if (user.role === "ngo") {
    return { ...snap, orders: snap.orders.filter((o) => o.orgId > 0) };
  }
  return snap;
}

async function reply(snap: FoodLoopSnapshot, user: AuthUser, status = 200) {
  snap.dbStatus = await getDbStatus();
  return NextResponse.json(filterForUser(snap, user), { status });
}

function fail(status: number, message: string) {
  return NextResponse.json({ ok: false, message }, { status });
}

const num = (v: unknown, def = 0) => (Number.isFinite(Number(v)) ? Number(v) : def);
const str = (v: unknown, max = 120) =>
  String(v ?? "").replace(/[\u0000-\u001f]/g, " ").trim().slice(0, max);

export async function GET() {
  const user = await getSessionUser();
  if (!user) return fail(401, "Please sign in.");
  try {
    return await reply(await runCppBridge(["--action", "snapshot"]), user);
  } catch (err) {
    return fail(500, err instanceof Error ? err.message : "Engine error");
  }
}

export async function POST(req: NextRequest) {
  const user = await getSessionUser();
  if (!user) return fail(401, "Please sign in to continue.");

  let body: { action?: string; payload?: Payload };
  try {
    body = await req.json();
  } catch {
    return fail(400, "Invalid JSON request body.");
  }
  const action = str(body.action, 40) as EngineAction;
  const p: Payload = body.payload ?? {};

  const known =
    isMutatingAction(action) ||
    ["snapshot", "search-linear", "sort"].includes(action);
  if (!known) return fail(400, `Unsupported action: ${action}`);
  if (!canPerform(user.role, action)) {
    return fail(403, "Your account type is not allowed to do this.");
  }

  try {
    // Needed to check who owns an order before changing it.
    let before: FoodLoopSnapshot | null = null;
    if (action === "mark-order") before = await runCppBridge(["--action", "snapshot"]);

    const args: string[] = ["--action", action];
    switch (action) {
      case "add-food": {
        const orig = num(p.originalPrice);
        const disc = num(p.discountedPrice);
        if (str(p.name).length < 2) return fail(400, "Box title is too short.");
        if (num(p.quantity) < 1 || num(p.quantity) > 500) return fail(400, "Quantity must be 1-500.");
        if (orig <= 0 || disc < 0 || disc > orig) return fail(400, "Rescue price cannot be higher than the original price.");
        args.push(
          "--name", str(p.name, 80), "--category", str(p.category, 40),
          "--quantity", String(num(p.quantity)), "--expiry", String(num(p.expiryHoursLeft)),
          // partners can only publish under their own store name
          "--donor", user.organizationName || str(p.donor, 80),
          "--area", str(p.area, 40) || user.area,
          "--original-price", String(orig), "--discounted-price", String(disc)
        );
        break;
      }
      case "claim-food":
        args.push(
          "--food-id", String(num(p.foodId)), "--buyer", str(p.buyerName, 60),
          "--note", str(p.note, 140), "--portions", String(Math.max(1, num(p.portions, 1))),
          "--owner", user.id
        );
        break;
      case "mark-order": {
        const order = before?.orders.find((o) => o.orderId === num(p.orderId));
        if (!order) return fail(404, "Order not found.");
        const outcome = p.outcome === "failed" ? "failed" : "delivered";
        if (user.role === "customer" && (order.ownerId !== user.id || outcome !== "failed")) {
          return fail(403, "You can only cancel your own reservation.");
        }
        if (user.role === "partner") {
          const food = before?.foods.find((f) => f.foodId === order.foodId);
          if (order.orgId > 0 || food?.donor.toLowerCase() !== user.organizationName.toLowerCase()) {
            return fail(403, "This order belongs to another store.");
          }
        }
        if (user.role === "ngo" && order.orgId <= 0) return fail(403, "Only shelter dispatches can be updated here.");
        args.push("--order-id", String(order.orderId), "--outcome", outcome, "--notes", str(p.notes, 200));
        break;
      }
      case "mark-delivery":
        args.push("--food-id", String(num(p.foodId)), "--outcome", p.outcome === "failed" ? "failed" : "delivered", "--notes", str(p.notes, 200));
        break;
      case "add-org":
        args.push("--name", str(p.name, 80), "--demand", String(num(p.demandLevel, 50)), "--distance", String(num(p.distanceKm, 5)), "--area", str(p.area, 40) || "Central");
        break;
      case "add-request":
        args.push("--org-id", String(num(p.orgId)), "--category", str(p.categoryNeeded, 40) || "Any", "--quantity", String(num(p.quantityNeeded)));
        break;
      case "advance-time": {
        const hours = num(p.hours, 1);
        if (hours <= 0 || hours > 72) return fail(400, "Hours must be between 0 and 72.");
        args.push("--hours", String(hours));
        break;
      }
      case "search-linear":
        args.push("--field", str(p.field, 20) || "name", "--query", str(p.query, 80));
        break;
      case "sort":
        args.push("--field", str(p.field, 20) || "priority");
        break;
      default:
        break; // snapshot, match-next, match-round, load-sample, reset
    }

    const snapshot = await runCppBridge(action === "sync-db" ? ["--action", "snapshot"] : args);
    return await reply(snapshot, user, snapshot.ok ? 200 : 400);
  } catch (err) {
    return fail(500, err instanceof Error ? err.message : "Engine error");
  }
}
