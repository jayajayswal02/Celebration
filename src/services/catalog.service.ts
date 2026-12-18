import {
  CATALOG_PRODUCTS,
  DEFAULT_CUSTOMIZATION_FIELDS,
  MAIN_CATEGORIES,
  OCCASIONS_DATA,
  SAMPLE_REVIEWS,
} from "@/config/catalog-data";
import { isDatabaseConfigured, prisma } from "@/lib/prisma";
import type {
  CustomizationFieldDTO,
  OccasionItem,
  ProductCardDTO,
  ReviewDTO,
  TemplateType,
} from "@/types";

export interface ProductQueryOptions {
  category?: string;
  occasion?: string;
  search?: string;
  sort?: "featured" | "price-asc" | "price-desc" | "rating" | "popular";
  minPrice?: number;
  maxPrice?: number;
  page?: number;
  limit?: number;
}

function mapDbProduct(p: {
  id: string;
  title: string;
  slug: string;
  shortDescription: string;
  description: string;
  price: number;
  discountPrice: number | null;
  currency: string;
  badge: string | null;
  features: unknown;
  tags: string[];
  isFeatured: boolean;
  ratingAvg: number;
  reviewCount: number;
  salesCount: number;
  category: { name: string; slug: string };
  template: { type: TemplateType; componentKey: string } | null;
  images: Array<{ url: string; isPrimary: boolean; displayOrder: number }>;
}): ProductCardDTO {
  const sortedImages = [...p.images].sort(
    (a, b) => Number(b.isPrimary) - Number(a.isPrimary) || a.displayOrder - b.displayOrder
  );
  return {
    id: p.id,
    title: p.title,
    slug: p.slug,
    shortDescription: p.shortDescription,
    description: p.description,
    price: p.price,
    discountPrice: p.discountPrice,
    currency: p.currency,
    categoryName: p.category.name,
    categorySlug: p.category.slug,
    templateType: p.template?.type ?? "WEBSITE",
    templateKey: p.template?.componentKey ?? "royal-wedding-website",
    badge: p.badge,
    imageUrl: sortedImages[0]?.url ?? "/images/products/wedding-website.svg",
    galleryImages:
      sortedImages.length > 0
        ? sortedImages.map((img) => img.url)
        : ["/images/products/wedding-website.svg"],
    features: Array.isArray(p.features) ? (p.features as string[]) : [],
    tags: p.tags ?? [],
    isFeatured: p.isFeatured,
    ratingAvg: p.ratingAvg,
    reviewCount: p.reviewCount,
    salesCount: p.salesCount,
  };
}

export async function getOccasions(): Promise<OccasionItem[]> {
  if (isDatabaseConfigured()) {
    try {
      const rows = await prisma.category.findMany({
        where: { isOccasion: true, isActive: true },
        orderBy: { displayOrder: "asc" },
      });
      if (rows.length > 0) {
        return rows.map((row) => ({
          id: row.id,
          name: row.name,
          slug: row.slug,
          shortTagline: row.shortTagline ?? "Celebrate in style",
          description: row.description ?? "",
          imageUrl: row.imageUrl ?? "/images/occasions/other-moments.svg",
          displayOrder: row.displayOrder,
        }));
      }
    } catch {
      // Fallback to curated catalog data
    }
  }
  return OCCASIONS_DATA;
}

