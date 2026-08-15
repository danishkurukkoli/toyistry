import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/mongodb";
import Product from "@/models/Product";
import Order from "@/models/Order";
import { isOwner } from "@/lib/auth";

export async function GET(req: NextRequest) {
  try {
    if (!isOwner(req)) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    await connectDB();

    const [totalProducts, totalOrders, orders] = await Promise.all([
      Product.countDocuments(),
      Order.countDocuments(),
      Order.find().select("total status").lean(),
    ]);

    const totalRevenue = orders
      .filter((o: { status?: string }) => o.status !== "cancelled")
      .reduce((sum: number, o: { total?: number }) => sum + (o.total || 0), 0);
    const pendingOrders = orders.filter((o: { status?: string }) => o.status === "pending").length;

    const recentOrders = await Order.find()
      .sort({ createdAt: -1 })
      .limit(5)
      .lean();

    return NextResponse.json({
      totalProducts,
      totalOrders,
      totalRevenue,
      pendingOrders,
      recentOrders,
    });
  } catch (error) {
    console.error("GET /api/admin/stats error:", error);
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }
}
