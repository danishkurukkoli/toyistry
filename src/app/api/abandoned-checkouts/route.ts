import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/mongodb";
import AbandonedCheckout from "@/models/AbandonedCheckout";
import { isAdmin } from "@/lib/auth";

// POST - Save/update abandoned checkout (called from storefront)
export async function POST(req: NextRequest) {
  try {
    await connectDB();
    const body = await req.json();
    const { sessionId, step, customer, shippingAddress, items, cartValue } = body;

    if (!sessionId) {
      return NextResponse.json({ error: "sessionId required" }, { status: 400 });
    }

    // Upsert: update if session exists, create if not.
    // `recovered` is reset here on purpose. A browser session is reused across
    // purchases, so once one order completed and flagged the session recovered,
    // every later abandoned checkout in that same session inherited the flag and
    // never showed up in Admin → Abandoned. A fresh checkout is by definition not
    // yet recovered.
    const checkout = await AbandonedCheckout.findOneAndUpdate(
      { sessionId },
      {
        sessionId,
        step: step || "info",
        customer: customer || {},
        shippingAddress: shippingAddress || {},
        items: items || [],
        cartValue: cartValue || 0,
        recovered: false,
      },
      { upsert: true, new: true }
    );

    return NextResponse.json({ id: checkout._id });
  } catch (error) {
    console.error("POST /api/abandoned-checkouts error:", error);
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }
}

// DELETE - Remove abandoned checkout(s)
// Supports: { sessionId } from storefront OR { ids: [...] } from admin
export async function DELETE(req: NextRequest) {
  try {
    await connectDB();
    const body = await req.json();

    if (body.sessionId) {
      // Storefront: mark as recovered
      await AbandonedCheckout.findOneAndUpdate(
        { sessionId: body.sessionId },
        { recovered: true }
      );
    } else if (body.ids && Array.isArray(body.ids)) {
      // Admin: permanently delete by IDs
      if (!isAdmin(req)) {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
      }
      await AbandonedCheckout.deleteMany({ _id: { $in: body.ids } });
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("DELETE /api/abandoned-checkouts error:", error);
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }
}

// PATCH - Admin: Confirm abandoned checkout as order
export async function PATCH(req: NextRequest) {
  try {
    if (!isAdmin(req)) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    await connectDB();
    const { id, paymentMethod, advance, merchantOrderId } = await req.json();
    if (!id) return NextResponse.json({ error: "id required" }, { status: 400 });

    const checkout = await AbandonedCheckout.findById(id).lean();
    if (!checkout) return NextResponse.json({ error: "Not found" }, { status: 404 });

    // Dynamic import to avoid circular deps
    const Order = (await import("@/models/Order")).default;

    const method = paymentMethod === "prepaid" ? "razorpay" : "cod";
    const advanceAmount = Number(advance) || 0;
    const isPrepaid = method === "razorpay";
    const note = merchantOrderId
      ? `Confirmed from PhonePe payment reconciliation (ref ${merchantOrderId})`
      : advanceAmount > 0
      ? `Confirmed from abandoned checkout (${isPrepaid ? "Prepaid" : "COD"}, Advance: ₹${advanceAmount})`
      : `Confirmed from abandoned checkout (${isPrepaid ? "Prepaid" : "COD"})`;

    // Extract with defaults for required fields
    const c = checkout as Record<string, unknown>;
    const cust = (c.customer || {}) as Record<string, string>;
    const addr = (c.shippingAddress || {}) as Record<string, string>;

    const orderNumber = `VX-${Date.now().toString(36).toUpperCase()}`;
    const order = await Order.create({
      orderNumber,
      items: c.items || [],
      subtotal: c.cartValue || 0,
      shipping: 0,
      total: c.cartValue || 0,
      customer: {
        firstName: cust.firstName || cust.lastName || "Customer",
        lastName: cust.lastName || "",
        email: cust.email || "",
        phone: cust.phone || "",
      },
      shippingAddress: {
        address: addr.address || "—",
        apartment: addr.apartment || "",
        city: addr.city || "—",
        district: addr.district || "",
        state: addr.state || "—",
        zip: addr.zip || "000000",
      },
      paymentMethod: method,
      paymentId: merchantOrderId
        ? `phonepe_reconciled_${merchantOrderId}`
        : isPrepaid
        ? "prepaid_confirmed"
        : (advanceAmount > 0 ? `advance_${advanceAmount}` : "confirmed_from_abandoned"),
      advance: advanceAmount,
      // Always "pending", exactly like an order placed through normal checkout —
      // which is hardcoded to pending regardless of payment method. Prepaid used to
      // land straight in "processing" here, which both split the same kind of order
      // across two columns depending on how it was created, and made it immediately
      // eligible for India Post barcode allocation (that only touches "processing")
      // before anyone had reviewed it.
      status: "pending",
      statusHistory: [{ status: "pending", timestamp: new Date(), note }],
    });

    // Mark as recovered
    await AbandonedCheckout.findByIdAndUpdate(id, { recovered: true });

    return NextResponse.json({ orderNumber: order.orderNumber, orderId: order._id });
  } catch (error) {
    console.error("PATCH /api/abandoned-checkouts error:", error);
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }
}

// GET - Admin: list abandoned checkouts
export async function GET(req: NextRequest) {
  try {
    if (!isAdmin(req)) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    await connectDB();

    const twoWeeksAgo = new Date(Date.now() - 14 * 24 * 60 * 60 * 1000);
    const checkouts = await AbandonedCheckout.find({
      recovered: false,
      updatedAt: { $gte: twoWeeksAgo },
    })
      .sort({ updatedAt: -1 })
      .limit(2000)
      .lean();

    return NextResponse.json(checkouts);
  } catch (error) {
    console.error("GET /api/abandoned-checkouts error:", error);
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }
}
