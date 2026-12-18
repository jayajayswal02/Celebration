import type { Metadata } from "next";
import { ExploreCatalog } from "@/components/Marketplace/ExploreCatalog";
import { getProducts } from "@/services/catalog.service";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Explore Digital Celebrations & Gifts",
  description:
    "Browse customizable wedding websites, birthday hubs, digital invitations, Rose Day & Valentine's gifts, and interactive celebration games.",
};

export default async function ExplorePage({
  searchParams,
}: {
  searchParams: Promise<{ category?: string; occasion?: string; search?: string }>;
}) {
  const params = await searchParams;
  const { products } = await getProducts({ limit: 48 });

  return (
    <ExploreCatalog
      initialProducts={products}
      initialCategory={params.category ?? ""}
      initialOccasion={params.occasion ?? ""}
      initialSearch={params.search ?? ""}
    />
  );
}