export async function getProducts(
  options: ProductQueryOptions = {}
): Promise<{
  products: ProductCardDTO[];
  total: number;
  page: number;
  totalPages: number;
}> {
  const page = Math.max(1, options.page ?? 1);
  const limit = Math.max(1, Math.min(48, options.limit ?? 12));

  let allProducts: ProductCardDTO[] = [];

  if (isDatabaseConfigured()) {
    try {
      const dbProducts = await prisma.product.findMany({
        where: { isActive: true },
        include: {
          category: { select: { name: true, slug: true } },
          template: { select: { type: true, componentKey: true } },
          images: true,
        },
        orderBy: [{ isFeatured: "desc" }, { salesCount: "desc" }],
      });
      if (dbProducts.length > 0) {
        allProducts = dbProducts.map(mapDbProduct);
      }
    } catch {
      // Fallback below
    }
  }

  if (allProducts.length === 0) {
    allProducts = [...CATALOG_PRODUCTS];
  }

  const filtered = allProducts.filter((item) => {
    if (options.category) {
      const catSlug = options.category.toLowerCase();
      const matchesCat =
        item.categorySlug.toLowerCase() === catSlug ||
        item.tags.some((t) => t.toLowerCase() === catSlug);
      if (!matchesCat) return false;
    }
    if (options.occasion) {
      const occ = options.occasion.toLowerCase();
      const matchesOcc =
        item.tags.some((t) => t.toLowerCase().includes(occ)) ||
        item.title.toLowerCase().includes(occ) ||
        item.shortDescription.toLowerCase().includes(occ);
      if (!matchesOcc) return false;
    }
    if (options.search) {
      const q = options.search.toLowerCase();
      const haystack = `${item.title} ${item.shortDescription} ${item.categoryName} ${item.tags.join(" ")}`.toLowerCase();
      if (!haystack.includes(q)) return false;
    }
    const effectivePrice = item.discountPrice ?? item.price;
    if (typeof options.minPrice === "number" && effectivePrice < options.minPrice) {
      return false;
    }
    if (typeof options.maxPrice === "number" && effectivePrice > options.maxPrice) {
      return false;
    }
    return true;
  });

  switch (options.sort) {
    case "price-asc":
      filtered.sort(
        (a, b) => (a.discountPrice ?? a.price) - (b.discountPrice ?? b.price)
      );
      break;
    case "price-desc":
      filtered.sort(
        (a, b) => (b.discountPrice ?? b.price) - (a.discountPrice ?? a.price)
      );
      break;
    case "rating":
      filtered.sort((a, b) => b.ratingAvg - a.ratingAvg);
      break;
    case "popular":
      filtered.sort((a, b) => b.salesCount - a.salesCount);
      break;
    default:
      filtered.sort(
        (a, b) =>
          Number(b.isFeatured) - Number(a.isFeatured) ||
          b.salesCount - a.salesCount
      );
  }

  const total = filtered.length;
  const totalPages = Math.max(1, Math.ceil(total / limit));
  const start = (page - 1) * limit;
  return {
    products: filtered.slice(start, start + limit),
    total,
    page,
    totalPages,
  };
}

export async function getProductBySlug(slug: string): Promise<{
  product: ProductCardDTO;
  reviews: ReviewDTO[];
  customizationFields: CustomizationFieldDTO[];
  relatedProducts: ProductCardDTO[];
} | null> {
  let product: ProductCardDTO | null = null;
  let reviews: ReviewDTO[] = SAMPLE_REVIEWS;
  let customFields: CustomizationFieldDTO[] = [];

  if (isDatabaseConfigured()) {
    try {
      const dbProd = await prisma.product.findUnique({
        where: { slug },
        include: {
          category: { select: { name: true, slug: true } },
          template: {
            include: {
              customizationFields: { orderBy: { displayOrder: "asc" } },
            },
          },
          images: true,
          customizationFields: { orderBy: { displayOrder: "asc" } },
          reviews: {
            where: { isApproved: true },
            include: { user: { select: { name: true } } },
            orderBy: { createdAt: "desc" },
          },
        },
      });
      if (dbProd) {
        product = mapDbProduct(dbProd);
        if (dbProd.reviews.length > 0) {
          reviews = dbProd.reviews.map((r) => ({
            id: r.id,
            authorName: r.user.name,
            rating: r.rating,
            title: r.title,
            comment: r.comment,
            isVerifiedPurchase: r.isVerifiedPurchase,
            createdAt: r.createdAt.toISOString(),
          }));
        }
        const mergedFields =
          dbProd.customizationFields.length > 0
            ? dbProd.customizationFields
            : dbProd.template?.customizationFields ?? [];
        customFields = mergedFields.map((f) => ({
          id: f.id,
          fieldKey: f.fieldKey,
          label: f.label,
          fieldType: f.fieldType,
          placeholder: f.placeholder,
          defaultValue: f.defaultValue,
          options: Array.isArray(f.options) ? (f.options as string[]) : null,
          isRequired: f.isRequired,
          displayOrder: f.displayOrder,
        }));
      }
    } catch {
      // fallback below
    }
  }

  if (!product) {
    product = CATALOG_PRODUCTS.find((p) => p.slug === slug) ?? null;
  }
  if (!product) return null;

  if (customFields.length === 0) {
    customFields =
      DEFAULT_CUSTOMIZATION_FIELDS[product.templateType] ??
      DEFAULT_CUSTOMIZATION_FIELDS.WEBSITE;
  }

  const { products: all } = await getProducts({ limit: 24 });
  const relatedProducts = all
    .filter((p) => p.slug !== product!.slug)
    .sort(
      (a, b) =>
        Number(b.categorySlug === product!.categorySlug) -
        Number(a.categorySlug === product!.categorySlug)
    )
    .slice(0, 4);

  return {
    product,
    reviews,
    customizationFields: customFields,
    relatedProducts,
  };
}

export function getMainCategories() {
  return MAIN_CATEGORIES;
}
