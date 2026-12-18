import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { verifySameOrigin } from "@/lib/csrf";
import { sendTransactionalEmail } from "@/lib/email";
import { isDatabaseConfigured, prisma } from "@/lib/prisma";

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  if (!verifySameOrigin(request)) {
    return NextResponse.json({ error: "Invalid origin" }, { status: 403 });
  }

  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (!isDatabaseConfigured()) {
    return NextResponse.json({ error: "Database unavailable" }, { status: 503 });
  }

  const { id } = await context.params;
  const celebration = await prisma.celebration.findUnique({ where: { id } });
  if (!celebration || (celebration.userId !== user.id && user.role !== "ADMIN")) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  try {
    const body = (await request.json()) as {
      name?: string;
      email?: string;
      role?: "GUEST" | "CO_HOST";
    };
    const name = String(body.name ?? "").trim();
    const email = String(body.email ?? "").trim().toLowerCase();
    if (!name) {
      return NextResponse.json({ error: "Guest name is required" }, { status: 400 });
    }

    const participant = await prisma.participant.create({
      data: {
        celebrationId: id,
        name,
        email: email || null,
        role: body.role === "CO_HOST" ? "CO_HOST" : "GUEST",
      },
    });

    if (email) {
      const shareUrl = `${process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000"}/celebrate/${celebration.uniqueSlug}?invite=${participant.inviteToken}`;
      await sendTransactionalEmail({
        to: email,
        subject: `You're Invited: ${celebration.title}`,
        html: `<p>Hi ${name},</p><p>You've been invited to join <strong>${celebration.title}</strong>! Open your invitation <a href="${shareUrl}">here</a>.</p>`,
      });
    }

    return NextResponse.json({ participant }, { status: 201 });
  } catch {
    return NextResponse.json(
      { error: "Unable to invite participant" },
      { status: 500 }
    );
  }
}
