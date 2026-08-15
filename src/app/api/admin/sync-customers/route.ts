import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/mongodb";
import Order from "@/models/Order";
import Customer from "@/models/Customer";
import { isAdmin } from "@/lib/auth";

// POST: Backfill customer records from all existing orders
export async function POST(req: NextRequest) {
  try {
    if (!isAdmin(req)) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    await connectDB();

    const orders = await Order.find({
      status: { $nin: ["cancelled"] },
    })
      .select("customer shippingAddress total createdAt")
      .lean();

    // Group orders by phone (last 10 digits)
    const customerMap = new Map<
      string,
      {
        phone: string;
        email: string;
        firstName: string;
        lastName: string;
        totalOrders: number;
        totalSpent: number;
        lastOrderDate: Date;
        address?: { address: string; city: string; state: string; zip: string };
      }
    >();

    for (const order of orders) {
      const o = order as Record<string, unknown>;
      const cust = o.customer as { phone?: string; email?: string; firstName?: string; lastName?: string } | undefined;
      if (!cust) continue;

      const rawPhone = (cust.phone || "").replace(/\D/g, "").slice(-10);
      const key = rawPhone || (cust.email || "").toLowerCase().trim();
      if (!key || key.length < 5) continue;

      const existing = customerMap.get(key);
      const orderTotal = (o.total as number) || 0;
      const orderDate = new Date(o.createdAt as string);
      const addr = o.shippingAddress as { address?: string; city?: string; state?: string; zip?: string } | undefined;

      if (existing) {
        existing.totalOrders += 1;
        existing.totalSpent += orderTotal;
        if (orderDate > existing.lastOrderDate) {
          existing.lastOrderDate = orderDate;
          existing.firstName = cust.firstName || existing.firstName;
          existing.lastName = cust.lastName || existing.lastName;
        }
      } else {
        customerMap.set(key, {
          phone: cust.phone || "",
          email: (cust.email || "").toLowerCase().trim(),
          firstName: cust.firstName || "",
          lastName: cust.lastName || "",
          totalOrders: 1,
          totalSpent: orderTotal,
          lastOrderDate: orderDate,
          address: addr ? {
            address: addr.address || "",
            city: addr.city || "",
            state: addr.state || "",
            zip: addr.zip || "",
          } : undefined,
        });
      }
    }

    // Clear existing customer records and recreate from order data
    await Customer.deleteMany({});

    const customerDocs = Array.from(customerMap.values()).map((c) => ({
      email: c.email,
      firstName: c.firstName,
      lastName: c.lastName,
      phone: c.phone,
      totalOrders: c.totalOrders,
      totalSpent: c.totalSpent,
      lastOrderDate: c.lastOrderDate,
      status: "active",
      addresses: c.address
        ? [{ address: c.address.address, city: c.address.city, state: c.address.state, zip: c.address.zip, country: "IN", isDefault: true }]
        : [],
    }));

    if (customerDocs.length > 0) {
      await Customer.insertMany(customerDocs);
    }

    return NextResponse.json({
      success: true,
      totalOrders: orders.length,
      customersCreated: customerDocs.length,
    });
  } catch (error) {
    console.error("POST /api/admin/sync-customers error:", error);
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }
}
