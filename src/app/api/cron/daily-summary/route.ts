import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/mongodb";
import Order from "@/models/Order";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  // Verify cron secret to prevent unauthorized triggers
  const authHeader = req.headers.get("authorization");
  const cronSecret = process.env.CRON_SECRET;
  if (cronSecret && authHeader !== `Bearer ${cronSecret}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    await connectDB();

    // Get completed day's orders (yesterday in IST timezone - UTC+5:30)
    const now = new Date();
    const istOffset = 5.5 * 60 * 60 * 1000;
    const istNow = new Date(now.getTime() + istOffset);
    
    // Yesterday start (00:00:00 IST)
    const startOfCompletedDay = new Date(istNow);
    startOfCompletedDay.setDate(startOfCompletedDay.getDate() - 1);
    startOfCompletedDay.setHours(0, 0, 0, 0);
    const startUTC = new Date(startOfCompletedDay.getTime() - istOffset);

    // Yesterday end (23:59:59 IST)
    const endOfCompletedDay = new Date(startOfCompletedDay);
    endOfCompletedDay.setHours(23, 59, 59, 999);
    const endUTC = new Date(endOfCompletedDay.getTime() - istOffset);

    // Optional: override to test with different days
    const testYesterday = req.nextUrl.searchParams.get("testYesterday") === "true";
    if (testYesterday) {
      startUTC.setDate(startUTC.getDate() - 1);
      endUTC.setDate(endUTC.getDate() - 1);
      startOfCompletedDay.setDate(startOfCompletedDay.getDate() - 1);
    }

    const todayOrders = await Order.find({
      createdAt: { $gte: startUTC, $lte: endUTC },
      status: { $nin: ["cancelled"] },
    }).lean();

    if (todayOrders.length === 0) {
      const message = `📊 *Daily Summary — ${startOfCompletedDay.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}*\n\nNo orders today.`;
      await sendTelegram(message);
      return NextResponse.json({ sent: true, orders: 0 });
    }

    // Count COD vs Prepaid
    let codCount = 0;
    let prepaidCount = 0;
    let totalRevenue = 0;

    // Track products sold
    const productMap = new Map<string, { name: string; variants: Map<string, number> }>();

    for (const order of todayOrders) {
      const o = order as Record<string, unknown>;
      const method = o.paymentMethod as string;
      const total = (o.total as number) || 0;
      totalRevenue += total;

      if (method === "cod") codCount++;
      else prepaidCount++;

      const items = (o.items as Array<Record<string, unknown>>) || [];
      for (const item of items) {
        const name = (item.name as string) || "Unknown";
        const qty = (item.quantity as number) || 1;
        const color = item.selectedColor as string;
        const size = item.selectedSize as string;
        const variant = [color, size].filter(Boolean).join("/") || "Default";

        if (!productMap.has(name)) {
          productMap.set(name, { name, variants: new Map() });
        }
        const product = productMap.get(name)!;
        product.variants.set(variant, (product.variants.get(variant) || 0) + qty);
      }
    }

    // Build product details
    const productLines: string[] = [];
    for (const [, product] of productMap) {
      const totalQty = Array.from(product.variants.values()).reduce((a, b) => a + b, 0);
      const variantDetails = Array.from(product.variants.entries())
        .map(([v, q]) => `  └ ${v}: ${q}`)
        .join("\n");
      productLines.push(`📦 *${product.name}* — ${totalQty} sold\n${variantDetails}`);
    }

    const dateStr = startOfCompletedDay.toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short", year: "numeric" });

    const message = `📊 *Daily Summary — ${dateStr}*

🛒 *Total Orders:* ${todayOrders.length}
💰 *Revenue:* ₹${totalRevenue.toFixed(0)}

💳 Prepaid: ${prepaidCount}
🏷️ COD: ${codCount}

━━━━━━━━━━━━━━━━━━
*Products Sold:*
${productLines.join("\n\n")}`;

    await sendTelegram(message);

    return NextResponse.json({
      sent: true,
      orders: todayOrders.length,
      revenue: totalRevenue,
      cod: codCount,
      prepaid: prepaidCount,
    });
  } catch (error) {
    console.error("Daily summary error:", error);
    return NextResponse.json({ error: "Failed" }, { status: 500 });
  }
}

async function sendTelegram(text: string) {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  const chatId = process.env.TELEGRAM_CHAT_ID;
  if (!token || !chatId) return;

  await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      chat_id: chatId,
      text,
      parse_mode: "Markdown",
    }),
  });
}
