"use client";

import { useSettings } from "@/context/SettingsContext";
import { MessageCircle } from "lucide-react";

export default function WhatsAppButton() {
  const { settings } = useSettings();

  if (!settings.whatsappNumber) return null;

  const url = `https://wa.me/${settings.whatsappNumber}?text=${encodeURIComponent("Hi! I have a question about your products.")}`;

  return (
    <a
      href={url}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Chat on WhatsApp"
      // In-app browsers (Facebook/Instagram WebView) often show a dynamic bottom toolbar
      // that a plain `bottom-6` fixed position doesn't account for — safe-area-inset-bottom
      // keeps the tap target clear of it instead of being partially covered/mis-offset.
      className="fixed right-6 z-50 group"
      style={{ bottom: "calc(1.5rem + env(safe-area-inset-bottom, 0px))" }}
    >
      <div className="w-14 h-14 bg-[#25D366] hover:bg-[#1ebe5a] rounded-full shadow-lg hover:shadow-xl flex items-center justify-center transition-all duration-300 hover:scale-110">
        <svg viewBox="0 0 32 32" className="w-7 h-7 fill-white">
          <path d="M16.004 2.002c-7.732 0-14.002 6.27-14.002 14.002 0 2.468.653 4.876 1.894 6.99L2 30l7.195-1.866A13.94 13.94 0 0016.004 30c7.732 0 14.002-6.27 14.002-14.002S23.736 2.002 16.004 2.002zm0 25.6a11.56 11.56 0 01-5.892-1.612l-.422-.252-4.375 1.135 1.163-4.253-.276-.44a11.56 11.56 0 01-1.8-6.178c0-6.395 5.205-11.6 11.602-11.6s11.6 5.205 11.6 11.6-5.205 11.6-11.6 11.6zm6.36-8.686c-.348-.174-2.06-1.017-2.38-1.133-.32-.116-.553-.174-.786.174s-.902 1.133-1.106 1.366c-.204.232-.407.26-.755.087-.348-.174-1.47-.542-2.8-1.728-1.035-.922-1.733-2.06-1.937-2.408-.204-.348-.022-.536.153-.71.157-.156.348-.407.522-.61.174-.204.232-.348.348-.58.116-.232.058-.435-.03-.61-.087-.174-.786-1.894-1.076-2.593-.283-.68-.57-.588-.786-.6-.204-.01-.435-.012-.667-.012s-.61.087-.93.435c-.32.348-1.22 1.19-1.22 2.904s1.248 3.368 1.422 3.6c.174.232 2.456 3.752 5.95 5.262.832.36 1.48.575 1.987.736.835.265 1.594.228 2.194.138.67-.1 2.06-.842 2.35-1.656.29-.813.29-1.51.204-1.656-.087-.146-.32-.232-.667-.406z" />
        </svg>
      </div>
      <span className="absolute bottom-full right-0 mb-2 px-3 py-1.5 bg-zinc-900 text-white text-xs font-medium rounded-lg whitespace-nowrap opacity-0 group-hover:opacity-100 transition-opacity duration-200 pointer-events-none">
        Chat with us
      </span>
    </a>
  );
}
