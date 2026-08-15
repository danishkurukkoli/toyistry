import { NextRequest, NextResponse } from "next/server";
import { getRole } from "@/lib/auth";

export async function GET(req: NextRequest) {
  const role = getRole(req);
  if (!role) {
    return NextResponse.json({ authenticated: false }, { status: 401 });
  }
  return NextResponse.json({ authenticated: true, role });
}
