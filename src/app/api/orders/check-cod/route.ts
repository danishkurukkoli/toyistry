import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/mongodb";
import Order from "@/models/Order";

// Check if a phone number has active (undelivered) COD orders
export async function POST(req: NextRequest) {
  try {
    await connectDB();
    const { phone } = await req.json();

    if (!phone) {
      return NextResponse.json({ hasActiveCod: false });
    }

    // Clean phone number — match last 10 digits
    const cleanPhone = phone.replace(/[\s\-\+]/g, "");
    const last10 = cleanPhone.slice(-10);

    if (last10.length < 10) {
      return NextResponse.json({ hasActiveCod: false });
    }

    // Find any COD order for this phone that is not yet delivered or cancelled
    const activeStatuses = ["pending", "processing", "shipped", "no response", "on hold"];

    // Only check recent orders (last 30 days) to avoid blocking due to old/stale data
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

    const activeCodOrder = await Order.findOne({
      "customer.phone": { $regex: last10 },
      paymentMethod: "cod",
      status: { $in: activeStatuses },
      $or: [{ advance: 0 }, { advance: { $exists: false } }],
      createdAt: { $gte: thirtyDaysAgo },
    })
      .sort({ createdAt: -1 })
      .select("orderNumber status createdAt")
      .lean();

    return NextResponse.json({
      hasActiveCod: !!activeCodOrder,
      activeOrder: activeCodOrder
        ? {
            orderNumber: (activeCodOrder as Record<string, unknown>).orderNumber,
            status: (activeCodOrder as Record<string, unknown>).status,
          }
        : null,
    });
  } catch (error) {
    console.error("POST /api/orders/check-cod error:", error);
    return NextResponse.json({ hasActiveCod: false });
  }
}
