import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* Pas d'en-tête X-Powered-By : un octet de moins par réponse et pas de fuite. */
  poweredByHeader: false,
  /* Les barils d'icônes ne tirent que les icônes réellement utilisées. */
  experimental: {
    optimizePackageImports: ["lucide-react"],
  },
  /* Les visuels servis par next/image sortent en WebP. */
  images: {
    formats: ["image/webp"],
  },
};

export default nextConfig;
