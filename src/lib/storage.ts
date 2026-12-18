import crypto from "crypto";
import fs from "fs/promises";
import path from "path";

const ALLOWED_MIME_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
  "video/mp4",
  "video/webm",
]);

const MAX_FILE_BYTES = 10 * 1024 * 1024; // 10 MB

export interface UploadResult {
  url: string;
  provider: "cloudinary" | "local";
}

export async function storeMediaFile(file: File): Promise<UploadResult> {
  if (!ALLOWED_MIME_TYPES.has(file.type)) {
    throw new Error("Unsupported file format. Allowed: JPG, PNG, WEBP, GIF, MP4, WEBM.");
  }
  if (file.size > MAX_FILE_BYTES) {
    throw new Error("File exceeds the 10 MB upload limit.");
  }

  const provider = process.env.STORAGE_PROVIDER ?? "local";
  const cloudName = process.env.CLOUDINARY_CLOUD_NAME;
  const apiKey = process.env.CLOUDINARY_API_KEY;
  const apiSecret = process.env.CLOUDINARY_API_SECRET;

  if (provider === "cloudinary" && cloudName && apiKey && apiSecret) {
    const timestamp = Math.floor(Date.now() / 1000).toString();
    const signature = crypto
      .createHash("sha1")
      .update(`folder=celebration-treasure&timestamp=${timestamp}${apiSecret}`)
      .digest("hex");

    const formData = new FormData();
    formData.append("file", file);
    formData.append("folder", "celebration-treasure");
    formData.append("timestamp", timestamp);
    formData.append("api_key", apiKey);
    formData.append("signature", signature);

    const resourceType = file.type.startsWith("video/") ? "video" : "image";
    const res = await fetch(
      `https://api.cloudinary.com/v1_1/${cloudName}/${resourceType}/upload`,
      { method: "POST", body: formData }
    );
    if (!res.ok) {
      throw new Error("Cloudinary upload failed.");
    }
    const payload = (await res.json()) as { secure_url: string };
    return { url: payload.secure_url, provider: "cloudinary" };
  }

  // Local safe storage inside public/uploads
  const ext = file.name.split(".").pop()?.replace(/[^a-zA-Z0-9]/g, "") || "bin";
  const filename = `${crypto.randomUUID()}.${ext}`;
  const uploadsDir = path.join(process.cwd(), "public", "uploads");
  await fs.mkdir(uploadsDir, { recursive: true });
  const buffer = Buffer.from(await file.arrayBuffer());
  await fs.writeFile(path.join(uploadsDir, filename), buffer);

  return {
    url: `/uploads/${filename}`,
    provider: "local",
  };
}
