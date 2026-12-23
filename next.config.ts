import type { NextConfig } from "next";

const PRIVATE_ROUTES = ["/auth/:path*", "/dashboard/:path*", "/admin/:path*"];

const nextConfig: NextConfig = {
  async headers() {
    return PRIVATE_ROUTES.map((source) => ({
      source,
      headers: [
        {
          key: "X-Robots-Tag",
          value: "noindex, nofollow, noarchive",
        },
      ],
    }));
  },
};

export default nextConfig;
