import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { verifySameOrigin } from "@/lib/csrf";
import { isDatabaseConfigured, prisma } from "@/lib/prisma";
import { getClientIp } from "@/lib/rate-limit";
import type { Prisma } from "@prisma/client";
import type { AuthUserDTO } from "@/types";

export interface AdminAuthResult {
  admin: AuthUserDTO | null;
  response: NextResponse | null;
}

export async function requireAdminApi(
  request: NextRequest,
  options?: { fullAdminOnly?: boolean; skipDbCheck?: boolean; skipOriginCheck?: boolean }
): Promise<AdminAuthResult> {
  const isMutation =
    request.method === "POST" ||
    request.method === "PATCH" ||
    request.method === "PUT" ||
    request.method === "DELETE";

  if (isMutation && !options?.skipOriginCheck && !verifySameOrigin(request)) {
    return {
      admin: null,
      response: NextResponse.json({ error: "Invalid request origin" }, { status: 403 }),
    };
  }

  try {
    const admin = await requireAdmin();
    if (options?.fullAdminOnly && admin.role !== "ADMIN") {
      return {
        admin: null,
        response: NextResponse.json(
          { error: "Administrator privileges required for this action." },
          { status: 403 }
        ),
      };
    }

    if (
      !options?.skipDbCheck &&
      request.method !== "GET" &&
      !isDatabaseConfigured()
    ) {
      return {
        admin: null,
        response: NextResponse.json(
          { error: "Database is not configured. Set DATABASE_URL in .env to manage data." },
          { status: 503 }
        ),
      };
    }

    return { admin, response: null };
  } catch (err) {
    const msg = err instanceof Error ? err.message : "";
    if (msg === "UNAUTHORIZED") {
      return {
        admin: null,
        response: NextResponse.json({ error: "Unauthorized" }, { status: 401 }),
      };
    }
    return {
      admin: null,
      response: NextResponse.json({ error: "Forbidden" }, { status: 403 }),
    };
  }
}

export async function writeAuditLog(params: {
  userId: string;
  action: string;
  entityType: string;
  entityId?: string | null;
  metadata?: Prisma.InputJsonValue;
  request?: NextRequest;
}): Promise<void> {
  if (!isDatabaseConfigured()) return;
  try {
    await prisma.auditLog.create({
      data: {
        userId: params.userId,
        action: params.action,
        entityType: params.entityType,
        entityId: params.entityId ?? null,
        metadata: params.metadata,
        ipAddress: params.request ? getClientIp(params.request.headers) : null,
      },
    });
  } catch {
    // Do not break the main operation if audit logging fails
  }
}

export interface ListQueryParams {
  search: string;
  status: string;
  category: string;
  type: string;
  sortBy: string;
  sortOrder: "asc" | "desc";
  page: number;
  limit: number;
  skip: number;
}

export function parseListParams(searchParams: URLSearchParams): ListQueryParams {
  const page = Math.max(1, Number.parseInt(searchParams.get("page") ?? "1", 10) || 1);
  const limit = Math.min(
    100,
    Math.max(1, Number.parseInt(searchParams.get("limit") ?? "12", 10) || 12)
  );
  const sortOrder = searchParams.get("sortOrder") === "asc" ? "asc" : "desc";
  return {
    search: (searchParams.get("search") ?? "").trim().slice(0, 120),
    status: (searchParams.get("status") ?? "").trim(),
    category: (searchParams.get("category") ?? "").trim(),
    type: (searchParams.get("type") ?? "").trim(),
    sortBy: (searchParams.get("sortBy") ?? "createdAt").trim(),
    sortOrder,
    page,
    limit,
    skip: (page - 1) * limit,
  };
}

export function handlePrismaError(err: unknown, fallbackMessage: string): NextResponse {
  const code =
    typeof err === "object" && err !== null && "code" in err
      ? String((err as { code?: unknown }).code)
      : "";
  const message =
    err instanceof Error
      ? err.message
      : typeof err === "object" && err !== null && "message" in err
        ? String((err as { message?: unknown }).message)
        : "";
  const databaseUnavailable =
    !isDatabaseConfigured() ||
    code === "P1001" ||
    code === "P1002" ||
    code === "P2021" ||
    /can't reach database|database server|name resolution|ENOTFOUND|ECONNREFUSED/i.test(message);

  if (databaseUnavailable) {
    return NextResponse.json({
      dbConfigured: false,
      items: [],
      total: 0,
      page: 1,
      limit: 12,
      totalPages: 1,
      unreadCount: 0,
      activeRooms: [],
      settings: {},
    });
  }
  if (code === "P2002") {
    return NextResponse.json(
      { error: "A record with that unique value (slug/code/email) already exists." },
      { status: 409 }
    );
  }
  if (code === "P2025") {
    return NextResponse.json({ error: "Record not found." }, { status: 404 });
  }
  if (code === "P2003") {
    return NextResponse.json(
      { error: "Cannot remove this record because other items reference it." },
      { status: 409 }
    );
  }
  return NextResponse.json({ error: fallbackMessage }, { status: 500 });
}
