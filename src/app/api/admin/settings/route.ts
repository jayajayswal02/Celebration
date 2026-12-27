import { NextRequest, NextResponse } from "next/server";
import type { Prisma } from "@prisma/client";
import { handlePrismaError, requireAdminApi, writeAuditLog } from "@/lib/admin/auth";
import { adminSettingsUpdateSchema } from "@/lib/admin/validators";
import { prisma } from "@/lib/prisma";

export async function GET(request: NextRequest) {
  const { response } = await requireAdminApi(request, { fullAdminOnly: true });
  if (response) return response;

  try {
    const rows = await prisma.siteSetting.findMany({ orderBy: { key: "asc" } });
    const settings: Record<string, unknown> = {};
    for (const row of rows) {
      settings[row.key] = row.value;
    }
    return NextResponse.json({ settings });
  } catch (err) {
    return handlePrismaError(err, "Failed to load site settings.");
  }
}

export async function PUT(request: NextRequest) {
  const { admin, response } = await requireAdminApi(request, { fullAdminOnly: true });
  if (response || !admin) return response!;

  try {
    const body = await request.json();
    const parsed = adminSettingsUpdateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid settings payload." }, { status: 400 });
    }

    const entries = Object.entries(parsed.data.settings);
    await prisma.$transaction(
      entries.map(([key, value]) =>
        prisma.siteSetting.upsert({
          where: { key },
          update: { value: value as Prisma.InputJsonValue },
          create: { key, value: value as Prisma.InputJsonValue },
        })
      )
    );

    await writeAuditLog({
      userId: admin.id,
      action: "ADMIN_SETTINGS_UPDATED",
      entityType: "SiteSetting",
      metadata: { keys: entries.map(([k]) => k) },
      request,
    });

    return NextResponse.json({ saved: true, keys: entries.map(([k]) => k) });
  } catch (err) {
    return handlePrismaError(err, "Failed to save site settings.");
  }
}
