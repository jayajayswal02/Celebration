import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { verifySameOrigin } from "@/lib/csrf";
import { isDatabaseConfigured, prisma } from "@/lib/prisma";
import { celebrationUpdateSchema } from "@/lib/validators";

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (!isDatabaseConfigured()) {
    return NextResponse.json({ error: "Database unavailable" }, { status: 503 });
  }

  const celebration = await prisma.celebration.findUnique({
    where: { id },
    include: {
      product: true,
      template: { include: { customizationFields: { orderBy: { displayOrder: "asc" } } } },
      wishes: { orderBy: { createdAt: "desc" } },
      rsvps: { orderBy: { createdAt: "desc" } },
      media: { orderBy: { displayOrder: "asc" } },
      participants: { orderBy: { createdAt: "desc" } },
      games: true,
    },
  });

  if (!celebration) {
    return NextResponse.json({ error: "Celebration not found" }, { status: 404 });
  }
  if (celebration.userId !== user.id && user.role !== "ADMIN") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  return NextResponse.json({ celebration });
}

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  if (!verifySameOrigin(request)) {
    return NextResponse.json({ error: "Invalid request origin" }, { status: 403 });
  }

  const { id } = await context.params;
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (!isDatabaseConfigured()) {
    return NextResponse.json({ error: "Database unavailable" }, { status: 503 });
  }

  const existing = await prisma.celebration.findUnique({ where: { id } });
  if (!existing) {
    return NextResponse.json({ error: "Celebration not found" }, { status: 404 });
  }
  if (existing.userId !== user.id && user.role !== "ADMIN") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  try {
    const body = await request.json();
    const parsed = celebrationUpdateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid customization data" },
        { status: 400 }
      );
    }

    const { title, themeKey, uniqueSlug, eventDate, venue, passcode, isPublic, status, customData } =
      parsed.data;

    if (uniqueSlug && uniqueSlug !== existing.uniqueSlug) {
      const taken = await prisma.celebration.findUnique({
        where: { uniqueSlug },
      });
      if (taken) {
        return NextResponse.json(
          { error: "That custom celebration URL is already taken." },
          { status: 409 }
        );
      }
    }

    const nextStatus = status ?? existing.status;

    const updated = await prisma.celebration.update({
      where: { id },
      data: {
        title,
        themeKey,
        uniqueSlug: uniqueSlug ?? existing.uniqueSlug,
        eventDate: eventDate ? new Date(eventDate) : null,
        venue: venue ?? null,
        passcode: passcode ?? null,
        isPublic: isPublic ?? existing.isPublic,
        status: nextStatus,
        publishedAt:
          nextStatus === "PUBLISHED" && !existing.publishedAt
            ? new Date()
            : existing.publishedAt,
        customData: customData as object,
      },
    });

    return NextResponse.json({ celebration: updated });
  } catch {
    return NextResponse.json(
      { error: "Failed to save celebration changes." },
      { status: 500 }
    );
  }
}
