import type { Metadata, Viewport } from "next";
import "./globals.css";
import "./v2.css";
import { fontVariables } from "./fonts";
import { Analytics } from "@vercel/analytics/next";
import { isVercel } from "@/lib/runtimeEnv";
import { HEAD_SCRIPT } from "@/lib/headScript";
import { SITE } from "@/data/site";
import { SITE_URL } from "@/lib/seo";
import Script from "next/script";

export const viewport: Viewport = {
  themeColor: "#F6F7F5",
};

const DEFAULT_TITLE = `${SITE.name} | ${SITE.role}`;

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: DEFAULT_TITLE,
  description: SITE.support,
  manifest: "/site.webmanifest",
  icons: {
    icon: [
      { url: '/favicon.ico' },
      { url: '/favicon-96x96.png', sizes: '96x96', type: 'image/png' },
      { url: '/favicon.svg', type: 'image/svg+xml' }
    ],
    apple: "/apple-touch-icon.png",
  },
  openGraph: {
    title: DEFAULT_TITLE,
    description: SITE.support,
    url: "/",
    siteName: SITE.name,
    locale: "en_CA",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: DEFAULT_TITLE,
    description: SITE.support,
  },
  alternates: {
    canonical: "/",
  },
};

import { ThemeProvider } from "@/context/ThemeContext";
import DevTunerLauncher from "@/components/DevTunerLauncher";
import SiteNav from "@/components/v2/SiteNav";

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${fontVariables} h-full scroll-smooth`}
    >
      <head>
        {/* SIDE-40: ?pg=1 turns off motion so pixel-perfect-gate captures a fixed frame */}
        <script dangerouslySetInnerHTML={{ __html: HEAD_SCRIPT }} />
        <script
          id="speculation-rules"
          type="speculationrules"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify({
              prefetch: [
                {
                  source: "list",
                  urls: ["/theme-personalize"]
                }
              ],
              prerender: [
                {
                  source: "document",
                  where: { href_matches: "/entry/*" }
                }
              ]
            })
          }}
        />
        {isVercel() && (
          <Script
            src="https://cloud.umami.is/script.js"
            data-website-id="0349ac64-ebc4-4bb6-9963-617ab54ebf4b"
            data-performance="true"
            strategy="afterInteractive"
          />
        )}
      </head>
      <body className="min-h-full flex flex-col bg-primary text-foreground">
        <ThemeProvider>
          <SiteNav />
          {children}
          {isVercel() && <Analytics />}
          {process.env.NODE_ENV === "development" && <DevTunerLauncher />}
        </ThemeProvider>
      </body>
    </html>
  );
}
