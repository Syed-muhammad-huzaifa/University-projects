import type { UserRole } from "./auth";

/**
 * Single source of truth for "who may do what". Used by the API (enforcement) and
 * by the UI (hiding controls a role can never use), so the two cannot drift apart.
 *
 * Read-only actions (search / sort) are open to every signed-in user.
 * Mutating actions are listed per role. Ownership rules (e.g. "a shopper may only
 * cancel their *own* reservation") are enforced separately in the route handler.
 */
export const READ_ACTIONS = [
  "snapshot",
  "search-linear",
  "sort",
] as const;

export const ACTION_ROLES = {
  "claim-food": ["customer"],
  "add-food": ["partner"],
  "mark-order": ["customer", "partner", "ngo"],
  "add-org": ["ngo"],
  "add-request": ["ngo"],
  "match-next": ["partner", "ngo"],
  "match-round": ["partner", "ngo"],
  "mark-delivery": ["partner", "ngo"],
  // Demo / simulation controls: staff only, never shoppers.
  "advance-time": ["partner", "ngo"],
  "load-sample": ["partner", "ngo"],
  reset: ["ngo"],
  "sync-db": ["partner", "ngo"],
} as const satisfies Record<string, readonly UserRole[]>;

export type ReadAction = (typeof READ_ACTIONS)[number];
export type MutatingAction = keyof typeof ACTION_ROLES;
export type EngineAction = ReadAction | MutatingAction;

export function isReadAction(action: string): action is ReadAction {
  return (READ_ACTIONS as readonly string[]).includes(action);
}

export function isMutatingAction(action: string): action is MutatingAction {
  return Object.prototype.hasOwnProperty.call(ACTION_ROLES, action);
}

export function canPerform(role: UserRole, action: EngineAction): boolean {
  if (isReadAction(action)) return true;
  return (ACTION_ROLES[action] as readonly UserRole[]).includes(role);
}
