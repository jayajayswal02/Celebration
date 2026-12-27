import { NextRequest, NextResponse } from "next/server";
import { requireAdminApi, writeAuditLog } from "@/lib/admin/auth";
import { storeMediaFile } from "@/lib/storage";

export async function POST(request: NextRequest) {
  const { admin, response } = await requireAdminApi(request, { skipDbCheck: true });
  if (response || !admin) return response!;

  try {
    const formData = await request.formData();
    const file = formData.get("file");
    if (!(file instanceof File)) {
      return NextResponse.json({ error: "No file uploaded." }, { status: 400 });
    }
    const result = await storeMediaFile(file);
    await writeAuditLog({
      userId: admin.id,
      action: "ADMIN_MEDIA_UPLOADED",
      entityType: "Media",
      metadata: { url: result.url, provider: result.provider, size: file.size },
      request,
    });
    return NextResponse.json(result, { status: 201 });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Upload failed.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
