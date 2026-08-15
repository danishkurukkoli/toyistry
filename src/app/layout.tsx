import type { Metadata } from "next";
import { Plus_Jakarta_Sans, Geist_Mono, Baloo_2 } from "next/font/google";
import "./globals.css";
import { CartProvider } from "@/context/CartContext";
import { WishlistProvider } from "@/context/WishlistContext";
import ShellWrapper from "@/components/ShellWrapper";
import { connectDB } from "@/lib/mongodb";
import Settings from "@/models/Settings";

const jakarta = Plus_Jakarta_Sans({
  variable: "--font-jakarta",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

// Rounded display face — the closest match to the Toyistry wordmark.
const baloo = Baloo_2({
  variable: "--font-baloo",
  subsets: ["latin"],
  weight: ["500", "600", "700", "800"],
});

const TAGLINE = "Toys That Spark Joy";
const FALLBACK_DESC = "Safe, joyful toys for every age — building blocks, soft toys, learning kits, ride-ons and more. Delivered across India.";

export async function generateMetadata(): Promise<Metadata> {
  const og = {
    images: [{ url: "/brand/og.png", width: 1200, height: 630 }],
  };
  try {
    await connectDB();
    const s = await Settings.findOne().lean();
    const name = (s as Record<string, unknown>)?.storeName as string || "Toyistry";
    const desc = (s as Record<string, unknown>)?.storeDescription as string || FALLBACK_DESC;
    return {
      title: `${name} | ${TAGLINE}`,
      description: desc,
      openGraph: { title: `${name} | ${TAGLINE}`, description: desc, ...og },
    };
  } catch {
    return {
      title: `Toyistry | ${TAGLINE}`,
      description: FALLBACK_DESC,
      openGraph: { title: `Toyistry | ${TAGLINE}`, description: FALLBACK_DESC, ...og },
    };
  }
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      data-scroll-behavior="smooth"
      className={`${jakarta.variable} ${geistMono.variable} ${baloo.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-cream-50" suppressHydrationWarning>
        <CartProvider>
          <WishlistProvider>
            <ShellWrapper>{children}</ShellWrapper>
          </WishlistProvider>
        </CartProvider>
      </body>
    </html>
  );
}
