/**
 * Copy the Toyistry database from the old cluster to the new one.
 *
 *   OLD_MONGODB_URI  (in .env.local)  where the data is now
 *   MONGODB_URI      (in .env.local)  where it should go — the new cluster
 *
 * Copies every collection with its documents and indexes, then adds the
 * 90-day TTL index on `events`. It never writes to the old database.
 *
 * Refuses to overwrite: if a collection on the new cluster already has data it
 * stops, unless you pass --force (which replaces those collections).
 *
 * Run: npm run migrate-db
 */
import mongoose from "mongoose";
import fs from "fs";

const FORCE = process.argv.includes("--force");
const EVENT_TTL_SECONDS = 90 * 24 * 60 * 60; // keep in sync with src/models/Event.ts

const env = Object.fromEntries(
  fs.readFileSync(".env.local", "utf8").split("\n")
    .filter((l) => l.includes("=") && !l.trim().startsWith("#"))
    .map((l) => { const i = l.indexOf("="); return [l.slice(0, i).trim(), l.slice(i + 1).trim()]; })
);

const SOURCE = env.OLD_MONGODB_URI;
const TARGET = env.MONGODB_URI;
const mask = (u) => u.replace(/:\/\/[^:]+:[^@]+@/, "://<user>:<password>@");
const dbName = (u) => (u.match(/mongodb\.net\/([^?]+)/) || [])[1] || "";
const host = (u) => (u.match(/@([^/?]+)/) || [])[1] || "";

function fail(msg) { console.error(`\n✗ ${msg}\n`); process.exit(1); }

if (!SOURCE) fail("OLD_MONGODB_URI is missing from .env.local.");
if (!TARGET) fail("MONGODB_URI is missing from .env.local.");
if (TARGET.includes("<db_password>") || TARGET.includes("<password>"))
  fail("MONGODB_URI still contains the <db_password> placeholder — replace it with your real password.");
if (host(SOURCE) === host(TARGET))
  fail(`MONGODB_URI still points at the old cluster (${host(SOURCE)}).\n  Paste the new cluster's connection string into MONGODB_URI first.`);
if (!dbName(TARGET))
  fail("MONGODB_URI has no database name, so data would land in a database called \"test\".\n  Add /toyistry after .mongodb.net — e.g.  ...mongodb.net/toyistry?retryWrites=true...");

console.log("from:", mask(SOURCE));
console.log("to:  ", mask(TARGET));

async function connect(uri, label) {
  try {
    return await mongoose.createConnection(uri, { serverSelectionTimeoutMS: 15000 }).asPromise();
  } catch (e) {
    const m = String(e.message);
    if (/bad auth|authentication failed/i.test(m))
      fail(`${label}: wrong username or password.\n  If the password has @ : / ? # % in it, URL-encode those characters.`);
    if (/ENOTFOUND|querySrv/i.test(m))
      fail(`${label}: cluster address not found — check the hostname in the connection string.`);
    if (/Server selection timed out|whitelist|not authorized|IP/i.test(m))
      fail(`${label}: could not reach the cluster.\n  In Atlas → Network Access, add your IP (or 0.0.0.0/0).`);
    fail(`${label}: ${m}`);
  }
}

const src = await connect(SOURCE, "Old cluster");
const dst = await connect(TARGET, "New cluster");
console.log(`\nconnected  ${src.db.databaseName} → ${dst.db.databaseName}\n`);

const collections = (await src.db.listCollections({ type: "collection" }).toArray())
  .map((c) => c.name).filter((n) => !n.startsWith("system."));

// Check every target collection before writing anything, so a refusal never
// leaves a half-copied database behind.
const occupied = [];
for (const name of collections) {
  const n = await dst.db.collection(name).estimatedDocumentCount();
  if (n > 0) occupied.push(`${name} (${n} docs)`);
}
if (occupied.length && !FORCE) {
  fail(`The new database already has data in: ${occupied.join(", ")}.\n  Nothing was copied. Re-run with --force to replace those collections:\n    npm run migrate-db -- --force`);
}

let totalDocs = 0;
const report = [];
for (const name of collections) {
  const from = src.db.collection(name);
  const to = dst.db.collection(name);
  if (FORCE) await to.drop().catch(() => {});

  let copied = 0, batch = [];
  for await (const doc of from.find({})) {
    batch.push(doc);
    if (batch.length === 1000) { await to.insertMany(batch, { ordered: false }); copied += batch.length; batch = []; }
  }
  if (batch.length) { await to.insertMany(batch, { ordered: false }); copied += batch.length; }

  // Recreate indexes (unique slugs etc.). Skip _id, and skip the old plain
  // createdAt index on events — the TTL index below replaces it.
  for (const ix of await from.indexes()) {
    if (ix.name === "_id_") continue;
    if (name === "events" && JSON.stringify(ix.key) === '{"createdAt":-1}') continue;
    const { key, name: ixName, v, ns, ...opts } = ix;
    await to.createIndex(key, { name: ixName, ...opts }).catch((e) =>
      console.warn(`  ! index ${ixName} on ${name}: ${e.message}`));
  }

  const check = await to.countDocuments();
  const ok = check === copied;
  report.push([name, copied, ok]);
  totalDocs += copied;
  console.log(`${ok ? "✓" : "✗"} ${name.padEnd(22)} ${String(copied).padStart(6)} docs`);
}

// Auto-expire tracking events after 90 days.
await dst.db.collection("events").createIndex(
  { createdAt: 1 }, { expireAfterSeconds: EVENT_TTL_SECONDS, name: "createdAt_ttl" }
).catch((e) => console.warn(`  ! TTL index on events: ${e.message}`));
console.log("✓ events: auto-delete after 90 days");

await src.close(); await dst.close();

if (report.some(([, , ok]) => !ok)) fail("Some collections did not verify — see ✗ above. Re-run with --force.");
console.log(`\nDone. ${collections.length} collections, ${totalDocs} documents copied and verified.`);
console.log("The old database was only read, never changed.\n");
