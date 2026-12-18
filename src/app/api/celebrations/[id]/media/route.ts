import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { isDatabaseConfigured, prisma } from "@/lib/prisma";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import { storeMediaFile } from "@/lib/storage";

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const ip = getClientIp(request.headers);
  const rl = checkRateLimit(`media:${ip}`, 10, 60_000);
  if (!rl.allowed) {
    return NextResponse.json({ error: "Too many uploads" }, { status: 429 });
  }

  const { id } = await context.params;
  const user = await getCurrentUser();

  try {
    const formData = await request.formData();
    const file = formData.get("file");
    const caption = String(formData.get("caption") ?? "").trim().slice(0, 200);

    if (!(file instanceof File)) {
      return NextResponse.json({ error: "Please select a valid image or video file." }, { status: 400 });
    }

    const uploaded = await storeMediaFile(file);
    const mediaType = file.type.startsWith("video/") ? "VIDEO" : "IMAGE";

    if (!isDatabaseConfigured() || id.startsWith("demo-")) {
      return NextResponse.json({
        media: {
          id: `media-${Date.now()}`,
          type: mediaType,
          url: uploaded.url,
          caption,
        },
        persisted: false,
      });
    }

    const celebration = await prisma.celebration.findUnique({ where: { id } });
    if (!celebration) {
      return NextResponse.json({ error: "Celebration not found" }, { status: 404 });
    }

    const saved = await prisma.media.create({
      data: {
        celebrationId: id,
        uploadedByUserId: user?.id ?? null,
        type: mediaType,
        url: uploaded.url,
        caption: caption || null,
      },
    });

    return NextResponse.json({ media: saved, persisted: true }, { status: 201 });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Upload failed";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
