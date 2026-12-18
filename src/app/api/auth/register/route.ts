import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import {
  createUserSession,
  hashPassword,
} from "@/lib/auth";
import { verifySameOrigin } from "@/lib/csrf";
import { sendTransactionalEmail } from "@/lib/email";
import { isDatabaseConfigured, prisma } from "@/lib/prisma";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import { registerSchema } from "@/lib/validators";

export async function POST(request: NextRequest) {
  if (!verifySameOrigin(request)) {
    return NextResponse.json({ error: "Invalid request origin" }, { status: 403 });
  }

  const ip = getClientIp(request.headers);
  const rl = checkRateLimit(`register:${ip}`, 10, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Too many registration attempts. Please try again shortly." },
      { status: 429 }
    );
  }

  if (!isDatabaseConfigured()) {
    return NextResponse.json(
      {
        error:
          "Database is not configured yet. Set DATABASE_URL in .env and run Prisma migrations to enable registration.",
      },
      { status: 503 }
    );
  }

  try {
    const body = await request.json();
    const parsed = registerSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid registration input" },
        { status: 400 }
      );
    }

    const { name, email, phone, password } = parsed.data;
    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) {
      return NextResponse.json(
        { error: "An account with this email already exists." },
        { status: 409 }
      );
    }

    const customerRole = await prisma.role.upsert({
      where: { name: "CUSTOMER" },
      update: {},
      create: { name: "CUSTOMER", description: "Standard customer" },
    });

    const passwordHash = await hashPassword(password);
    const verificationToken = crypto.randomBytes(24).toString("hex");

    const user = await prisma.user.create({
      data: {
        name,
        email,
        phone: phone || null,
        passwordHash,
        verificationToken,
        roleId: customerRole.id,
      },
      include: { role: true },
    });

    await prisma.notification.create({
      data: {
        userId: user.id,
        title: "Welcome to Celebration Treasure!",
        message: "Use code CELEBRATE20 at checkout for 20% off your first celebration.",
        type: "PROMO",
        linkUrl: "/explore",
      },
    });

    await prisma.auditLog.create({
      data: {
        userId: user.id,
        action: "USER_REGISTERED",
        entityType: "User",
        entityId: user.id,
        ipAddress: ip,
      },
    });

    const verifyUrl = `${process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000"}/verify-email?token=${verificationToken}`;
    await sendTransactionalEmail({
      to: user.email,
      subject: "Verify your Celebration Treasure account",
      html: `<p>Welcome ${user.name}!</p><p>Verify your email by clicking <a href="${verifyUrl}">here</a>.</p>`,
    });

    const userDto = {
      id: user.id,
      email: user.email,
      name: user.name,
      phone: user.phone,
      avatarUrl: user.avatarUrl,
      role: user.role.name,
      emailVerified: user.emailVerified,
    };

    await createUserSession(userDto, {
      userAgent: request.headers.get("user-agent") ?? undefined,
      ipAddress: ip,
    });

    return NextResponse.json({ user: userDto }, { status: 201 });
  } catch {
    return NextResponse.json(
      { error: "Unable to create account right now." },
      { status: 500 }
    );
  }
}
