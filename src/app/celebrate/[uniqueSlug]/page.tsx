import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CelebrationExperienceRenderer } from "@/components/CelebrationEngine/CelebrationExperienceRenderer";
import { SAMPLE_DEMO_CUSTOM_DATA } from "@/config/catalog-data";
import { getCurrentUser } from "@/lib/auth";
import { isDatabaseConfigured, prisma } from "@/lib/prisma";
import type { CelebrationCustomData } from "@/types";
import styles from "./CelebratePage.module.css";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ uniqueSlug: string }>;
}): Promise<Metadata> {
  const { uniqueSlug } = await params;
  if (isDatabaseConfigured()) {
    try {
      const cel = await prisma.celebration.findUnique({
        where: { uniqueSlug },
      });
      if (cel) {
        return {
          title: cel.title,
          description: `Join ${cel.title} on Celebration Treasure — share wishes, RSVP, and explore memories.`,
        };
      }
    } catch {
      // ignore
    }
  }
  return {
    title: "Aarav & Ananya's Celebration",
    description: "Interactive celebration experience on Celebration Treasure.",
  };
}

export default async function CelebratePage({
  params,
}: {
  params: Promise<{ uniqueSlug: string }>;
}) {
  const { uniqueSlug } = await params;
  const currentUser = await getCurrentUser();

  if (isDatabaseConfigured()) {
    try {
      const cel = await prisma.celebration.findUnique({
        where: { uniqueSlug },
        include: {
          wishes: {
            where: { isApproved: true },
            orderBy: { createdAt: "desc" },
          },
          media: {
            where: { isApproved: true },
            orderBy: { displayOrder: "asc" },
          },
          games: { where: { isActive: true } },
        },
      });

      if (cel) {
        const isOwnerOrAdmin =
          currentUser &&
          (currentUser.id === cel.userId || currentUser.role === "ADMIN");

        if (cel.status !== "PUBLISHED" && !isOwnerOrAdmin) {
          notFound();
        }

        await prisma.celebration.update({
          where: { id: cel.id },
          data: { viewCount: { increment: 1 } },
        });

        const primaryGame = cel.games[0];
        const leaderboard = Array.isArray(primaryGame?.leaderboard)
          ? (primaryGame.leaderboard as Array<{ name: string; score: number }>)
          : [];

        return (
          <div className={`ct-container ${styles.wrapper}`}>
            {cel.status !== "PUBLISHED" && (
              <div className={styles.draftBanner}>
                <span>Previewing Draft Mode — only visible to you.</span>
                <Link href={`/dashboard/celebrations/${cel.id}`}>
                  Edit &amp; Publish
                </Link>
              </div>
            )}
            <CelebrationExperienceRenderer
              celebrationId={cel.id}
              title={cel.title}
              occasionType={cel.occasionType}
              themeKey={cel.themeKey}
              eventDate={cel.eventDate?.toISOString() ?? null}
              venue={cel.venue}
              passcode={isOwnerOrAdmin ? null : cel.passcode}
              customData={(cel.customData ?? {}) as CelebrationCustomData}
              initialWishes={cel.wishes.map((w) => ({
                id: w.id,
                authorName: w.authorName,
                message: w.message,
                cardTheme: w.cardTheme,
                createdAt: w.createdAt.toISOString(),
              }))}
              initialMedia={cel.media.map((m) => ({
                id: m.id,
                type: m.type,
                url: m.url,
                caption: m.caption,
              }))}
              initialLeaderboard={leaderboard}
            />
          </div>
        );
      }
    } catch {
      // Fallback for sample celebration when DB is unseeded
    }
  }

  // Built-in showcase experience so /celebrate/aarav-ananya-wedding always works cleanly
  if (uniqueSlug === "aarav-ananya-wedding") {
    return (
      <div className={`ct-container ${styles.wrapper}`}>
        <div className={styles.demoNotice}>
          <span>Interactive Showcase Celebration</span>
          <Link href="/products/royal-floral-wedding-website">
            Get This Template
          </Link>
        </div>
        <CelebrationExperienceRenderer
          celebrationId="demo-aarav-ananya"
          title="Aarav & Ananya's Wedding Celebration"
          occasionType="Wedding"
          themeKey="royal-lavender"
          eventDate="2027-02-14T18:30:00Z"
          venue="The Lavender Courtyard, Udaipur"
          customData={SAMPLE_DEMO_CUSTOM_DATA}
          initialWishes={[
            {
              id: "w-demo-1",
              authorName: "Riya & Kabir",
              message:
                "Wishing you a lifetime of laughter, golden sunsets, and unforgettable memories!",
            },
            {
              id: "w-demo-2",
              authorName: "Meera Aunty",
              message:
                "May your love shine brighter every single year. So thrilled to celebrate with you!",
            },
          ]}
          initialMedia={[
            {
              id: "m-demo-1",
              type: "IMAGE",
              url: "/images/occasions/wedding.svg",
              caption: "Our golden rings",
            },
            {
              id: "m-demo-2",
              type: "IMAGE",
              url: "/images/occasions/rose-day.jpg",
              caption: "Engagement roses",
            },
            {
              id: "m-demo-3",
              type: "IMAGE",
              url: "/images/occasions/anniversary.svg",
              caption: "Forever bouquet",
            },
          ]}
          initialLeaderboard={[
            { name: "Riya", score: 300 },
            { name: "Kabir", score: 200 },
          ]}
          isDemoMode
        />
      </div>
    );
  }

  notFound();
}
