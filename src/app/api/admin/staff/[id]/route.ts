import { NextRequest, NextResponse } from "next/server";
import { handlePrismaError, requireAdminApi, writeAuditLog } from "@/lib/admin/auth";
import { adminStaffPatchSchema } from "@/lib/admin/validators";
import { prisma } from "@/lib/prisma";

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { admin, response } = await requireAdminApi(request, { fullAdminOnly: true });
  if (response || !admin) return response!;
  const { id } = await context.params;

  if (id === admin.id) {
    return NextResponse.json(
      { error: "You cannot modify or deactivate your own administrator account here." },
      { status: 400 }
    );
  }

  try {
    const body = await request.json();
    const parsed = adminStaffPatchSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid staff update." }, { status: 400 });
    }

    let roleId: string | undefined;
    if (parsed.data.role) {
      const roleRec = await prisma.role.upsert({
        where: { name: parsed.data.role },
        update: {},
        create: { name: parsed.data.role },
      });
      roleId = roleRec.id;
    }

    const staff = await prisma.user.update({
      where: { id },
      data: {
        ...(roleId ? { roleId } : {}),
        ...(typeof parsed.data.isActive === "boolean" ? { isActive: parsed.data.isActive } : {}),
      },
      select: {
        id: true,
        name: true,
        email: true,
        isActive: true,
        role: { select: { name: true } },
      },
    });

    await writeAuditLog({
      userId: admin.id,
      action: "ADMIN_STAFF_UPDATED",
      entityType: "User",
      entityId: id,
      metadata: parsed.data,
      request,
    });

    return NextResponse.json({ staff });
  } catch (err) {
    return handlePrismaError(err, "Failed to update staff member.");
  }
}
