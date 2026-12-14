import type { Metadata, Viewport } from "next";
import "@fontsource-variable/nunito/index.css";
import "@fontsource-variable/playfair-display/index.css";
import "./globals.css";
import { personalization } from "@config/personalization";

export const metadata: Metadata = {
  title: personalization.appName,
  description: personalization.tagline,
  robots: { index: false, follow: false },
};

export const viewport: Viewport = { viewportFit: "cover" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
