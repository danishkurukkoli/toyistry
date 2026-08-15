import { NextRequest, NextResponse } from "next/server";

// In-memory OTP store (cleared on restart, which is fine for verification)
const otpStore = new Map<string, { otp: string; expiresAt: number; attempts: number }>();

// Clean expired OTPs periodically
function cleanExpired() {
  const now = Date.now();
  for (const [key, val] of otpStore.entries()) {
    if (val.expiresAt < now) otpStore.delete(key);
  }
}

// Generate 4-digit OTP
function generateOTP(): string {
  return Math.floor(1000 + Math.random() * 9000).toString();
}

// Send OTP via WhatsApp Cloud API if configured, otherwise log it
async function sendOTP(phone: string, otp: string) {
  const cleanPhone = phone.replace(/[\s\-\+]/g, "");
  const waPhone = cleanPhone.startsWith("91") ? cleanPhone : `91${cleanPhone}`;

  const whatsappToken = process.env.WHATSAPP_API_TOKEN;
  const whatsappPhoneId = process.env.WHATSAPP_PHONE_ID;

  if (!whatsappToken || !whatsappPhoneId) {
    console.error("❌ WhatsApp API not configured. Set WHATSAPP_API_TOKEN and WHATSAPP_PHONE_ID env vars.");
    return false;
  }

  try {
    const res = await fetch(`https://graph.facebook.com/v18.0/${whatsappPhoneId}/messages`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${whatsappToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        messaging_product: "whatsapp",
        to: waPhone,
        type: "text",
        text: { body: `Your Toyistry verification code is: ${otp}\n\nThis code expires in 5 minutes. Do not share it with anyone.` },
      }),
    });
    if (res.ok) {
      console.log(`✅ OTP sent via WhatsApp to ${waPhone}`);
      return true;
    }
    const errData = await res.json();
    console.error("WhatsApp OTP error:", errData);
    return false;
  } catch (err) {
    console.error("WhatsApp OTP send error:", err);
    return false;
  }
}

// POST: Send OTP
export async function POST(req: NextRequest) {
  try {
    const { phone } = await req.json();

    if (!phone || phone.replace(/\D/g, "").length < 10) {
      return NextResponse.json({ error: "Valid phone number is required" }, { status: 400 });
    }

    const cleanPhone = phone.replace(/\D/g, "").slice(-10);
    cleanExpired();

    // Rate limit: max 3 OTPs per number in 10 minutes
    const existing = otpStore.get(cleanPhone);
    if (existing && existing.attempts >= 3 && existing.expiresAt > Date.now()) {
      return NextResponse.json({ error: "Too many attempts. Please wait 5 minutes." }, { status: 429 });
    }

    const otp = generateOTP();
    otpStore.set(cleanPhone, {
      otp,
      expiresAt: Date.now() + 5 * 60 * 1000, // 5 minutes
      attempts: (existing?.attempts || 0) + 1,
    });

    const sent = await sendOTP(phone, otp);
    if (!sent) {
      otpStore.delete(cleanPhone);
      return NextResponse.json({ error: "Failed to send OTP. WhatsApp API not configured." }, { status: 500 });
    }

    return NextResponse.json({ success: true, message: "OTP sent" });
  } catch (error) {
    console.error("POST /api/otp error:", error);
    return NextResponse.json({ error: "Failed to send OTP" }, { status: 500 });
  }
}

// PUT: Verify OTP
export async function PUT(req: NextRequest) {
  try {
    const { phone, otp } = await req.json();

    if (!phone || !otp) {
      return NextResponse.json({ error: "Phone and OTP are required" }, { status: 400 });
    }

    const cleanPhone = phone.replace(/\D/g, "").slice(-10);
    cleanExpired();

    const stored = otpStore.get(cleanPhone);

    if (!stored) {
      return NextResponse.json({ error: "OTP expired or not sent. Please request a new one." }, { status: 400 });
    }

    if (stored.expiresAt < Date.now()) {
      otpStore.delete(cleanPhone);
      return NextResponse.json({ error: "OTP expired. Please request a new one." }, { status: 400 });
    }

    if (stored.otp !== otp.trim()) {
      return NextResponse.json({ error: "Incorrect OTP. Please try again." }, { status: 400 });
    }

    // OTP verified — remove from store
    otpStore.delete(cleanPhone);

    return NextResponse.json({ verified: true });
  } catch (error) {
    console.error("PUT /api/otp error:", error);
    return NextResponse.json({ error: "Verification failed" }, { status: 500 });
  }
}
