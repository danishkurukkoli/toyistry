"use client";

import { usePathname } from "next/navigation";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import CartDrawer from "@/components/CartDrawer";
import PageTracker from "@/components/PageTracker";
import WhatsAppButton from "@/components/WhatsAppButton";
import MetaPixel from "@/components/MetaPixel";
import ClarityScript from "@/components/ClarityScript";
import { SettingsProvider } from "@/context/SettingsContext";

export default function ShellWrapper({
  children,
  initialSettings,
}: {
  children: React.ReactNode;
  initialSettings?: Record<string, unknown>;
}) {
  const pathname = usePathname();
  const isAdmin = pathname.startsWith("/admin");

  if (isAdmin) {
    return <>{children}</>;
  }

  return (
    <SettingsProvider initialSettings={initialSettings}>
      <PageTracker />
      <MetaPixel />
      <ClarityScript />
      <Header />
      <CartDrawer />
      <main className="flex-1">{children}</main>
      <Footer />
      <WhatsAppButton />
    </SettingsProvider>
  );
}
