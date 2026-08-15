import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/mongodb";
import Order from "@/models/Order";

export async function POST(req: NextRequest) {
  try {
    await connectDB();
    const { orderId, phone } = await req.json();

    if (!orderId || !phone) {
      return NextResponse.json({ error: "Order ID and phone number are required" }, { status: 400 });
    }

    const cleanPhone = phone.replace(/[\s\-\+]/g, "");

    const order = await Order.findById(orderId);
    if (!order) {
      return NextResponse.json({ error: "Order not found" }, { status: 404 });
    }

    // Verify phone matches
    const orderPhone = (order.customer?.phone || "").replace(/[\s\-\+]/g, "");
    if (!orderPhone.includes(cleanPhone.slice(-10)) && !cleanPhone.includes(orderPhone.slice(-10))) {
      return NextResponse.json({ error: "Phone number does not match this order" }, { status: 403 });
    }

    // Only allow cancellation for pending or processing orders
    if (!["pending", "processing"].includes(order.status)) {
      return NextResponse.json(
        { error: `Cannot cancel order with status "${order.status}". Only pending or processing orders can be cancelled.` },
        { status: 400 }
      );
    }

    order.status = "cancelled";
    order.statusHistory = order.statusHistory || [];
    order.statusHistory.push({
      status: "cancelled",
      timestamp: new Date(),
      note: "Cancelled by customer",
    });

    await order.save();

    return NextResponse.json({ success: true, message: "Order cancelled successfully" });
  } catch (error) {
    console.error("POST /api/orders/cancel error:", error);
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }
}
