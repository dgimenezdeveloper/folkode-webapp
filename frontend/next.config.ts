import type { NextConfig } from "next";
import path from "path";

// En Vercel el builder fija outputFileTracingRoot en la raíz del repo, y turbopack.root tiene que coincidir.
// En local y en Docker la raíz es frontend/: evita el aviso de lockfiles duplicados.
const raiz = process.env.VERCEL ? path.join(__dirname, "..") : path.join(__dirname);

const nextConfig: NextConfig = {
  // Genera .next/standalone para la imagen Docker (frontend/Dockerfile).
  output: "standalone",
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
  outputFileTracingRoot: raiz,
  turbopack: {
    root: raiz,
  },
};

export default nextConfig;
