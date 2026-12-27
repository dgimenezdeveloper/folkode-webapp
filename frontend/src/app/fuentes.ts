import localFont from "next/font/local";

// Fuentes variables (subconjunto latin) servidas desde el repo: el build no depende de Google Fonts.
// Origen: Fontsource 5.3.1, licencia SIL OFL 1.1 (ver fonts/OFL-*.txt).
export const montserrat = localFont({
  src: [{ path: "./fonts/montserrat-latin-variable.woff2", weight: "100 900", style: "normal" }],
  variable: "--font-montserrat",
  display: "swap",
});

export const plusJakartaSans = localFont({
  src: [
    { path: "./fonts/plus-jakarta-sans-latin-variable.woff2", weight: "200 800", style: "normal" },
    { path: "./fonts/plus-jakarta-sans-latin-italic-variable.woff2", weight: "200 800", style: "italic" },
  ],
  variable: "--font-plus-jakarta-sans",
  // Sin precarga: competía con la de los titulares y retrasaba el LCP en celular.
  preload: false,
  display: "swap",
});
