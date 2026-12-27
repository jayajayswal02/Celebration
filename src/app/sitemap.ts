import type { MetadataRoute } from "next";
import { CATALOG_PRODUCTS, OCCASIONS_DATA } from "@/config/catalog-data";
import { BLOG_POSTS } from "@/config/blog-data";
import { GAMES_CATALOG } from "@/lib/games/catalog";

export default function sitemap(): MetadataRoute.Sitemap {
  const baseUrl = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";

  const staticRoutes: MetadataRoute.Sitemap = [
    { url: `${baseUrl}/`, changeFrequency: "daily", priority: 1.0 },
    { url: `${baseUrl}/explore`, changeFrequency: "daily", priority: 0.9 },
    { url: `${baseUrl}/games`, changeFrequency: "daily", priority: 0.95 },
    { url: `${baseUrl}/about`, changeFrequency: "monthly", priority: 0.6 },
    { url: `${baseUrl}/blog`, changeFrequency: "weekly", priority: 0.85 },
    {
      url: `${baseUrl}/celebrate/aarav-ananya-wedding`,
      changeFrequency: "weekly",
      priority: 0.8,
    },
  ];

  const blogRoutes: MetadataRoute.Sitemap = BLOG_POSTS.map((post) => ({
    url: `${baseUrl}/blog/${post.slug}`,
    lastModified: new Date(`${post.publishedDate}T00:00:00Z`),
    changeFrequency: "monthly",
    priority: 0.8,
  }));

  const gameRoutes: MetadataRoute.Sitemap = GAMES_CATALOG.map((g) => ({
    url: `${baseUrl}/games/${g.slug}`,
    changeFrequency: "weekly",
    priority: 0.85,
  }));

  const productRoutes: MetadataRoute.Sitemap = CATALOG_PRODUCTS.map((p) => ({
    url: `${baseUrl}/products/${p.slug}`,
    changeFrequency: "weekly",
    priority: 0.8,
  }));

  const occasionRoutes: MetadataRoute.Sitemap = OCCASIONS_DATA.map((o) => ({
    url: `${baseUrl}/explore?occasion=${o.slug}`,
    changeFrequency: "weekly",
    priority: 0.7,
  }));

  return [...staticRoutes, ...blogRoutes, ...gameRoutes, ...productRoutes, ...occasionRoutes];
}
