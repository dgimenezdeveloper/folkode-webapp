import type { NextConfig } from "next";
import path from "path";

// En Vercel el builder fija outputFileTracingRoot en la raíz del repo, y turbopack.root tiene que coincidir.
// En local y en Docker la raíz es frontend/: evita el aviso de lockfiles duplicados.
const raiz = process.env.VERCEL ? path.join(__dirname, "..") : path.join(__dirname);

const nextConfig: NextConfig = {
  // Genera .next/standalone para la imagen Docker (frontend/Dockerfile).
  output: "standalone",
  // Desde Next 16.5, `next dev` crea AGENTS.md en frontend/; las reglas del repo viven en la raíz.
  agentRules: false,
  // globalNotFound: con dos layouts raíz no hay uno solo desde el cual armar el 404 general.
  experimental: { agentUpgrade: false, globalNotFound: true },
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'ui-avatars.com',
        pathname: '/api/**',
      },
      {
        protocol: 'https',
        hostname: 'placehold.co',
        pathname: '/**',
      },
      {
        protocol: 'https',
        hostname: 'media.istockphoto.com',
        pathname: '/**',
      },
    ],
  },
  // El panel de administración no se indexa nunca (robots.txt lo bloquea para rastreo; esto evita
  // que aparezca en resultados si alguien lo enlaza).
  async headers() {
    return [
      {
        source: "/admin/:path*",
        headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }],
      },
    ];
  },
  outputFileTracingRoot: raiz,
  turbopack: {
    root: raiz,
  },
};

export default nextConfig;
