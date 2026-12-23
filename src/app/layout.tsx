import type { Metadata, Viewport } from "next";
import { Inter_Tight } from "next/font/google";
import { SITE } from "@/lib/site";
import "./globals.css";

const interTight = Inter_Tight({
  variable: "--font-inter-tight",
  subsets: ["latin"],
  weight: ["200", "300", "400", "500", "600", "700"],
  display: "swap",
});

const description =
  "iPhone Duo opens into a 7.6-inch display and closes to a 5.4-inch iPhone. Grade 5 titanium, a 100+ component hinge, A20 Pro and two batteries. From $1,999. Available October 23.";

export const metadata: Metadata = {
  metadataBase: new URL(SITE.url),
  title: "iPhone Duo — The first foldable iPhone",
  description,
  openGraph: {
    type: "website",
    title: "iPhone Duo — The first foldable iPhone",
    description: "Opens to 7.6 inches. Closes to 5.4. From $1,999, available October 23.",
    images: [{ url: "/assets/images/design-hero.jpg", alt: "iPhone Duo closed, open and half-folded, in Star White" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "iPhone Duo — The first foldable iPhone",
    description: "Opens to 7.6 inches. Closes to 5.4. From $1,999, available October 23.",
    images: ["/assets/images/design-hero.jpg"],
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#050507",
};

/** Swaps `no-js` for `js` before first paint, so the no-JS layout never flashes. */
const jsFlag = `document.documentElement.classList.replace('no-js','js')`;

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`no-js ${interTight.variable}`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: jsFlag }} />
        <link rel="preload" as="image" href="/assets/images/screen-outer-lock.jpg" crossOrigin="anonymous" />
        <link rel="preload" as="image" href="/assets/images/screen-inner-lock.jpg" crossOrigin="anonymous" />
      </head>
      <body>{children}</body>
    </html>
  );
}
