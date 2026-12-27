import { NextRequest, NextResponse } from "next/server";
import { handlePrismaError, requireAdminApi } from "@/lib/admin/auth";
import { prisma } from "@/lib/prisma";

export async function GET(request: NextRequest) {
  const { admin, response } = await requireAdminApi(request);
  if (response || !admin) return response!;

  try {
    const items = await prisma.notification.findMany({
      where: { userId: admin.id },
      orderBy: { createdAt: "desc" },
      take: 25,
    });
    return NextResponse.json({
      items,
      unreadCount: items.filter((n) => !n.isRead).length,
    });
  } catch (err) {
    return handlePrismaError(err, "Failed to load notifications.");
  }
}

export async function PATCH(request: NextRequest) {
  const { admin, response } = await requireAdminApi(request);
  if (response || !admin) return response!;

  try {
    const body = (await request.json().catch(() => ({}))) as { id?: string; all?: boolean };
    if (body.id) {
      await prisma.notification.updateMany({
        where: { id: body.id, userId: admin.id },
        data: { isRead: true },
      });
    } else {
      await prisma.notification.updateMany({
        where: { userId: admin.id, isRead: false },
        data: { isRead: true },
      });
    }
    return NextResponse.json({ ok: true });
  } catch (err) {
    return handlePrismaError(err, "Failed to update notifications.");
  }
}
