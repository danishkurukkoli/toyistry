import { NextRequest, NextResponse } from "next/server";
import { isOwner } from "@/lib/auth";

/**
 * Daily Meta (Facebook/Instagram) Ads performance — CPM and CPP (cost per purchase).
 *
 * Requires META_ACCESS_TOKEN (System User token with ads_read) and META_AD_ACCOUNT_ID
 * (format: act_XXXXXXXXXX) in the environment. If either is missing, returns
 * { configured: false } so the UI can show setup instructions instead of an error.
 *
 * CPP is Meta's own attributed cost-per-purchase (cost_per_action_type for the
 * "purchase" action) — i.e. what Meta itself credits to the ads via your Pixel,
 * not a store-order divide that would conflate organic/WhatsApp orders with ad spend.
 */

const GRAPH_VERSION = "v21.0";
const PURCHASE_ACTION_TYPES = ["omni_purchase", "purchase", "offsite_conversion.fb_pixel_purchase"];

interface DailyRow {
  date: string;
  spend: number;
  impressions: number;
  cpm: number;
  purchases: number;
  cpp: number | null;
}

// Simple in-memory TTL cache — one Meta Graph API call per (days) window per 15 min,
// regardless of how many times the admin reloads the Analytics page.
const cache = new Map<string, { at: number; data: DailyRow[] }>();
const CACHE_TTL_MS = 15 * 60 * 1000;

function pickAction(list: { action_type: string; value: string }[] | undefined, types: string[]): number | null {
  if (!list) return null;
  for (const t of types) {
    const hit = list.find((a) => a.action_type === t);
    if (hit) return parseFloat(hit.value);
  }
  return null;
}

export async function GET(req: NextRequest) {
  try {
    if (!isOwner(req)) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const token = process.env.META_ACCESS_TOKEN;
    const adAccountId = process.env.META_AD_ACCOUNT_ID;
    if (!token || !adAccountId) {
      return NextResponse.json({ configured: false });
    }

    const days = Math.min(90, Math.max(1, Number(req.nextUrl.searchParams.get("days")) || 30));

    const cacheKey = `${adAccountId}:${days}`;
    const cached = cache.get(cacheKey);
    if (cached && Date.now() - cached.at < CACHE_TTL_MS) {
      return NextResponse.json({ configured: true, days: cached.data, cached: true });
    }

    const until = new Date();
    const since = new Date(until);
    since.setDate(since.getDate() - (days - 1));
    const fmt = (d: Date) => d.toISOString().slice(0, 10);

    const accountPath = adAccountId.startsWith("act_") ? adAccountId : `act_${adAccountId}`;
    const url = new URL(`https://graph.facebook.com/${GRAPH_VERSION}/${accountPath}/insights`);
    url.searchParams.set("level", "account");
    url.searchParams.set("time_increment", "1");
    url.searchParams.set("time_range", JSON.stringify({ since: fmt(since), until: fmt(until) }));
    url.searchParams.set("fields", "spend,impressions,cpm,actions,cost_per_action_type");
    url.searchParams.set("limit", "100");
    url.searchParams.set("access_token", token);

    const res = await fetch(url.toString());
    const json = await res.json();

    if (!res.ok || json.error) {
      console.error("Meta Ads API error:", json.error || json);
      return NextResponse.json(
        { configured: true, error: json.error?.message || "Failed to fetch Meta Ads data. Check your access token and ad account ID." },
        { status: 502 }
      );
    }

    const rows: DailyRow[] = (json.data || []).map((d: Record<string, unknown>) => {
      const spend = parseFloat((d.spend as string) || "0");
      const impressions = parseInt((d.impressions as string) || "0", 10);
      const cpm = parseFloat((d.cpm as string) || "0");
      const purchases = pickAction(d.actions as { action_type: string; value: string }[], PURCHASE_ACTION_TYPES) || 0;
      const cpp = pickAction(d.cost_per_action_type as { action_type: string; value: string }[], PURCHASE_ACTION_TYPES);
      return { date: d.date_start as string, spend, impressions, cpm, purchases, cpp };
    }).sort((a: DailyRow, b: DailyRow) => a.date.localeCompare(b.date));

    cache.set(cacheKey, { at: Date.now(), data: rows });

    return NextResponse.json({ configured: true, days: rows, cached: false });
  } catch (error) {
    console.error("GET /api/admin/meta-ads error:", error);
    return NextResponse.json({ configured: true, error: "Server error fetching Meta Ads data." }, { status: 500 });
  }
}
