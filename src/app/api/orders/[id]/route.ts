import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/mongodb";
import Order from "@/models/Order";
import { isAdmin } from "@/lib/auth";

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    if (!isAdmin(req)) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    await connectDB();
    const { id } = await params;
    const order = await Order.findById(id).lean();
    if (!order) {
      return NextResponse.json({ error: "Order not found" }, { status: 404 });
    }
    return NextResponse.json(order);
  } catch (error) {
    console.error("GET /api/orders/[id] error:", error);
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }
}

export async function PUT(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    if (!isAdmin(req)) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    await connectDB();
    const { id } = await params;
    const body = await req.json();

    // If status changed, push to statusHistory
    if (body.status) {
      const existing = await Order.findById(id).lean();
      if (existing && (existing as Record<string, unknown>).status !== body.status) {
        const statusNote: Record<string, string> = {
          processing: "Order is being processed",
          shipped: "Order has been shipped",
          delivered: "Order delivered successfully",
          cancelled: "Order has been cancelled",
        };
        body.$push = {
          statusHistory: {
            status: body.status,
            timestamp: new Date(),
            note: statusNote[body.status] || `Status changed to ${body.status}`,
          },
        };
      }
    }

    const order = await Order.findByIdAndUpdate(id, body, { new: true }).lean();
    if (!order) {
      return NextResponse.json({ error: "Order not found" }, { status: 404 });
    }
    return NextResponse.json(order);
  } catch (error) {
    console.error("PUT /api/orders/[id] error:", error);
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }
}
