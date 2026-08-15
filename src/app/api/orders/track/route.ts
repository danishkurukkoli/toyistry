import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/mongodb";
import Order from "@/models/Order";

export async function POST(req: NextRequest) {
  try {
    await connectDB();
    const { phone, orderNumber } = await req.json();

    if (!phone) {
      return NextResponse.json({ error: "Phone number is required" }, { status: 400 });
    }

    // Clean phone number (remove spaces, +, etc.)
    const cleanPhone = phone.replace(/[\s\-\+]/g, "");

    // Build query
    const query: Record<string, unknown> = {
      "customer.phone": { $regex: cleanPhone.slice(-10), $options: "i" },
    };

    // If order number provided, filter by it too
    if (orderNumber) {
      query.orderNumber = { $regex: orderNumber.trim(), $options: "i" };
    }

    const orders = await Order.find(query)
      .sort({ createdAt: -1 })
      .select("orderNumber items subtotal shipping tax total status customer.firstName customer.lastName shippingAddress trackingId trackingUrl courierName statusHistory paymentMethod createdAt")
      .lean();

    if (orders.length === 0) {
      return NextResponse.json({ error: "No orders found for this phone number" }, { status: 404 });
    }

    // Article numbers are allocated when labels are printed, which happens before
    // the parcel is actually handed over. Showing one that early sends customers to
    // an India Post page that reports nothing, so withhold it until the order is
    // genuinely on its way. Stripped server-side — never sent to the browser at all.
    const VISIBLE_TRACKING_STATUSES = ["shipped", "delivered"];
    const sanitised = (orders as Array<Record<string, unknown>>).map((o) => {
      if (VISIBLE_TRACKING_STATUSES.includes(String(o.status))) return o;
      const { trackingId, trackingUrl, courierName, ...rest } = o;
      void trackingId; void trackingUrl; void courierName;
      return rest;
    });

    return NextResponse.json(sanitised);
  } catch (error) {
    console.error("POST /api/orders/track error:", error);
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }
}
