import type { NextConfig } from "next";
import { articleHref, listArticleSlugs } from "./src/lib/articles";

const nextConfig: NextConfig = {
  outputFileTracingIncludes: {
    "/api/cv": ["./private/cv/**/*"],
  },
  async headers() {
    return [
      {
        source: "/api/cv",
        headers: [
          {
            key: "X-Robots-Tag",
            value: "noindex, nofollow",
          },
        ],
      },
    ];
  },
  async redirects() {
    return [
      // D-048: old article URLs. One rule per published article slug (FR-007, SC-002).
      ...listArticleSlugs().map((slug) => ({
        source: `/entry/${slug}`,
        destination: articleHref(slug),
        permanent: true,
      })),
      // D-049: the old Strategic Feed is replaced by /articles. Query strings such as ?tag= pass through and /articles ignores them.
      { source: "/insights", destination: "/articles", permanent: true },
    ];
  },
};

export default nextConfig;
