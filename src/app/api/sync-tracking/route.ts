import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/mongodb";
import Order from "@/models/Order";
import { isAdmin } from "@/lib/auth";

const BASE_URL = process.env.INDIA_POST_BASE_URL!;
const USERNAME = process.env.INDIA_POST_USERNAME!;
const PASSWORD = process.env.INDIA_POST_PASSWORD!;

// Module-level token cache (survives across requests in same server instance)
let tokenCache: {
  access_token: string;
  refresh_token: string;
  expires_at: number;
  refresh_expires_at: number;
} | null = null;

async function getAccessToken(): Promise<string> {
  const now = Date.now();

  // Valid access token
  if (tokenCache && tokenCache.expires_at > now + 30_000) {
    return tokenCache.access_token;
  }

  // Access token expired but refresh token still valid
  if (tokenCache && tokenCache.refresh_expires_at > now + 30_000) {
    const res = await fetch(`${BASE_URL}/v1/access/TokenWithRtoken`, {
      method: "POST",
      headers: { accept: "application/json", Authorization: `Bearer ${tokenCache.refresh_token}` },
    });
    const json = await res.json();
    if (json.success) {
      tokenCache = {
        access_token: json.data.access_token,
        refresh_token: json.data.refresh_token,
        expires_at: now + json.data.expires_in * 1000,
        refresh_expires_at: now + json.data.refresh_expires_in * 1000,
      };
      return tokenCache.access_token;
    }
  }

  // Fresh login
  const res = await fetch(`${BASE_URL}/v1/access/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ username: USERNAME, password: PASSWORD }),
  });
  const json = await res.json();
  if (!json.success) throw new Error("India Post login failed");
  tokenCache = {
    access_token: json.data.access_token,
    refresh_token: json.data.refresh_token,
    expires_at: now + json.data.expires_in * 1000,
    refresh_expires_at: now + json.data.refresh_expires_in * 1000,
  };
  return tokenCache.access_token;
}

async function checkDelivered(trackingId: string, token: string): Promise<boolean> {
  try {
    const res = await fetch(`${BASE_URL}/v1/track/${trackingId}`, {
      headers: { Authorization: `Bearer ${token}` },
      next: { revalidate: 0 },
    });
    const json = await res.json();
    if (!json.success || !json.data?.length) return false;
    const status = json.data[0]?.del_status?.del_status ?? "";
    return status.toLowerCase() === "delivered";
  } catch {
    return false;
  }
}

export async function POST(req: NextRequest) {
  if (!isAdmin(req)) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    await connectDB();

    // Find all orders with a tracking ID that aren't already delivered or cancelled
    const orders = await Order.find({
      status: { $nin: ["delivered", "cancelled"] },
      trackingId: { $exists: true, $ne: "" },
    }).select("_id trackingId orderNumber").lean();

    if (orders.length === 0) {
      return NextResponse.json({ updated: 0, checked: 0 });
    }

    const token = await getAccessToken();

    // Check all in parallel (batches of 10 to avoid hammering the API)
    const BATCH = 10;
    let updated = 0;
    const updatedOrders: string[] = [];

    for (let i = 0; i < orders.length; i += BATCH) {
      const batch = orders.slice(i, i + BATCH);
      const results = await Promise.all(
        batch.map(async (o) => ({
          id: o._id,
          orderNumber: o.orderNumber,
          delivered: await checkDelivered(o.trackingId!, token),
        }))
      );

      const deliveredIds = results.filter((r) => r.delivered).map((r) => r.id);
      if (deliveredIds.length > 0) {
        await Order.updateMany(
          { _id: { $in: deliveredIds } },
          {
            $set: { status: "delivered" },
            $push: {
              statusHistory: {
                status: "delivered",
                timestamp: new Date(),
                note: "Auto-updated via India Post tracking",
              },
            },
          }
        );
        updated += deliveredIds.length;
        results.filter((r) => r.delivered).forEach((r) => updatedOrders.push(r.orderNumber));
      }
    }

    return NextResponse.json({ updated, checked: orders.length, orders: updatedOrders });
  } catch (err) {
    console.error("sync-tracking error:", err);
    return NextResponse.json({ error: String(err) }, { status: 500 });
  }
}
