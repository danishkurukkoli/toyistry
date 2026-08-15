import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/mongodb";
import Order from "@/models/Order";

/**
 * Customer order lookup.
 *
 * A phone number alone is NOT a credential — Indian mobile numbers are trivially
 * enumerable, and order records carry the customer's full name and home address.
 * So a lookup must also present an order number belonging to that phone: something
 * only someone who actually placed the order (or has the confirmation) can know.
 *
 * The phone match is anchored on the last 10 digits. It used to be an unanchored
 * $regex, which meant a partial string like "9999" matched every customer whose
 * number merely contained those digits — a bulk data-exposure vector.
 */

// Simple in-memory throttle so the order-number half can't be brute-forced.
// Per-instance only, which is enough to make guessing impractical.
const attempts = new Map<string, { count: number; resetAt: number }>();
const MAX_ATTEMPTS = 8;
const WINDOW_MS = 10 * 60 * 1000;

function rateLimited(key: string): boolean {
  const now = Date.now();
  const rec = attempts.get(key);
  if (!rec || rec.resetAt < now) {
    attempts.set(key, { count: 1, resetAt: now + WINDOW_MS });
    return false;
  }
  rec.count += 1;
  return rec.count > MAX_ATTEMPTS;
}

function escapeRegex(s: string) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export async function GET(req: NextRequest) {
  await connectDB();
  const phone = req.nextUrl.searchParams.get("phone");
  const orderNumber = req.nextUrl.searchParams.get("orderNumber");

  if (!phone || !orderNumber) {
    return NextResponse.json(
      { error: "Mobile number and order number are both required." },
      { status: 400 }
    );
  }

  const phone10 = phone.replace(/\D/g, "").slice(-10);
  if (phone10.length !== 10) {
    return NextResponse.json({ error: "Enter a valid 10-digit mobile number." }, { status: 400 });
  }

  if (rateLimited(phone10)) {
    return NextResponse.json(
      { error: "Too many attempts. Please try again in a few minutes." },
      { status: 429 }
    );
  }

  // Anchored to the last 10 digits, so stored values with or without a +91
  // prefix still match, but a partial/short string cannot fan out across customers.
  const phoneMatch = { $regex: `${escapeRegex(phone10)}$` };

  // Verify the pair before returning anything.
  const proof = await Order.findOne({
    orderNumber: orderNumber.trim().toUpperCase(),
    "customer.phone": phoneMatch,
  })
    .select("_id")
    .lean();

  if (!proof) {
    // Deliberately identical to a genuine "no orders" response so this endpoint
    // can't be used to test whether a given phone number exists in the database.
    return NextResponse.json(
      { error: "We couldn't find an order matching that mobile number and order number." },
      { status: 404 }
    );
  }

  const orders = await Order.find({ "customer.phone": phoneMatch })
    .sort({ createdAt: -1 })
    .lean();

  return NextResponse.json(orders);
}
