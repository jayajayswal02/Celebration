import { Prisma, PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";
import {
  CATALOG_PRODUCTS,
  CELEBRATION_THEMES,
  DEFAULT_CUSTOMIZATION_FIELDS,
  MAIN_CATEGORIES,
  OCCASIONS_DATA,
  SAMPLE_DEMO_CUSTOM_DATA,
} from "../src/config/catalog-data";

const prisma = new PrismaClient();

async function main() {
  console.log("Seeding Celebration Treasure database...");

  // 1. Roles
  const [customerRole, adminRole, modRole] = await Promise.all([
    prisma.role.upsert({
      where: { name: "CUSTOMER" },
      update: {},
      create: {
        name: "CUSTOMER",
        description: "Standard Celebration Treasure customer",
      },
    }),
    prisma.role.upsert({
      where: { name: "ADMIN" },
      update: {},
      create: {
        name: "ADMIN",
        description: "Full platform administrator",
      },
    }),
    prisma.role.upsert({
      where: { name: "MODERATOR" },
      update: {},
      create: {
        name: "MODERATOR",
        description: "Celebration content moderator",
      },
    }),
  ]);

  // 2. Demo Admin & Customer Users
  const adminPasswordHash = await bcrypt.hash("Admin@Treasure2026", 12);
  const customerPasswordHash = await bcrypt.hash("Celebrate@2026", 12);

  const adminUser = await prisma.user.upsert({
    where: { email: "admin@celebrationtreasure.com" },
    update: {
      passwordHash: adminPasswordHash,
      isActive: true,
      roleId: adminRole.id,
    },
    create: {
      email: "admin@celebrationtreasure.com",
      name: "Aarav (Platform Admin)",
      phone: "+91 9876543210",
      passwordHash: adminPasswordHash,
      emailVerified: true,
      roleId: adminRole.id,
    },
  });

  const customerUser = await prisma.user.upsert({
    where: { email: "priya@celebrationtreasure.com" },
    update: {
      passwordHash: customerPasswordHash,
      isActive: true,
      roleId: customerRole.id,
    },
    create: {
      email: "priya@celebrationtreasure.com",
      name: "Priya Sharma",
      phone: "+91 9811122233",
      passwordHash: customerPasswordHash,
      emailVerified: true,
      roleId: customerRole.id,
    },
  });

  // 3. Occasion Categories
  for (const occ of OCCASIONS_DATA) {
    await prisma.category.upsert({
      where: { slug: occ.slug },
      update: {
        name: occ.name,
        shortTagline: occ.shortTagline,
        description: occ.description,
        imageUrl: occ.imageUrl,
        displayOrder: occ.displayOrder,
        isOccasion: true,
      },
      create: {
        name: occ.name,
        slug: occ.slug,
        shortTagline: occ.shortTagline,
        description: occ.description,
        imageUrl: occ.imageUrl,
        displayOrder: occ.displayOrder,
        isOccasion: true,
        isActive: true,
      },
    });
  }

  // 4. Main Marketplace Categories & Subcategories
  const categoryMap = new Map<string, string>();
  let orderCounter = 20;
  for (const cat of MAIN_CATEGORIES) {
    const parent = await prisma.category.upsert({
      where: { slug: cat.slug },
      update: { name: cat.name, description: cat.description },
      create: {
        name: cat.name,
        slug: cat.slug,
        description: cat.description,
        displayOrder: orderCounter++,
        isOccasion: false,
        isActive: true,
      },
    });
    categoryMap.set(cat.slug, parent.id);

    for (const sub of cat.subcategories) {
      const subRow = await prisma.category.upsert({
        where: { slug: sub.slug },
        update: { name: sub.name, parentId: parent.id },
        create: {
          name: sub.name,
          slug: sub.slug,
          parentId: parent.id,
          displayOrder: orderCounter++,
          isOccasion: false,
          isActive: true,
        },
      });
      categoryMap.set(sub.slug, subRow.id);
    }
  }

  // 5. Templates & Customization Fields
  const templateMap = new Map<string, string>();
  const templateTypes = ["WEBSITE", "INVITATION", "GIFT", "EXPERIENCE"] as const;

  for (const prod of CATALOG_PRODUCTS) {
    if (!templateMap.has(prod.templateKey)) {
      const tpl = await prisma.template.upsert({
        where: { slug: prod.templateKey },
        update: {
          name: `${prod.title} Template`,
          type: prod.templateType,
          componentKey: prod.templateKey,
          previewImageUrl: prod.imageUrl,
          demoData: SAMPLE_DEMO_CUSTOM_DATA as unknown as Prisma.InputJsonValue,
          supportedThemes: CELEBRATION_THEMES as unknown as Prisma.InputJsonValue,
        },
        create: {
          name: `${prod.title} Template`,
          slug: prod.templateKey,
          type: prod.templateType,
          componentKey: prod.templateKey,
          description: prod.shortDescription,
          previewImageUrl: prod.imageUrl,
          demoData: SAMPLE_DEMO_CUSTOM_DATA as unknown as Prisma.InputJsonValue,
          supportedThemes: CELEBRATION_THEMES as unknown as Prisma.InputJsonValue,
          isActive: true,
        },
      });
      templateMap.set(prod.templateKey, tpl.id);

      const fields =
        DEFAULT_CUSTOMIZATION_FIELDS[prod.templateType] ??
        DEFAULT_CUSTOMIZATION_FIELDS.WEBSITE;
      const existingFieldCount = await prisma.customizationField.count({
        where: { templateId: tpl.id },
      });
      if (existingFieldCount === 0) {
        await prisma.customizationField.createMany({
          data: fields.map((f) => ({
            templateId: tpl.id,
            fieldKey: f.fieldKey,
            label: f.label,
            fieldType: f.fieldType,
            placeholder: f.placeholder ?? null,
            defaultValue: f.defaultValue ?? null,
            options: f.options ?? undefined,
            isRequired: f.isRequired,
            displayOrder: f.displayOrder,
          })),
        });
      }
    }
  }

  // 6. Products & Product Images
  for (const prod of CATALOG_PRODUCTS) {
    const categoryId =
      categoryMap.get(prod.categorySlug) ?? Array.from(categoryMap.values())[0];
    const templateId = templateMap.get(prod.templateKey) ?? null;

    const dbProd = await prisma.product.upsert({
      where: { slug: prod.slug },
      update: {
        title: prod.title,
        shortDescription: prod.shortDescription,
        description: prod.description,
        price: prod.price,
        discountPrice: prod.discountPrice,
        badge: prod.badge,
        features: prod.features,
        tags: prod.tags,
        isFeatured: prod.isFeatured,
        ratingAvg: prod.ratingAvg,
        reviewCount: prod.reviewCount,
        salesCount: prod.salesCount,
        categoryId,
        templateId,
      },
      create: {
        title: prod.title,
        slug: prod.slug,
        shortDescription: prod.shortDescription,
        description: prod.description,
        price: prod.price,
        discountPrice: prod.discountPrice,
        currency: prod.currency,
        categoryId,
        templateId,
        badge: prod.badge,
        features: prod.features,
        tags: prod.tags,
        isFeatured: prod.isFeatured,
        isActive: true,
        ratingAvg: prod.ratingAvg,
        reviewCount: prod.reviewCount,
        salesCount: prod.salesCount,
      },
    });

    const imgCount = await prisma.productImage.count({
      where: { productId: dbProd.id },
    });
    if (imgCount === 0) {
      await prisma.productImage.createMany({
        data: prod.galleryImages.map((url, idx) => ({
          productId: dbProd.id,
          url,
          altText: prod.title,
          displayOrder: idx,
          isPrimary: idx === 0,
        })),
      });
    }
  }

  // 7. Coupons
  await prisma.coupon.upsert({
    where: { code: "CELEBRATE20" },
    update: {},
    create: {
      code: "CELEBRATE20",
      description: "20% off your celebration order (up to ₹500)",
      discountType: "PERCENT",
      discountValue: 20,
      minOrderAmount: 499,
      maxDiscount: 500,
      usageLimit: 500,
      isActive: true,
    },
  });

  await prisma.coupon.upsert({
    where: { code: "MAGIC150" },
    update: {},
    create: {
      code: "MAGIC150",
      description: "Flat ₹150 off on orders above ₹999",
      discountType: "FIXED",
      discountValue: 150,
      minOrderAmount: 999,
      usageLimit: 300,
      isActive: true,
    },
  });

  // 8. Sample Published Celebration Experience
  const firstProd = await prisma.product.findFirst({
    where: { slug: "royal-floral-wedding-website" },
  });

  if (firstProd) {
    const celebration = await prisma.celebration.upsert({
      where: { uniqueSlug: "aarav-ananya-wedding" },
      update: {},
      create: {
        uniqueSlug: "aarav-ananya-wedding",
        userId: customerUser.id,
        productId: firstProd.id,
        templateId: firstProd.templateId,
        title: "Aarav & Ananya's Wedding Celebration",
        occasionType: "Wedding",
        themeKey: "royal-lavender",
        status: "PUBLISHED",
        isPublic: true,
        eventDate: new Date("2027-02-14T18:30:00Z"),
        venue: "The Lavender Courtyard, Udaipur",
        customData: SAMPLE_DEMO_CUSTOM_DATA as unknown as Prisma.InputJsonValue,
        publishedAt: new Date(),
      },
    });

    const wishCount = await prisma.wish.count({
      where: { celebrationId: celebration.id },
    });
    if (wishCount === 0) {
      await prisma.wish.createMany({
        data: [
          {
            celebrationId: celebration.id,
            authorName: "Riya & Kabir",
            message:
              "Wishing you a lifetime of laughter, endless adventures, and lavender sunsets together!",
            cardTheme: "blush-gold",
          },
          {
            celebrationId: celebration.id,
            authorName: "Meera Aunty",
            message:
              "May your love shine brighter with every passing year. So excited to celebrate with you both!",
            cardTheme: "royal-lavender",
          },
        ],
      });
    }

    const gameCount = await prisma.game.count({
      where: { celebrationId: celebration.id },
    });
    if (gameCount === 0) {
      await prisma.game.create({
        data: {
          celebrationId: celebration.id,
          type: "COUPLE_QUIZ",
          title: "How Well Do You Know Aarav & Ananya?",
          config: { questions: SAMPLE_DEMO_CUSTOM_DATA.quizQuestions },
          leaderboard: [
            { name: "Riya", score: 300 },
            { name: "Kabir", score: 200 },
          ],
          isActive: true,
        },
      });
    }
  }

  // 9. Site Settings
  await prisma.siteSetting.upsert({
    where: { key: "site_config" },
    update: {},
    create: {
      key: "site_config",
      value: {
        siteName: "Celebration Treasure",
        tagline: "Every Celebration. One Destination.",
        supportEmail: "support@celebrationtreasure.com",
        heroHeadline: "Make Every Celebration a Memory Worth Keeping.",
        promoBannerText:
          "From heartfelt invitations to interactive celebrations — find everything you need to make your special moments magical!",
      },
    },
  });

  // Suppress unused warning for moderator role
  void modRole;
  void adminUser;
  console.log("Celebration Treasure seed completed.");
}

main()
  .catch((e) => {
    console.error("Seed error:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
