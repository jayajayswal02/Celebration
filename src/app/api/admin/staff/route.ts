import { NextRequest, NextResponse } from "next/server";
import { handlePrismaError, requireAdminApi, writeAuditLog } from "@/lib/admin/auth";
import { adminStaffCreateSchema } from "@/lib/admin/validators";
import { hashPassword } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET(request: NextRequest) {
  const { response } = await requireAdminApi(request, { fullAdminOnly: true });
  if (response) return response;

  try {
    const items = await prisma.user.findMany({
      where: { role: { name: { in: ["ADMIN", "MODERATOR"] } } },
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        isActive: true,
        emailVerified: true,
        createdAt: true,
        role: { select: { name: true, description: true } },
      },
      orderBy: { createdAt: "desc" },
    });
    return NextResponse.json({ items });
  } catch (err) {
    return handlePrismaError(err, "Failed to load admin staff.");
  }
}

export async function POST(request: NextRequest) {
  const { admin, response } = await requireAdminApi(request, { fullAdminOnly: true });
  if (response || !admin) return response!;

  try {
    const body = await request.json();
    const parsed = adminStaffCreateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid staff details" },
        { status: 400 }
      );
    }

    const roleRecord = await prisma.role.upsert({
      where: { name: parsed.data.role },
      update: {},
      create: {
        name: parsed.data.role,
        description:
          parsed.data.role === "ADMIN" ? "Full platform administrator" : "Content moderator",
      },
    });

    const passwordHash = await hashPassword(parsed.data.password);
    const staff = await prisma.user.create({
      data: {
        name: parsed.data.name,
        email: parsed.data.email,
        phone: parsed.data.phone ?? null,
        passwordHash,
        emailVerified: true,
        isActive: true,
        roleId: roleRecord.id,
      },
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        isActive: true,
        createdAt: true,
        role: { select: { name: true } },
      },
    });

    await writeAuditLog({
      userId: admin.id,
      action: "ADMIN_STAFF_CREATED",
      entityType: "User",
      entityId: staff.id,
      metadata: { email: staff.email, role: parsed.data.role },
      request,
    });

    return NextResponse.json({ staff }, { status: 201 });
  } catch (err) {
    return handlePrismaError(err, "Failed to create staff member.");
  }
}
