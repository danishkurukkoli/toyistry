import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/mongodb";
import Order from "@/models/Order";
import { isAdmin } from "@/lib/auth";

export async function GET(req: NextRequest) {
  try {
    if (!isAdmin(req)) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    await connectDB();

    const startOfToday = new Date();
    startOfToday.setHours(0, 0, 0, 0);

    const revenueExpr = { $sum: { $cond: [{ $ne: ["$status", "cancelled"] }, "$total", 0] } };

    const [statusAgg, totalAgg, todayAgg, productNames] = await Promise.all([
      Order.aggregate([{ $group: { _id: "$status", count: { $sum: 1 } } }]),
      Order.aggregate([{ $group: { _id: null, count: { $sum: 1 }, revenue: revenueExpr } }]),
      Order.aggregate([
        { $match: { createdAt: { $gte: startOfToday } } },
        { $group: { _id: null, count: { $sum: 1 }, revenue: revenueExpr } },
      ]),
      Order.distinct("items.name"),
    ]);

    const statusCounts: Record<string, number> = {};
    for (const s of statusAgg) statusCounts[s._id] = s.count;

    return NextResponse.json({
      statusCounts,
      totalOrders: totalAgg[0]?.count || 0,
      totalRevenue: totalAgg[0]?.revenue || 0,
      todayOrders: todayAgg[0]?.count || 0,
      todayRevenue: todayAgg[0]?.revenue || 0,
      productNames: (productNames as string[]).filter(Boolean).sort(),
    });
  } catch (error) {
    console.error("GET /api/orders/stats error:", error);
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }
}
