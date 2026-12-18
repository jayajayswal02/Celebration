import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { isDatabaseConfigured, prisma } from "@/lib/prisma";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (!isDatabaseConfigured()) {
    return NextResponse.json({ celebrations: [] });
  }

  const celebrations = await prisma.celebration.findMany({
    where: { userId: user.id },
    include: {
      product: { select: { title: true, slug: true } },
      _count: {
        select: { wishes: true, rsvps: true, media: true, participants: true },
      },
    },
    orderBy: { updatedAt: "desc" },
  });

  return NextResponse.json({ celebrations });
}
