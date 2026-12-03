import type { Metadata, Viewport } from "next";
import { Cormorant_Garamond, DM_Sans } from "next/font/google";
import type { ReactNode } from "react";
import { AppShell } from "@/components/AppShell.tsx";
import screens from "@/lib/screens.json";
import "./globals.css";

const serif = Cormorant_Garamond({ subsets: ["latin"], weight: ["600", "700"], variable: "--font-serif" });
const body = DM_Sans({ subsets: ["latin"], variable: "--font-body" });

export const metadata: Metadata = {
  title: "Thirteen",
  description: "Invite only Tien Len tables.",
  icons: { icon: "/icons/icon-192.png", apple: "/icons/apple-touch-icon.png" },
  appleWebApp: {
    capable: true,
    title: "Thirteen",
    statusBarStyle: "black-translucent",
    startupImage: screens.map(([w, h, r]) => ({
      url: `/splash/${w! * r!}x${h! * r!}.png`,
      media: `(device-width: ${w}px) and (device-height: ${h}px) and (-webkit-device-pixel-ratio: ${r}) and (orientation: portrait)`,
    })),
  },
  // iOS before 16.4 only reads the prefixed name; newer versions accept both.
  other: { "apple-mobile-web-app-capable": "yes" },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  viewportFit: "cover",
  themeColor: "#1a0c07",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={`${serif.variable} ${body.variable}`}>
      <body>
        <AppShell />
        {children}
      </body>
    </html>
  );
}
