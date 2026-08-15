import type { Metadata } from "next";
import { Plus_Jakarta_Sans, Baloo_2 } from "next/font/google";
import "./globals.css";
import { CartProvider } from "@/context/CartContext";
import { WishlistProvider } from "@/context/WishlistContext";
import ShellWrapper from "@/components/ShellWrapper";
import { getStoreSettings, getPublicSettings } from "@/lib/server-data";

const jakarta = Plus_Jakarta_Sans({
  variable: "--font-jakarta",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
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
  // Cached read — this used to open a database connection on every request to
  // every page, adding hundreds of milliseconds to TTFB just to fill in a title.
  const { storeName, storeDescription } = await getStoreSettings();
  const title = `${storeName} | ${TAGLINE}`;
  const description = storeDescription || FALLBACK_DESC;

  return {
    title,
    description,
    openGraph: {
      title,
      description,
      images: [{ url: "/brand/og.png", width: 1200, height: 630 }],
    },
  };
}

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const initialSettings = await getPublicSettings();

  return (
    <html
      lang="en"
      data-scroll-behavior="smooth"
      className={`${jakarta.variable} ${baloo.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-cream-50" suppressHydrationWarning>
        <CartProvider>
          <WishlistProvider>
            <ShellWrapper initialSettings={initialSettings}>{children}</ShellWrapper>
          </WishlistProvider>
        </CartProvider>
      </body>
    </html>
  );
}
