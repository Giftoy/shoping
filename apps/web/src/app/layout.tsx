import { DEFAULT_SITE } from "@kokrochina/api";
import type { Metadata, Viewport } from "next";
import { Noto_Sans_Georgian, Unbounded } from "next/font/google";
import { getSite, mediaUrl, siteUrl } from "@/lib/site";
import "./globals.css";

// Every page reads shop data from the database; never prerender at build time.
export const dynamic = "force-dynamic";

const georgian = Noto_Sans_Georgian({
  subsets: ["georgian", "latin"],
  weight: ["400", "500", "700", "800"],
  variable: "--font-georgian",
});
const unbounded = Unbounded({
  subsets: ["latin"],
  weight: ["600", "800"],
  variable: "--font-unbounded",
});

export async function generateMetadata(): Promise<Metadata> {
  const site = await getSite().catch(() => DEFAULT_SITE);
  return {
    metadataBase: new URL(siteUrl()),
    title: { default: site.seoTitle, template: `%s · ${site.storeName}` },
    description: site.seoDescription,
    openGraph: {
      type: "website",
      siteName: site.storeName,
      locale: "ka_GE",
      title: site.seoTitle,
      description: site.seoDescription,
      ...(site.ogImageId ? { images: [{ url: mediaUrl(site.ogImageId) }] } : {}),
    },
  };
}

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#6a45f0",
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const site = await getSite().catch(() => DEFAULT_SITE);
  const brand = /^#[0-9a-f]{6}$/i.test(site.brandColor ?? "") ? site.brandColor : "#6a45f0";
  return (
    <html
      lang="ka"
      className={`${georgian.variable} ${unbounded.variable}`}
      style={{ "--brand": brand } as React.CSSProperties}
    >
      <body>{children}</body>
    </html>
  );
}
