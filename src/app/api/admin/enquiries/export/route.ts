import { NextRequest, NextResponse } from "next/server";
import type { EnquiryStatus, Prisma } from "@prisma/client";
import { handlePrismaError, requireAdminApi } from "@/lib/admin/auth";
import { ENQUIRY_STATUSES } from "@/lib/enquiry/validators";
import { prisma } from "@/lib/prisma";

function escapeCsvCell(value: unknown): string {
  const raw = value === null || value === undefined ? "" : String(value);
  // Neutralize spreadsheet formula injection
  const safe = /^[=+\-@\t\r]/.test(raw) ? `'${raw}` : raw;
  return `"${safe.replace(/"/g, '""')}"`;
}

export async function GET(request: NextRequest) {
  const { response } = await requireAdminApi(request);
  if (response) return response;

  try {
    const sp = request.nextUrl.searchParams;
    const statusUpper = (sp.get("status") ?? "").trim().toUpperCase();
    const occasion = (sp.get("occasion") ?? "").trim();
    const search = (sp.get("search") ?? "").trim().slice(0, 120);

    const where: Prisma.EnquiryWhereInput = {};
    if (statusUpper && (ENQUIRY_STATUSES as readonly string[]).includes(statusUpper)) {
      where.status = statusUpper as EnquiryStatus;
    }
    if (occasion) where.occasion = occasion;
    if (search) {
      where.OR = [
        { enquiryNumber: { contains: search, mode: "insensitive" } },
        { fullName: { contains: search, mode: "insensitive" } },
        { email: { contains: search, mode: "insensitive" } },
        { mobileNumber: { contains: search, mode: "insensitive" } },
        { occasion: { contains: search, mode: "insensitive" } },
      ];
    }

    const rows = await prisma.enquiry.findMany({
      where,
      orderBy: { createdAt: "desc" },
      take: 2000,
    });

    const headers = [
      "Enquiry Number",
      "Name",
      "Email",
      "Number",
      "Occasion",
      "Status",
      "Assigned To",
      "Quotation Amount (INR)",
      "Converted Order",
      "Internal Notes",
      "Created At",
    ];

    const lines = [
      headers.map(escapeCsvCell).join(","),
      ...rows.map((r) =>
        [
          r.enquiryNumber,
          r.fullName,
          r.email,
          r.mobileNumber,
          r.occasion,
          r.status,
          r.assignedToName ?? "",
          r.quotationAmount ?? "",
          r.convertedOrderNum ?? "",
          r.internalNotes ?? "",
          r.createdAt.toISOString(),
        ]
          .map(escapeCsvCell)
          .join(",")
      ),
    ];

    const csv = lines.join("\r\n");
    const stamp = new Date().toISOString().slice(0, 10);

    return new NextResponse(csv, {
      status: 200,
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="celebration-enquiries-${stamp}.csv"`,
        "Cache-Control": "no-store",
      },
    });
  } catch (err) {
    return handlePrismaError(err, "Failed to export enquiries.");
  }
}
