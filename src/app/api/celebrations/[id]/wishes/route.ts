import { NextRequest, NextResponse } from "next/server";
import { isDatabaseConfigured, prisma } from "@/lib/prisma";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import { wishCreateSchema } from "@/lib/validators";

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const ip = getClientIp(request.headers);
  const rl = checkRateLimit(`wish:${ip}`, 15, 60_000);
  if (!rl.allowed) {
    return NextResponse.json({ error: "Too many wishes submitted. Please wait." }, { status: 429 });
  }

  const { id } = await context.params;
  try {
    const body = await request.json();
    const parsed = wishCreateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid wish" },
        { status: 400 }
      );
    }

    if (!isDatabaseConfigured() || id.startsWith("demo-")) {
      return NextResponse.json({
        wish: {
          id: `wish-${Date.now()}`,
          authorName: parsed.data.authorName,
          message: parsed.data.message,
          cardTheme: parsed.data.cardTheme ?? "blush-gold",
          createdAt: new Date().toISOString(),
        },
        persisted: false,
      });
    }

    const celebration = await prisma.celebration.findUnique({ where: { id } });
    if (!celebration || celebration.status !== "PUBLISHED") {
      return NextResponse.json({ error: "Celebration unavailable" }, { status: 404 });
    }

    const wish = await prisma.wish.create({
      data: {
        celebrationId: id,
        authorName: parsed.data.authorName,
        authorEmail: parsed.data.authorEmail || null,
        message: parsed.data.message,
        cardTheme: parsed.data.cardTheme ?? "blush-gold",
      },
    });

    return NextResponse.json({ wish, persisted: true }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Unable to post wish" }, { status: 500 });
  }
}
