import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { verifySameOrigin } from "@/lib/csrf";
import { isDatabaseConfigured, prisma } from "@/lib/prisma";

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  if (!verifySameOrigin(request)) {
    return NextResponse.json({ error: "Invalid origin" }, { status: 403 });
  }
  const { id } = await context.params;
  try {
    const admin = await requireAdmin();
    if (!isDatabaseConfigured()) {
      return NextResponse.json({ error: "Database unavailable" }, { status: 503 });
    }

    const body = (await request.json()) as {
      status?: "DRAFT" | "PUBLISHED" | "ARCHIVED" | "FLAGGED";
    };
    if (!body.status) {
      return NextResponse.json({ error: "Missing status" }, { status: 400 });
    }

    const updated = await prisma.celebration.update({
      where: { id },
      data: { status: body.status },
    });

    await prisma.auditLog.create({
      data: {
        userId: admin.id,
        action: `ADMIN_CELEBRATION_${body.status}`,
        entityType: "Celebration",
        entityId: id,
      },
    });

    return NextResponse.json({ celebration: updated });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "";
    if (msg === "UNAUTHORIZED") return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    if (msg === "FORBIDDEN") return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    return NextResponse.json({ error: "Failed to moderate celebration" }, { status: 500 });
  }
}
