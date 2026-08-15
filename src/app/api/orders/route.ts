import { NextRequest, NextResponse } from "next/server";
import type { PipelineStage } from "mongoose";
import { connectDB } from "@/lib/mongodb";
import Order from "@/models/Order";
import Product from "@/models/Product";
import Customer from "@/models/Customer";
import Settings from "@/models/Settings";
import Coupon from "@/models/Coupon";
import { isAdmin } from "@/lib/auth";

async function sendWhatsAppNotification(order: Record<string, unknown>) {
  try {
    const settings = await Settings.findOne().lean() as Record<string, unknown> | null;
    const whatsappNumber = settings?.whatsappNumber as string;
    if (!whatsappNumber) return;

    const customer = order.customer as Record<string, string>;
    const address = order.shippingAddress as Record<string, string>;
    const items = order.items as Array<Record<string, unknown>>;
    const orderNumber = order.orderNumber as string;
    const total = order.total as number;
    const paymentId = order.paymentId as string || "N/A";

    const itemLines = items
      .map((i) => {
        const variant = [i.selectedColor, i.selectedSize].filter(Boolean).join(" / ");
        return `• ${i.name}${variant ? ` (${variant})` : ""} x${i.quantity} - ₹${((i.price as number) * (i.quantity as number)).toFixed(2)}`;
      })
      .join("\n");

    const message = `🛒 NEW ORDER: ${orderNumber}

Customer: ${[customer.firstName, customer.lastName].filter(Boolean).join(" ")}
Phone: ${customer.phone || "N/A"}${customer.email ? `\nEmail: ${customer.email}` : ""}

Items:
${itemLines}

Total: ₹${total.toFixed(2)}
Payment: ${(() => {
      const method = order.paymentMethod as string;
      const advance = (order.advance as number) || 0;
      if (method === "cod" && advance > 0) {
        return `COD\n  ✅ Advance Paid: ₹${advance.toFixed(2)}\n  💰 Collect on Delivery: ₹${(total - advance).toFixed(2)}`;
      } else if (method === "cod") {
        return `Cash on Delivery · Collect ₹${total.toFixed(2)}`;
      } else {
        return `Prepaid - Online (${paymentId})`;
      }
    })()}

Shipping Address:
${address.address}${address.apartment ? ", " + address.apartment : ""}
${address.city}${address.district ? ", " + address.district : ""}, ${address.state} ${address.zip}`;

    // Send via Telegram Bot if configured
    const telegramToken = process.env.TELEGRAM_BOT_TOKEN;
    const telegramChatId = process.env.TELEGRAM_CHAT_ID;

    if (telegramToken && telegramChatId) {
      const tgRes = await fetch(`https://api.telegram.org/bot${telegramToken}/sendMessage`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          chat_id: telegramChatId,
          text: message,
        }),
      });
      const tgData = await tgRes.json();
      if (!tgData.ok) {
        console.error("Telegram error:", tgData);
      } else {
        console.log("✅ Telegram notification sent");
      }
    } else {
      console.log("⚠️ Telegram not configured - TELEGRAM_BOT_TOKEN:", !!telegramToken, "TELEGRAM_CHAT_ID:", !!telegramChatId);
    }

    // Use WhatsApp Business Cloud API if configured
    const whatsappToken = process.env.WHATSAPP_API_TOKEN;
    const whatsappPhoneId = process.env.WHATSAPP_PHONE_ID;

    if (whatsappToken && whatsappPhoneId) {
      await fetch(`https://graph.facebook.com/v18.0/${whatsappPhoneId}/messages`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${whatsappToken}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          messaging_product: "whatsapp",
          to: whatsappNumber,
          type: "text",
          text: { body: message },
        }),
      });
    }

    console.log(`📱 Order notification:\n${message}`);
  } catch (err) {
    console.error("WhatsApp notification error:", err);
  }
}

