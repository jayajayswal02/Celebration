import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ProductDetailView } from "@/components/ProductDetail/ProductDetailView";
import { getProductBySlug } from "@/services/catalog.service";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const data = await getProductBySlug(slug);
  if (!data) {
    return { title: "Product Not Found" };
  }
  const { product } = data;
  return {
    title: product.title,
    description: product.shortDescription,
    openGraph: {
      title: product.title,
      description: product.shortDescription,
      images: [{ url: product.imageUrl }],
    },
  };
}

export default async function ProductPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const data = await getProductBySlug(slug);
  if (!data) notFound();

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: data.product.title,
    description: data.product.shortDescription,
    image: data.product.imageUrl,
    offers: {
      "@type": "Offer",
      priceCurrency: data.product.currency,
      price: data.product.discountPrice ?? data.product.price,
      availability: "https://schema.org/InStock",
    },
    aggregateRating: {
      "@type": "AggregateRating",
      ratingValue: data.product.ratingAvg,
      reviewCount: Math.max(1, data.product.reviewCount),
    },
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <ProductDetailView
        product={data.product}
        reviews={data.reviews}
        customizationFields={data.customizationFields}
        relatedProducts={data.relatedProducts}
      />
    </>
  );
}
