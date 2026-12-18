import { NextRequest, NextResponse } from "next/server";
import { isDatabaseConfigured, prisma } from "@/lib/prisma";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import { rsvpCreateSchema } from "@/lib/validators";

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const ip = getClientIp(request.headers);
  const rl = checkRateLimit(`rsvp:${ip}`, 15, 60_000);
  if (!rl.allowed) {
    return NextResponse.json({ error: "Too many RSVP attempts." }, { status: 429 });
  }

  const { id } = await context.params;
  try {
    const body = await request.json();
    const parsed = rsvpCreateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid RSVP data" },
        { status: 400 }
      );
    }

    if (!isDatabaseConfigured() || id.startsWith("demo-")) {
      return NextResponse.json({
        rsvp: {
          id: `rsvp-${Date.now()}`,
          ...parsed.data,
          createdAt: new Date().toISOString(),
        },
        persisted: false,
      });
    }

    const celebration = await prisma.celebration.findUnique({ where: { id } });
    if (!celebration || celebration.status !== "PUBLISHED") {
      return NextResponse.json({ error: "Celebration unavailable" }, { status: 404 });
    }

    const rsvp = await prisma.rSVP.create({
      data: {
        celebrationId: id,
        guestName: parsed.data.guestName,
        guestEmail: parsed.data.guestEmail,
        guestPhone: parsed.data.guestPhone || null,
        attendingStatus: parsed.data.attendingStatus,
        guestCount: parsed.data.guestCount,
        dietaryNotes: parsed.data.dietaryNotes || null,
        message: parsed.data.message || null,
      },
    });

    return NextResponse.json({ rsvp, persisted: true }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Unable to record RSVP" }, { status: 500 });
  }
}
