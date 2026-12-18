import { NextRequest, NextResponse } from "next/server";
import { isDatabaseConfigured, prisma } from "@/lib/prisma";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import { newsletterSchema } from "@/lib/validators";

export async function POST(request: NextRequest) {
  const ip = getClientIp(request.headers);
  const rl = checkRateLimit(`newsletter:${ip}`, 10, 60_000);
  if (!rl.allowed) {
    return NextResponse.json({ error: "Too many requests" }, { status: 429 });
  }

  try {
    const body = await request.json();
    const parsed = newsletterSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Valid email required" },
        { status: 400 }
      );
    }

    if (isDatabaseConfigured()) {
      await prisma.newsletterSubscriber.upsert({
        where: { email: parsed.data.email },
        update: { isActive: true },
        create: { email: parsed.data.email, isActive: true },
      });
    }

    return NextResponse.json({
      message: "Welcome to Celebration Club! Use code CELEBRATE20 for 20% off.",
    });
  } catch {
    return NextResponse.json(
      { error: "Unable to process subscription." },
      { status: 500 }
    );
  }
}
