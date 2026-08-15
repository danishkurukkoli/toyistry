/**
 * Repairs the customers collection.
 *
 * Problem: `customers.email_1` is a plain unique index. Checkout never collects an
 * email, so every customer was written with email "" — the second one onwards hit
 * E11000 and was silently swallowed by the try/catch in POST /api/orders. Result:
 * 2 customer records against 8,600+ orders.
 *
 * This script:
 *   1. replaces email_1 with a PARTIAL unique index that only applies to real
 *      addresses, so any number of email-less customers can coexist;
 *   2. backfills customer records from existing orders, keyed on the last 10
 *      digits of the phone number, aggregating totalOrders / totalSpent /
 *      lastOrderDate and taking the most recent address.
 *
 * Safe to re-run. Pass --apply to write; runs as a dry run otherwise.
 *
 *   node scripts/fix-customer-index.mjs           # dry run
 *   node scripts/fix-customer-index.mjs --apply   # execute
 */
import mongoose from "mongoose";
import { readFileSync } from "node:fs";

const APPLY = process.argv.includes("--apply");

function loadUri() {
  if (process.env.MONGODB_URI) return process.env.MONGODB_URI;
  const env = readFileSync(new URL("../.env.local", import.meta.url), "utf8");
  const line = env.split("\n").find((l) => l.startsWith("MONGODB_URI="));
  if (!line) throw new Error("MONGODB_URI not found in .env.local");
  return line.slice("MONGODB_URI=".length).trim();
}

const phone10 = (p) => String(p || "").replace(/\D/g, "").slice(-10);

async function main() {
  await mongoose.connect(loadUri());
  const db = mongoose.connection.db;
  const customers = db.collection("customers");
  const orders = db.collection("orders");

  console.log(APPLY ? "MODE: APPLY (writing)" : "MODE: DRY RUN (no writes)");

  // ---- 1. Index ----
  const idx = await customers.indexes();
  const bad = idx.find((i) => i.name === "email_1" && i.unique && !i.partialFilterExpression);
  console.log("\n[1] Index");
  console.log("    current:", idx.map((i) => i.name).join(", "));
  if (bad) {
    console.log("    -> email_1 is unique but NOT partial; this is what drops customers.");
    if (APPLY) {
      await customers.dropIndex("email_1");
      await customers.createIndex(
        { email: 1 },
        {
          unique: true,
          name: "email_1",
          partialFilterExpression: { email: { $type: "string", $gt: "" } },
        }
      );
      console.log("    -> replaced with partial unique index (applies only to non-empty emails).");
    }
  } else {
    console.log("    -> already fine, nothing to do.");
  }

  // Drop the "" emails that are currently blocking each other.
  const blanks = await customers.countDocuments({ email: "" });
  if (blanks > 0) {
    console.log(`    -> ${blanks} customer(s) have email:""; unsetting so they don't collide.`);
    if (APPLY) await customers.updateMany({ email: "" }, { $unset: { email: "" } });
  }

  // ---- 2. Backfill ----
  console.log("\n[2] Backfill from orders");
  const cursor = orders.find({}, { projection: { customer: 1, shippingAddress: 1, total: 1, createdAt: 1 } });
  const byPhone = new Map();
  let skipped = 0;

  for await (const o of cursor) {
    const key = phone10(o.customer?.phone);
    if (key.length !== 10) { skipped++; continue; }
    const created = o.createdAt ? new Date(o.createdAt) : new Date(0);
    const rec = byPhone.get(key) || {
      phone: o.customer?.phone || key,
      firstName: "", lastName: "", email: "",
      totalOrders: 0, totalSpent: 0,
      lastOrderDate: new Date(0), address: null,
    };
    rec.totalOrders += 1;
    rec.totalSpent += Number(o.total) || 0;
    if (created > rec.lastOrderDate) {
      rec.lastOrderDate = created;
      rec.firstName = o.customer?.firstName || rec.firstName;
      rec.lastName = o.customer?.lastName || rec.lastName;
      rec.email = (o.customer?.email || rec.email || "").toLowerCase().trim();
      rec.phone = o.customer?.phone || rec.phone;
      if (o.shippingAddress) rec.address = o.shippingAddress;
    }
    byPhone.set(key, rec);
  }

  console.log(`    orders scanned -> ${byPhone.size} distinct customers (${skipped} skipped: no valid phone)`);
  console.log(`    customers collection currently holds: ${await customers.countDocuments()}`);

  if (!APPLY) {
    const sample = [...byPhone.values()].slice(0, 3).map((r) => ({
      name: [r.firstName, r.lastName].filter(Boolean).join(" ") || "(no name)",
      orders: r.totalOrders, spent: r.totalSpent,
    }));
    console.log("    sample of what would be written:", JSON.stringify(sample));
    console.log("\nDry run complete. Re-run with --apply to write.");
    await mongoose.disconnect();
    return;
  }

  const ops = [];
  for (const [key, r] of byPhone) {
    const set = {
      firstName: r.firstName || "Customer",
      lastName: r.lastName || "",
      phone: r.phone,
      totalOrders: r.totalOrders,
      totalSpent: r.totalSpent,
      lastOrderDate: r.lastOrderDate,
      status: "active",
    };
    if (r.email) set.email = r.email;
    if (r.address) {
      set.addresses = [{
        address: r.address.address || "",
        city: r.address.city || "",
        state: r.address.state || "",
        zip: r.address.zip || "",
        country: "IN",
        isDefault: true,
      }];
    }
    ops.push({
      updateOne: {
        filter: { phone: { $regex: `${key}$` } },
        update: { $set: set, $setOnInsert: { tags: [] } },
        upsert: true,
      },
    });
  }

  let written = 0;
  for (let i = 0; i < ops.length; i += 500) {
    const chunk = ops.slice(i, i + 500);
    const res = await customers.bulkWrite(chunk, { ordered: false });
    written += (res.upsertedCount || 0) + (res.modifiedCount || 0);
    process.stdout.write(`    written ${Math.min(i + 500, ops.length)}/${ops.length}\r`);
  }

  console.log(`\n    done. customers collection now holds: ${await customers.countDocuments()}`);
  await mongoose.disconnect();
}

main().catch((e) => { console.error(e); process.exit(1); });
