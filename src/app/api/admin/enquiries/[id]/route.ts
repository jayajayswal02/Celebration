import { NextRequest, NextResponse } from "next/server";
import type { Prisma } from "@prisma/client";
import { handlePrismaError, requireAdminApi, writeAuditLog } from "@/lib/admin/auth";
import {
  adminEnquiryPatchSchema,
  ENQUIRY_STATUS_LABELS,
  type EnquiryHistoryEntry,
  type EnquiryStatusValue,
} from "@/lib/enquiry/validators";
import { prisma } from "@/lib/prisma";

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { admin, response } = await requireAdminApi(request);
  if (response || !admin) return response!;
  const { id } = await context.params;

  try {
    const body = await request.json();
    const parsed = adminEnquiryPatchSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid enquiry update." },
        { status: 400 }
      );
    }

    const existing = await prisma.enquiry.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ error: "Enquiry not found." }, { status: 404 });
    }

    const existingHistory = Array.isArray(existing.history)
      ? (existing.history as unknown as EnquiryHistoryEntry[])
      : [];
    const additions: EnquiryHistoryEntry[] = [];
    const nowIso = new Date().toISOString();

    if (parsed.data.status && parsed.data.status !== existing.status) {
      additions.push({
        id: `evt_${Date.now()}_st`,
        action: "Status Updated",
        actor: admin.name,
        timestamp: nowIso,
        detail: `${ENQUIRY_STATUS_LABELS[existing.status as EnquiryStatusValue]} → ${
          ENQUIRY_STATUS_LABELS[parsed.data.status]
        }`,
      });
    }

    if (
      parsed.data.assignedToName !== undefined &&
      parsed.data.assignedToName !== existing.assignedToName
    ) {
      additions.push({
        id: `evt_${Date.now()}_as`,
        action: "Staff Assignment Updated",
        actor: admin.name,
        timestamp: nowIso,
        detail: parsed.data.assignedToName
          ? `Assigned to ${parsed.data.assignedToName}`
          : "Unassigned",
      });
    }

    if (
      parsed.data.internalNotes !== undefined &&
      parsed.data.internalNotes !== existing.internalNotes
    ) {
      additions.push({
        id: `evt_${Date.now()}_nt`,
        action: "Internal Note Updated",
        actor: admin.name,
        timestamp: nowIso,
        detail: parsed.data.internalNotes
          ? parsed.data.internalNotes.slice(0, 140)
          : "Cleared internal note",
      });
    }

    const enquiry = await prisma.enquiry.update({
      where: { id },
      data: {
        ...parsed.data,
        history: [...existingHistory, ...additions] as unknown as Prisma.InputJsonValue,
      },
    });

    await writeAuditLog({
      userId: admin.id,
      action: "ADMIN_ENQUIRY_UPDATED",
      entityType: "Enquiry",
      entityId: id,
      metadata: {
        enquiryNumber: enquiry.enquiryNumber,
        status: enquiry.status,
        assignedToName: enquiry.assignedToName,
      },
      request,
    });

    return NextResponse.json({ enquiry });
  } catch (err) {
    return handlePrismaError(err, "Failed to update enquiry.");
  }
}

export async function DELETE(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { admin, response } = await requireAdminApi(request, { fullAdminOnly: true });
  if (response || !admin) return response!;
  const { id } = await context.params;

  try {
    await prisma.enquiry.delete({ where: { id } });
    await writeAuditLog({
      userId: admin.id,
      action: "ADMIN_ENQUIRY_DELETED",
      entityType: "Enquiry",
      entityId: id,
      request,
    });
    return NextResponse.json({ deleted: true });
  } catch (err) {
    return handlePrismaError(err, "Failed to delete enquiry.");
  }
}
