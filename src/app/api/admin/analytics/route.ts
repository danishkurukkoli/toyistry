import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/mongodb";
import Event from "@/models/Event";
import Order from "@/models/Order";
import Customer from "@/models/Customer";
import { isOwner } from "@/lib/auth";

export async function GET(req: NextRequest) {
  try {
    if (!isOwner(req)) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    await connectDB();

    const now = new Date();
    // Convert to IST (UTC+5:30) for "today" calculation
    const istOffset = 5.5 * 60 * 60 * 1000;
    const istNow = new Date(now.getTime() + istOffset);
    const istTodayStart = new Date(istNow.getFullYear(), istNow.getMonth(), istNow.getDate());
    const todayStart = new Date(istTodayStart.getTime() - istOffset);
    const weekStart = new Date(todayStart);
    weekStart.setDate(weekStart.getDate() - 7);
    const monthStart = new Date(todayStart);
    monthStart.setDate(monthStart.getDate() - 30);

    // Funnel: unique sessions for each event type in last 30 days
    const [
      totalVisitors,
      productViewers,
      addedToCart,
      checkoutStarted,
      ordersPlaced,
    ] = await Promise.all([
      Event.distinct("sessionId", { type: "page_view", createdAt: { $gte: monthStart } }).then((r) => r.length),
      Event.distinct("sessionId", { type: "product_view", createdAt: { $gte: monthStart } }).then((r) => r.length),
      Event.distinct("sessionId", { type: "add_to_cart", createdAt: { $gte: monthStart } }).then((r) => r.length),
      Event.distinct("sessionId", { type: "checkout_started", createdAt: { $gte: monthStart } }).then((r) => r.length),
      Event.distinct("sessionId", { type: "order_placed", createdAt: { $gte: monthStart } }).then((r) => r.length),
    ]);

    // Sales today, this week, this month
    const [salesToday, salesWeek, salesMonth] = await Promise.all([
      Order.aggregate([
        { $match: { createdAt: { $gte: todayStart } } },
        { $group: { _id: null, total: { $sum: "$total" }, count: { $sum: 1 } } },
      ]),
      Order.aggregate([
        { $match: { createdAt: { $gte: weekStart } } },
        { $group: { _id: null, total: { $sum: "$total" }, count: { $sum: 1 } } },
      ]),
      Order.aggregate([
        { $match: { createdAt: { $gte: monthStart } } },
        { $group: { _id: null, total: { $sum: "$total" }, count: { $sum: 1 } } },
      ]),
    ]);

    // Sales by day for the last 7 days
    const salesByDay = await Order.aggregate([
      { $match: { createdAt: { $gte: weekStart } } },
      {
        $group: {
          _id: { $dateToString: { format: "%Y-%m-%d", date: "$createdAt" } },
          total: { $sum: "$total" },
          count: { $sum: 1 },
        },
      },
      { $sort: { _id: 1 } },
    ]);

    // Top products by revenue (from orders)
    const topProducts = await Order.aggregate([
      { $match: { createdAt: { $gte: monthStart } } },
      { $unwind: "$items" },
      {
        $group: {
          _id: "$items.productId",
          name: { $first: "$items.name" },
          image: { $first: "$items.image" },
          totalSold: { $sum: "$items.quantity" },
          totalRevenue: { $sum: { $multiply: ["$items.price", "$items.quantity"] } },
        },
      },
      { $sort: { totalRevenue: -1 } },
      { $limit: 5 },
    ]);

    // Live visitors (sessions in last 5 min)
    const fiveMinAgo = new Date(now.getTime() - 5 * 60 * 1000);
    const liveVisitors = await Event.distinct("sessionId", {
      createdAt: { $gte: fiveMinAgo },
    }).then((r) => r.length);

    // Recent activity
    const recentActivity = await Event.find({
      type: { $in: ["add_to_cart", "checkout_started", "order_placed", "product_view"] },
    })
      .sort({ createdAt: -1 })
      .limit(20)
      .lean();

    // Total customers
    const totalCustomers = await Customer.countDocuments();

    // Abandoned carts: sessions that added to cart but never placed an order (last 30 days)
    const cartSessions = await Event.distinct("sessionId", {
      type: "add_to_cart",
      createdAt: { $gte: monthStart },
    });
    const orderSessions = await Event.distinct("sessionId", {
      type: "order_placed",
      createdAt: { $gte: monthStart },
    });
    const orderSessionSet = new Set(orderSessions);
    const abandonedCarts = cartSessions.filter((s: string) => !orderSessionSet.has(s)).length;

    // ─────────────────────────── Extended insights ───────────────────────────
    const TZ = "Asia/Kolkata";
    const ninetyStart = new Date(todayStart);
    ninetyStart.setDate(ninetyStart.getDate() - 90);

    const [
      itemsSoldToday,
      salesByDay30,
      byWeekdayRaw,
      byHourRaw,
      heatmapRaw,
      byDistrict,
      byState,
      byStatusRaw,
      byPaymentRaw,
      aovAgg,
    ] = await Promise.all([
      // How much of each item sold TODAY (units + revenue)
      Order.aggregate([
        { $match: { createdAt: { $gte: todayStart } } },
        { $unwind: "$items" },
        { $group: {
          _id: "$items.productId",
          name: { $first: "$items.name" },
          image: { $first: "$items.image" },
          units: { $sum: "$items.quantity" },
          revenue: { $sum: { $multiply: ["$items.price", "$items.quantity"] } },
        } },
        { $sort: { units: -1 } },
        { $limit: 30 },
      ]),
      // Daily sales, last 30 days (IST)
      Order.aggregate([
        { $match: { createdAt: { $gte: monthStart } } },
        { $group: {
          _id: { $dateToString: { format: "%Y-%m-%d", date: "$createdAt", timezone: TZ } },
          total: { $sum: "$total" },
          count: { $sum: 1 },
        } },
        { $sort: { _id: 1 } },
      ]),
      // Orders by day of week (last 90 days, IST) — 1=Sun … 7=Sat
      Order.aggregate([
        { $match: { createdAt: { $gte: ninetyStart } } },
        { $group: { _id: { $dayOfWeek: { date: "$createdAt", timezone: TZ } }, count: { $sum: 1 }, revenue: { $sum: "$total" } } },
      ]),
      // Orders by hour of day (last 90 days, IST) — 0…23
      Order.aggregate([
        { $match: { createdAt: { $gte: ninetyStart } } },
        { $group: { _id: { $hour: { date: "$createdAt", timezone: TZ } }, count: { $sum: 1 }, revenue: { $sum: "$total" } } },
      ]),
      // Day × hour heatmap (last 90 days, IST)
      Order.aggregate([
        { $match: { createdAt: { $gte: ninetyStart } } },
        { $group: {
          _id: {
            dow: { $dayOfWeek: { date: "$createdAt", timezone: TZ } },
            hour: { $hour: { date: "$createdAt", timezone: TZ } },
          },
          count: { $sum: 1 },
        } },
      ]),
      // Top districts (last 90 days)
      Order.aggregate([
        { $match: { createdAt: { $gte: ninetyStart } } },
        { $group: { _id: { $ifNull: ["$shippingAddress.district", "Unknown"] }, count: { $sum: 1 }, revenue: { $sum: "$total" } } },
        { $sort: { count: -1 } },
        { $limit: 10 },
      ]),
      // Top states (last 90 days)
      Order.aggregate([
        { $match: { createdAt: { $gte: ninetyStart } } },
        { $group: { _id: { $ifNull: ["$shippingAddress.state", "Unknown"] }, count: { $sum: 1 }, revenue: { $sum: "$total" } } },
        { $sort: { count: -1 } },
        { $limit: 8 },
      ]),
      // Status breakdown (all time)
      Order.aggregate([
        { $group: { _id: "$status", count: { $sum: 1 }, revenue: { $sum: "$total" } } },
      ]),
      // Payment method (last 90 days)
      Order.aggregate([
        { $match: { createdAt: { $gte: ninetyStart } } },
        { $group: { _id: "$paymentMethod", count: { $sum: 1 }, revenue: { $sum: "$total" } } },
      ]),
      // Average order value (last 30 days)
      Order.aggregate([
        { $match: { createdAt: { $gte: monthStart } } },
        { $group: { _id: null, avg: { $avg: "$total" } } },
      ]),
    ]);

    // Normalise weekday / hour / heatmap into fixed-length arrays for easy charting.
    const weekdayLabels = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
    const ordersByWeekday = weekdayLabels.map((label, i) => {
      const row = byWeekdayRaw.find((w) => w._id === i + 1);
      return { label, count: row?.count || 0, revenue: row?.revenue || 0 };
    });
    const ordersByHour = Array.from({ length: 24 }, (_, h) => {
      const row = byHourRaw.find((x) => x._id === h);
      return { hour: h, count: row?.count || 0, revenue: row?.revenue || 0 };
    });
    const heatmap = weekdayLabels.map((label, dow) => ({
      label,
      hours: Array.from({ length: 24 }, (_, h) =>
        heatmapRaw.find((x) => x._id.dow === dow + 1 && x._id.hour === h)?.count || 0
      ),
    }));

    // COD vs Prepaid split
    let codCount = 0, codRevenue = 0, prepaidCount = 0, prepaidRevenue = 0;
    for (const p of byPaymentRaw) {
      const isCod = String(p._id || "").toLowerCase().includes("cod");
      if (isCod) { codCount += p.count; codRevenue += p.revenue; }
      else { prepaidCount += p.count; prepaidRevenue += p.revenue; }
    }

    return NextResponse.json({
      funnel: {
        visitors: totalVisitors,
        productViews: productViewers,
        addedToCart,
        checkoutStarted,
        ordersPlaced,
      },
      sales: {
        today: salesToday[0] || { total: 0, count: 0 },
        week: salesWeek[0] || { total: 0, count: 0 },
        month: salesMonth[0] || { total: 0, count: 0 },
      },
      salesByDay,
      topProducts,
      liveVisitors,
      recentActivity,
      totalCustomers,
      abandonedCarts,
      // Extended insights
      itemsSoldToday,
      salesByDay30,
      ordersByWeekday,
      ordersByHour,
      heatmap,
      byDistrict,
      byState,
      byStatus: byStatusRaw,
      payment: {
        cod: { count: codCount, revenue: codRevenue },
        prepaid: { count: prepaidCount, revenue: prepaidRevenue },
      },
      aov: aovAgg[0]?.avg || 0,
    });
  } catch (error) {
    console.error("GET /api/admin/analytics error:", error);
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }
}
