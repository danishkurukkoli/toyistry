import jwt from "jsonwebtoken";
import { NextRequest } from "next/server";

const JWT_SECRET = process.env.JWT_SECRET || "fallback-secret";

export function signToken(payload: object): string {
  return jwt.sign(payload, JWT_SECRET, { expiresIn: "24h" });
}

export type AdminRole = "owner" | "worker";

export function verifyToken(token: string): { role: string } | null {
  try {
    return jwt.verify(token, JWT_SECRET) as { role: string };
  } catch {
    return null;
  }
}

export function getTokenFromRequest(req: NextRequest): string | null {
  const authHeader = req.headers.get("authorization");
  if (authHeader?.startsWith("Bearer ")) {
    return authHeader.slice(7);
  }
  return req.cookies.get("admin_token")?.value || null;
}

// Returns the authenticated role, or null if not signed in.
// Legacy tokens issued with role "admin" are treated as "owner".
export function getRole(req: NextRequest): AdminRole | null {
  const token = getTokenFromRequest(req);
  if (!token) return null;
  const decoded = verifyToken(token);
  if (!decoded) return null;
  if (decoded.role === "worker") return "worker";
  if (decoded.role === "owner" || decoded.role === "admin") return "owner";
  return null;
}

// Any signed-in admin (owner or worker).
export function isAdmin(req: NextRequest): boolean {
  return getRole(req) !== null;
}

// Owner only — used to gate income/financial endpoints.
export function isOwner(req: NextRequest): boolean {
  return getRole(req) === "owner";
}
