import { NextRequest, NextResponse } from "next/server";
import { signToken } from "@/lib/auth";

export async function POST(req: NextRequest) {
  try {
    const { username, password } = await req.json();

    // Owner credentials (ADMIN_PASSWORD kept for backward compatibility)
    const ownerUsername = process.env.OWNER_USERNAME || "owner";
    const ownerPassword = process.env.OWNER_PASSWORD || process.env.ADMIN_PASSWORD || "admin123";
    // Worker credentials
    const workerUsername = process.env.WORKER_USERNAME || "worker";
    const workerPassword = process.env.WORKER_PASSWORD || "worker123";

    const uname = (username || "").trim();

    let role: "owner" | "worker" | null = null;
    if (uname === ownerUsername && password === ownerPassword) {
      role = "owner";
    } else if (uname === workerUsername && password === workerPassword) {
      role = "worker";
    }

    if (!role) {
      return NextResponse.json({ error: "Invalid username or password" }, { status: 401 });
    }

    const token = signToken({ role });

    const response = NextResponse.json({ success: true, token, role });
    response.cookies.set("admin_token", token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "strict",
      maxAge: 86400,
      path: "/",
    });

    return response;
  } catch {
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }
}
