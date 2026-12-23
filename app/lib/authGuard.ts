// app/lib/authGuard.ts

import { cookies } from "next/headers";
import jwt from "jsonwebtoken";
import { connectDB } from "@/app/lib/mongodb";
import User from "@/app/models/User";

export interface AuthPayload {
  userId:   string;
  email:    string;
  role:     string;
  deviceId: string;
  tokenVersion?: number;
}

export type AuthResult =
  | { ok: true;  payload: AuthPayload }
  | { ok: false; status: number; message: string };

/**
 * Validates the JWT cookie AND checks:
 *  - user exists
 *  - user.status is "active" (not banned/suspended)
 *  - the specific device is not banned
 *
 * Use this in every protected API route.
 */
export async function requireAuth(): Promise<AuthResult> {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get("token")?.value;

    if (!token) {
      return { ok: false, status: 401, message: "Not authenticated" };
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET!) as AuthPayload;

    await connectDB();

    const user = await User.findById(decoded.userId).select(
      "status isBlocked blockedUntil devices role tokenVersion"
    );

    if (!user) {
      return { ok: false, status: 401, message: "User not found" };
    }

    // Password changes increment tokenVersion, invalidating every older JWT.
    if ((decoded.tokenVersion ?? 0) !== (user.tokenVersion ?? 0)) {
      return { ok: false, status: 401, message: "Session expired. Please sign in again." };
    }

    // Check account-level ban
    if (user.status === "banned") {
      return { ok: false, status: 403, message: "Account permanently banned" };
    }

    if (user.status === "suspended") {
      if (!user.blockedUntil || user.blockedUntil > new Date()) {
        return { ok: false, status: 403, message: "Account suspended" };
      }
      // Suspension expired — auto-restore
      user.status = "active";
      await user.save();
    }

    // Check device-level ban (only if deviceId is in the JWT)
    if (decoded.deviceId) {
      const device = user.devices.find((d: any) => d.deviceId === decoded.deviceId);
      if (device?.isBanned) {
        return { ok: false, status: 403, message: "This device has been banned" };
      }
    }

    // Role claims in an otherwise-valid JWT can become stale after an admin\n    // is demoted. Always return the current database role, not the token role.\n    return { ok: true, payload: { ...decoded, role: user.role } };

  } catch {
    return { ok: false, status: 401, message: "Invalid or expired token" };
  }
}

/**
 * Same as requireAuth but also requires role === "admin"
 */
export async function requireAdmin(): Promise<AuthResult> {
  const result = await requireAuth();
  if (!result.ok) return result;
  if (result.payload.role !== "admin") {
    return { ok: false, status: 403, message: "Admin access required" };
  }
  return result;
}