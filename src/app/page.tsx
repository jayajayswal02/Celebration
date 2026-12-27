import React from "react";
import { Hero } from "@/components/Hero/Hero";
import { Benefits } from "@/components/Benefits/Benefits";
import { ExploreOccasions } from "@/components/ExploreOccasions/ExploreOccasions";
import { PromoBanner } from "@/components/PromoBanner/PromoBanner";
import { FeaturedProducts } from "@/components/FeaturedProducts/FeaturedProducts";
import { CelebrationWebsites } from "@/components/CelebrationWebsites/CelebrationWebsites";
import { DigitalGifts } from "@/components/DigitalGifts/DigitalGifts";
import { Testimonials } from "@/components/Testimonials/Testimonials";
import { BlogSection } from "@/components/Blog/BlogSection";
import { HowItWorks } from "@/components/HowItWorks/HowItWorks";
import { getOccasions, getProducts } from "@/services/catalog.service";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const [occasions, featuredRes, websitesRes, invitationsRes, giftsRes, expRes] =
    await Promise.all([
      getOccasions(),
      getProducts({ limit: 8 }),
      getProducts({ category: "celebration-websites", limit: 6 }),
      getProducts({ category: "digital-invitations", limit: 6 }),
      getProducts({ category: "digital-gifts", limit: 6 }),
      getProducts({ category: "interactive-experiences", limit: 4 }),
    ]);

  const featuredProducts = featuredRes.products.filter((p) => p.isFeatured).slice(0, 4);

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: "Celebration Treasure",
    description: "Every Celebration. One Destination.",
    url: process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000",
    potentialAction: {
      "@type": "SearchAction",
      target: `${process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000"}/explore?search={search_term_string}`,
      "query-input": "required name=search_term_string",
    },
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <Hero />
      <Benefits />
      <ExploreOccasions occasions={occasions} />
      <PromoBanner />
      <FeaturedProducts
        products={
          featuredProducts.length > 0
            ? featuredProducts
            : featuredRes.products.slice(0, 4)
        }
      />
      <CelebrationWebsites
        websiteProducts={websitesRes.products}
        invitationProducts={invitationsRes.products}
      />
      <DigitalGifts
        giftProducts={giftsRes.products}
        experienceProducts={expRes.products}
      />
      <Testimonials />
      <BlogSection />
      <HowItWorks />
    </>
  );
}
