import type { NextConfig } from "next";
import { articleHref, listArticleSlugs } from "./src/lib/articles";

const nextConfig: NextConfig = {
  /* config options here */
  async redirects() {
    return listArticleSlugs().map((slug) => ({
      source: `/entry/${slug}`,
      destination: articleHref(slug),
      permanent: true,
    }));
  },
};

export default nextConfig;
