import { notFound, redirect } from "next/navigation";
import { CustomizationStudio } from "@/components/CelebrationEngine/CustomizationStudio";
import { getCurrentUser } from "@/lib/auth";
import { isDatabaseConfigured, prisma } from "@/lib/prisma";
import type { CelebrationCustomData } from "@/types";

export const dynamic = "force-dynamic";

export default async function CustomizeCelebrationPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (!isDatabaseConfigured()) notFound();

  const { id } = await params;
  const celebration = await prisma.celebration.findUnique({ where: { id } });
  if (!celebration) notFound();
  if (celebration.userId !== user.id && user.role !== "ADMIN") {
    redirect("/dashboard");
  }

  return (
    <CustomizationStudio
      celebration={{
        id: celebration.id,
        uniqueSlug: celebration.uniqueSlug,
        title: celebration.title,
        occasionType: celebration.occasionType,
        themeKey: celebration.themeKey,
        status: celebration.status,
        isPublic: celebration.isPublic,
        passcode: celebration.passcode,
        eventDate: celebration.eventDate?.toISOString() ?? null,
        venue: celebration.venue,
        customData: (celebration.customData ?? {}) as CelebrationCustomData,
      }}
    />
  );
}
