import { PrismaClient } from "@prisma/client";

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

function createPrismaClient(): PrismaClient {
  return new PrismaClient({
    log: process.env.NODE_ENV === "development" ? ["error", "warn"] : ["error"],
  });
}

// In dev HMR, recreate the cached client if schema models (like `contact` or `enquiry`) were added after startup.
const existingClient = globalForPrisma.prisma;
const hasLatestModels =
  existingClient !== undefined &&
  typeof (existingClient as unknown as { contact?: { create?: unknown } }).contact?.create ===
    "function" &&
  typeof (existingClient as unknown as { enquiry?: { create?: unknown } }).enquiry?.create ===
    "function";

export const prisma = hasLatestModels ? existingClient : createPrismaClient();

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = prisma;
}

export function isDatabaseConfigured(): boolean {
  const url = process.env.DATABASE_URL;
  return Boolean(
    url &&
      url.trim().length > 0 &&
      !url.includes("USER:PASSWORD@HOST")
  );
}