function escapeRegex(s: string) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export async function GET(req: NextRequest) {
  try {
    if (!isAdmin(req)) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    await connectDB();
    const { searchParams } = new URL(req.url);
    const status = searchParams.get("status");
    const payment = searchParams.get("payment");
    const search = searchParams.get("search")?.trim();
    const product = searchParams.get("product");
    const dateFrom = searchParams.get("dateFrom");
    const dateTo = searchParams.get("dateTo");
    const sort = searchParams.get("sort") || "newest";
    const pageParam = searchParams.get("page");

    const match: Record<string, unknown> = {};
    if (status && status !== "all") {
      const statuses = status.split(",").filter(Boolean);
      if (statuses.length) match.status = { $in: statuses };
    }
    // "cod" is the only paymentMethod value that ever means cash-on-delivery —
    // everything else (online, cashfree, razorpay, phonepe_reconciled_*, ...) was
    // paid upfront, so "prepaid" is a denylist rather than an per-gateway allowlist.
    if (payment === "prepaid") match.paymentMethod = { $ne: "cod" };
    else if (payment === "cod") match.paymentMethod = "cod";
    if (dateFrom || dateTo) {
      const createdAt: Record<string, Date> = {};
      if (dateFrom) createdAt.$gte = new Date(dateFrom);
      if (dateTo) createdAt.$lte = new Date(dateTo);
      match.createdAt = createdAt;
    }
    if (product) match["items.name"] = product;
    if (search) {
      const re = new RegExp(escapeRegex(search), "i");
      match.$or = [
        { orderNumber: re },
        { "customer.firstName": re },
        { "customer.lastName": re },
        { "customer.email": re },
        { "items.name": re },
      ];
    }

    const pipeline: PipelineStage[] = [{ $match: match }];
    if (sort === "product") {
      pipeline.push({ $addFields: { _firstItemName: { $ifNull: [{ $arrayElemAt: ["$items.name", 0] }, ""] } } });
      pipeline.push({ $sort: { _firstItemName: 1 } });
    } else {
      const sortStageMap: Record<string, Record<string, 1 | -1>> = {
        newest: { createdAt: -1 },
        oldest: { createdAt: 1 },
        recentlyUpdated: { updatedAt: -1 },
        highest: { total: -1 },
        lowest: { total: 1 },
      };
      pipeline.push({ $sort: sortStageMap[sort] || sortStageMap.newest });
    }

    // Pagination is opt-in via `page` — omitting it (used by bulk export/barcode
    // actions that need every matching order, not just one page) returns everything.
    if (pageParam !== null) {
      const page = Math.max(1, parseInt(pageParam, 10) || 1);
      const limit = Math.min(200, Math.max(1, parseInt(searchParams.get("limit") || "50", 10) || 50));
      pipeline.push({
        $facet: {
          data: [{ $skip: (page - 1) * limit }, { $limit: limit }, { $project: { statusHistory: 0, _firstItemName: 0 } }],
          totalCount: [{ $count: "count" }],
        },
      });
      const [result] = await Order.aggregate(pipeline);
      return NextResponse.json({
        orders: result?.data || [],
        total: result?.totalCount?.[0]?.count || 0,
      });
    }

    pipeline.push({ $project: { statusHistory: 0, _firstItemName: 0 } });
    const orders = await Order.aggregate(pipeline);
    return NextResponse.json(orders);
  } catch (error) {
    console.error("GET /api/orders error:", error);
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    await connectDB();
    const body = await req.json();
    const orderNumber = `VX-${Date.now().toString(36).toUpperCase()}`;
    const order = await Order.create({
      ...body,
      orderNumber,
      statusHistory: [{ status: "pending", timestamp: new Date(), note: "Order placed" }],
    });

    // Increment coupon redemption count (best-effort; usage limit enforced at validation).
    if (body.couponCode) {
      try {
        await Coupon.updateOne(
          { code: String(body.couponCode).toUpperCase().trim() },
          { $inc: { usedCount: 1 } }
        );
      } catch (couponErr) {
        console.error("Coupon usage increment error:", couponErr);
      }
    }

    // Deduct inventory for each line item
    if (body.items && Array.isArray(body.items)) {
      for (const item of body.items) {
        const productId = item.productId || item.product?.id || item.product?._id;
        if (!productId) continue;
        const qty = item.quantity || 1;

        // Inventory is unlimited by design here — quantity is left to run negative
        // and acts as a running "units sold" counter rather than a stock level.
        // Nothing blocks a sale on it.
        if (item.variantId) {
          await Product.updateOne(
            { _id: productId, "variants._id": item.variantId },
            { $inc: { "variants.$.quantity": -qty } }
          );
        } else {
          await Product.updateOne(
            { _id: productId },
            { $inc: { quantity: -qty } }
          );
        }
      }
    }

    // Create or update customer record (use phone as primary key, fallback to email)
    const custPhone = (body.customer?.phone || "").replace(/\D/g, "").slice(-10);
    const custEmail = (body.customer?.email || "").toLowerCase().trim();
    if (custPhone || custEmail) {
      try {
        // Find by phone first, then email
        const existing = custPhone
          ? await Customer.findOne({ phone: { $regex: custPhone } })
          : custEmail
          ? await Customer.findOne({ email: custEmail })
          : null;

        if (existing) {
          await Customer.updateOne(
            { _id: existing._id },
            {
              $inc: { totalOrders: 1, totalSpent: body.total || 0 },
              $set: {
                firstName: body.customer.firstName || existing.firstName,
                lastName: body.customer.lastName || existing.lastName,
                phone: body.customer.phone || existing.phone,
                email: custEmail || existing.email,
                lastOrderDate: new Date(),
                status: "active",
              },
            }
          );
        } else {
          await Customer.create({
            // Left undefined rather than "" when absent: the unique index on email
            // treats every empty string as the same value, so a second customer
            // without an email collided and the record was silently dropped.
            email: custEmail || undefined,
            firstName: body.customer.firstName || "",
            lastName: body.customer.lastName || "",
            phone: body.customer.phone || "",
            totalOrders: 1,
            totalSpent: body.total || 0,
            lastOrderDate: new Date(),
            status: "active",
            addresses: body.shippingAddress ? [{
              address: body.shippingAddress.address || "",
              city: body.shippingAddress.city || "",
              state: body.shippingAddress.state || "",
              zip: body.shippingAddress.zip || "",
              country: "IN",
              isDefault: true,
            }] : [],
          });
        }
      } catch (custErr) {
        console.error("Customer upsert error:", custErr);
      }
    }

    // Send WhatsApp notification (non-blocking)
    sendWhatsAppNotification(order.toObject()).catch(() => {});

    return NextResponse.json(order, { status: 201 });
  } catch (error) {
    console.error("POST /api/orders error:", error);
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  try {
    if (!isAdmin(req)) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    await connectDB();
    const { ids } = await req.json();
    if (!ids || !Array.isArray(ids) || ids.length === 0) {
      return NextResponse.json({ error: "ids required" }, { status: 400 });
    }
    await Order.deleteMany({ _id: { $in: ids } });
    return NextResponse.json({ success: true, deleted: ids.length });
  } catch (error) {
    console.error("DELETE /api/orders error:", error);
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }
}
