import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/mongodb";
import Order from "@/models/Order";

export async function POST(req: NextRequest) {
  try {
    await connectDB();
    const { orderId, phone, shippingAddress } = await req.json();

    if (!orderId || !phone || !shippingAddress) {
      return NextResponse.json({ error: "Order ID, phone, and address are required" }, { status: 400 });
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

    // Only allow address edit for pending orders
    if (order.status !== "pending") {
      return NextResponse.json(
        { error: "Address can only be changed while the order is pending." },
        { status: 400 }
      );
    }

    // Update address
    order.shippingAddress = {
      address: shippingAddress.address || order.shippingAddress.address,
      apartment: shippingAddress.apartment ?? order.shippingAddress.apartment,
      city: shippingAddress.city || order.shippingAddress.city,
      district: shippingAddress.district ?? order.shippingAddress.district,
      state: shippingAddress.state || order.shippingAddress.state,
      zip: shippingAddress.zip || order.shippingAddress.zip,
    };

    order.statusHistory = order.statusHistory || [];
    order.statusHistory.push({
      status: "pending",
      timestamp: new Date(),
      note: "Shipping address updated by customer",
    });

    await order.save();

    return NextResponse.json({ success: true, shippingAddress: order.shippingAddress });
  } catch (error) {
    console.error("POST /api/orders/update-address error:", error);
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }
}
