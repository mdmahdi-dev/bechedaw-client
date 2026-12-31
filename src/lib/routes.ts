import type { UserRole } from "./api";

/**
 * Returns the canonical dashboard home route for a verified account role.
 * Unknown or missing roles safely default to the buyer dashboard.
 */
export function dashboardHomeForRole(role: UserRole | null | undefined): string {
  if (role === "admin") return "/dashboard/admin";
  if (role === "seller") return "/dashboard/seller";
  return "/dashboard/user";
}

/** Human-readable label for a verified account role. */
export function roleLabel(role: UserRole | null | undefined): string {
  if (role === "admin") return "Admin";
  if (role === "seller") return "Seller";
  return "Buyer";
}

/**
 * Validates an optional post-login return path so external or protocol-relative
 * open redirects can never be followed.
 */
export function safeRedirectPath(raw: string | null | undefined): string | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (!trimmed.startsWith("/") || trimmed.startsWith("//") || trimmed.includes("\\")) {
    return null;
  }
  return trimmed;
}
