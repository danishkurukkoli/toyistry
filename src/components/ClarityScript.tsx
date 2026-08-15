"use client";

import Script from "next/script";
import { useSettings } from "@/context/SettingsContext";

export default function ClarityScript() {
  const { settings } = useSettings();
  if (!settings.clarityProjectId) return null;
  return (
    <Script id="ms-clarity" strategy="afterInteractive">
      {`(function(c,l,a,r,i,t,y){c[a]=c[a]||function(){(c[a].q=c[a].q||[]).push(arguments)};t=l.createElement(r);t.async=1;t.src="https://www.clarity.ms/tag/"+i;y=l.getElementsByTagName(r)[0];y.parentNode.insertBefore(t,y);})(window,document,"clarity","script","${settings.clarityProjectId}");`}
    </Script>
  );
}
