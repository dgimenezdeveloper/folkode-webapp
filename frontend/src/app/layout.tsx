import type { Metadata, Viewport } from "next";
import { Montserrat, Plus_Jakarta_Sans } from "next/font/google";
import "@/app/globals.css";

const montserrat = Montserrat({
  variable: "--font-montserrat",
  subsets: ["latin"],
  display: "swap",
  weight: ["500", "600", "700", "800"],
});

const plusJakartaSans = Plus_Jakarta_Sans({
  variable: "--font-plus-jakarta-sans",
  subsets: ["latin"],
  display: "swap",
  weight: ["400", "500", "600", "700"],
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
  themeColor: "#090d14",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="es" className="dark">
      <body
        className={`${montserrat.variable} ${plusJakartaSans.variable} font-sans antialiased min-h-screen bg-[var(--color-bg-base)] text-[var(--color-text-primary)] selection:bg-[var(--color-brand-green)] selection:text-[var(--color-bg-base)]`}
      >
        {children}
      </body>
    </html>
  );
}