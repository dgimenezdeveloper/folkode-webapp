import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import "./globals.css";
import { OG_IMAGE, SITE_DESCRIPTION, SITE_NAME, SITE_URL } from "@/lib/seo";

// Fuentes variables (subconjunto latin) servidas desde el repo: el build no depende de Google Fonts.
// Origen: Fontsource 5.3.1, licencia SIL OFL 1.1 (ver fonts/OFL-*.txt).
const montserrat = localFont({
  src: [{ path: "./fonts/montserrat-latin-variable.woff2", weight: "100 900", style: "normal" }],
  variable: "--font-montserrat",
  display: "swap",
});

const plusJakartaSans = localFont({
  src: [
    { path: "./fonts/plus-jakarta-sans-latin-variable.woff2", weight: "200 800", style: "normal" },
    { path: "./fonts/plus-jakarta-sans-latin-italic-variable.woff2", weight: "200 800", style: "italic" },
  ],
  variable: "--font-plus-jakarta-sans",
  // Sin precarga: competía con la de los titulares y retrasaba el LCP en celular.
  preload: false,
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "Folkode | Software Factory Colaborativa Argentina",
    template: "%s | Folkode",
  },
  description: SITE_DESCRIPTION,
  metadataBase: new URL(SITE_URL),
  applicationName: SITE_NAME,
  alternates: { canonical: "/" },
  robots: { index: true, follow: true },
  openGraph: {
    type: "website",
    locale: "es_AR",
    siteName: SITE_NAME,
    title: "Folkode | Software Factory Colaborativa Argentina",
    description: SITE_DESCRIPTION,
    url: "/",
    images: [OG_IMAGE],
  },
  twitter: {
    card: "summary",
    title: "Folkode | Software Factory Colaborativa Argentina",
    description: SITE_DESCRIPTION,
    images: [OG_IMAGE.url],
  },
  icons: {
    icon: "/icon.png",
    shortcut: "/favicon-16x16.png",
    apple: '/apple-touch-icon.png',
  },
  manifest: "/site.webmanifest",
};

export const viewport: Viewport = {
  themeColor: "#060912",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="es" className={`dark ${montserrat.variable} ${plusJakartaSans.variable}`}>
      <body
        className={`font-sans antialiased min-h-screen bg-[var(--color-canvas)] text-[var(--color-text-primary)] selection:bg-[var(--color-brand-moss)] selection:text-[var(--color-text-inverse)]`}
      >
        {children}
      </body>
    </html>
  );
}