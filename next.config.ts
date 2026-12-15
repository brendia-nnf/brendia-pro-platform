import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";

const withNextIntl = createNextIntlPlugin("./i18n/request.ts");

const nextConfig: NextConfig = {
  images: {
    // Vercel Hobby kvota za optimizaciju slika zna biti potrošena, a tada
    // /_next/image vraća 402 i cijeli webshop ostane bez slika. Platforma je
    // iza logina pa slike poslužujemo direktno iz Supabase storagea.
    unoptimized: true,
    remotePatterns: [
      {
        protocol: "https",
        hostname: "placehold.co",
      },
      {
        protocol: "https",
        hostname: "images.unsplash.com",
      },
      {
        protocol: "https",
        hostname: "*.supabase.co",
      },
      {
        protocol: "https",
        hostname: "placeholder.com",
      },
    ],
  },
};

export default withNextIntl(nextConfig);
