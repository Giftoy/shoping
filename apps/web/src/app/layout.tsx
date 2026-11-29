import type { Metadata } from "next";
import { Noto_Sans_Georgian, Unbounded } from "next/font/google";
import "./globals.css";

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

export const metadata: Metadata = {
  title: { default: "კოკროჭინა · ტელეფონები და აქსესუარები", template: "%s · კოკროჭინა" },
  description:
    "ტანსაცმელი 40+ ქართული მაღაზიიდან. ერთი კალათა, ერთი კურიერი, შენს ზომაზე მორგებული.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ka" className={`${georgian.variable} ${unbounded.variable}`}>
      <body>{children}</body>
    </html>
  );
}
