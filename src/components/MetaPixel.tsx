"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import { useSettings } from "@/context/SettingsContext";

declare global {
  interface Window {
    fbq: (...args: unknown[]) => void;
    _fbq: (...args: unknown[]) => void;
  }
}

export default function MetaPixel() {
  const { settings } = useSettings();
  const pathname = usePathname();
  const pixelId = settings.facebookPixelId;
  const pixelId2 = settings.facebookPixelId2;
  const initialized = useRef(false);

  // Initialize pixels when pixelIds become available
  useEffect(() => {
    if ((!pixelId && !pixelId2) || typeof window === "undefined") return;
    if (initialized.current) return;

    const initLines = [
      pixelId ? `fbq('init', '${pixelId}');` : "",
      pixelId2 ? `fbq('init', '${pixelId2}');` : "",
    ].filter(Boolean).join("\n");

    // Inject the FB pixel base code
    const script = document.createElement("script");
    script.innerHTML = `
      !function(f,b,e,v,n,t,s)
      {if(f.fbq)return;n=f.fbq=function(){n.callMethod?
      n.callMethod.apply(n,arguments):n.queue.push(arguments)};
      if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';
      n.queue=[];t=b.createElement(e);t.async=!0;
      t.src=v;s=b.getElementsByTagName(e)[0];
      s.parentNode.insertBefore(t,s)}(window, document,'script',
      'https://connect.facebook.net/en_US/fbevents.js');
      ${initLines}
      fbq('track', 'PageView');
    `;
    document.head.appendChild(script);
    initialized.current = true;
  }, [pixelId, pixelId2]);

  // Fire PageView on route changes
  useEffect(() => {
    if ((!pixelId && !pixelId2) || !initialized.current) return;
    if (window.fbq) {
      window.fbq("track", "PageView");
    }
  }, [pathname, pixelId, pixelId2]);

  if (!pixelId && !pixelId2) return null;

  return (
    <noscript>
      {pixelId && (
        <img
          height="1"
          width="1"
          style={{ display: "none" }}
          src={`https://www.facebook.com/tr?id=${pixelId}&ev=PageView&noscript=1`}
          alt=""
        />
      )}
      {pixelId2 && (
        <img
          height="1"
          width="1"
          style={{ display: "none" }}
          src={`https://www.facebook.com/tr?id=${pixelId2}&ev=PageView&noscript=1`}
          alt=""
        />
      )}
    </noscript>
  );
}
