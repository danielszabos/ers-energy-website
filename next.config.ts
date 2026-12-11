import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  // Don't write AI agent instruction files into the project.
  agentRules: false,
  // Don't advertise the framework in response headers.
  poweredByHeader: false,
  // The old website's addresses (it only had a homepage and /contact-us), so
  // links to them from Google, bookmarks or the Google Business Profile land on
  // the right page. Permanent, so search engines move them across too.
  async redirects() {
    return [
      { source: "/contact-us", destination: "/contact", permanent: true },
      { source: "/get-a-quote", destination: "/contact", permanent: true },
    ];
  },
  images: {
    formats: ["image/avif", "image/webp"],
    // Any local image, with any query: photos carry a ?v= version (lib/assets).
    localPatterns: [{ pathname: "/**" }],
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
