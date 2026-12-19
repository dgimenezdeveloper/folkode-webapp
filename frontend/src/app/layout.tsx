import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import "./globals.css";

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
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "Folkode | Software Factory Colaborativa Argentina",
    template: "%s | Folkode",
  },
  description:
    "Software factory colaborativa argentina. Desarrollamos soluciones digitales a medida: aplicaciones web, e-commerce, ERPs y automatización de procesos.",
  metadataBase: new URL("https://folkode.com.ar"),
  icons: {
    icon: "/icon.png",
    shortcut: "/favicon-16x16.png",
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