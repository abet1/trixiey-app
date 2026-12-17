import type { Metadata, Viewport } from "next";
import "@fontsource-variable/nunito/index.css";
import "@fontsource-variable/playfair-display/index.css";
import "./globals.css";
import {AppRuntime} from "@/components/app-runtime";
import { personalization } from "@config/personalization";

export const metadata: Metadata = {
  title: personalization.appName,
  description: personalization.tagline,
  applicationName:personalization.appName,
  appleWebApp:{capable:true,title:personalization.appName,statusBarStyle:"default"},
  icons:{
    icon:{url:"/icons/bloom-192.png",sizes:"192x192",type:"image/png"},
    apple:{url:"/icons/apple-touch-icon.png",sizes:"180x180",type:"image/png"},
  },
  robots: { index: false, follow: false },
};

export const viewport: Viewport = { viewportFit: "cover",width:"device-width",initialScale:1,themeColor:"#fffcf5" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body><AppRuntime>{children}</AppRuntime></body>
    </html>
  );
}
