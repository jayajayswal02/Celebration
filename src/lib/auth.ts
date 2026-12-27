import crypto from "crypto";
import bcrypt from "bcryptjs";
import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";
import { isDatabaseConfigured, prisma } from "@/lib/prisma";
import type { AuthUserDTO, RoleName } from "@/types";

export const AUTH_COOKIE_NAME = "ct_session";
export const GUEST_CART_COOKIE = "ct_guest_cart";

const SESSION_DURATION_MS = 7 * 24 * 60 * 60 * 1000;

function getJwtSecret(): Uint8Array {
  const secret =
    process.env.JWT_SECRET ??
    "dev-only-celebration-treasure-fallback-secret-change-in-production";
  return new TextEncoder().encode(secret);
}

export async function hashPassword(plain: string): Promise<string> {
  return bcrypt.hash(plain, 12);
}

export async function verifyPassword(
  plain: string,
  hash: string
): Promise<boolean> {
  return bcrypt.compare(plain, hash);
}

export function hashToken(token: string): string {
  return crypto.createHash("sha256").update(token).digest("hex");
}

export interface JwtSessionPayload {
  sub: string;
  email: string;
  role: RoleName;
  sid?: string;
}

export async function signSessionJwt(
  payload: JwtSessionPayload
): Promise<string> {
  return new SignJWT({
    email: payload.email,
    role: payload.role,
    sid: payload.sid,
  })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(payload.sub)
    .setIssuedAt()
    .setExpirationTime("7d")
    .sign(getJwtSecret());
}

export async function verifySessionJwt(
  token: string
): Promise<JwtSessionPayload | null> {
  try {
    const { payload } = await jwtVerify(token, getJwtSecret());
    if (!payload.sub || typeof payload.email !== "string") return null;
    return {
      sub: payload.sub,
      email: payload.email,
      role: (payload.role as RoleName) ?? "CUSTOMER",
      sid: typeof payload.sid === "string" ? payload.sid : undefined,
    };
  } catch {
    return null;
  }
}

export async function createUserSession(
  user: AuthUserDTO,
  meta?: { userAgent?: string; ipAddress?: string }
): Promise<string> {
  const sessionId = crypto.randomUUID();
  const token = await signSessionJwt({
    sub: user.id,
    email: user.email,
    role: user.role,
    sid: sessionId,
  });

  if (isDatabaseConfigured()) {
    try {
      await prisma.session.create({
        data: {
          id: sessionId,
          userId: user.id,
          tokenHash: hashToken(token),
          userAgent: meta?.userAgent?.slice(0, 250),
          ipAddress: meta?.ipAddress?.slice(0, 64),
          expiresAt: new Date(Date.now() + SESSION_DURATION_MS),
        },
      });
    } catch {
      // Allow stateless JWT fallback if DB session insert fails during setup
    }
  }

  const cookieStore = await cookies();
  cookieStore.set(AUTH_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SESSION_DURATION_MS / 1000,
  });

  return token;
}

export async function revokeCurrentSession(): Promise<void> {
  const cookieStore = await cookies();
  const token = cookieStore.get(AUTH_COOKIE_NAME)?.value;

  if (token && isDatabaseConfigured()) {
    try {
      await prisma.session.updateMany({
        where: { tokenHash: hashToken(token), revokedAt: null },
        data: { revokedAt: new Date() },
      });
    } catch {
      // ignore if DB not yet initialized
    }
  }

  cookieStore.delete(AUTH_COOKIE_NAME);
}

export async function getCurrentUser(): Promise<AuthUserDTO | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(AUTH_COOKIE_NAME)?.value;
  if (!token) return null;

  const claims = await verifySessionJwt(token);
  if (!claims) return null;

  if (isDatabaseConfigured()) {
    try {
      const session = await prisma.session.findUnique({
        where: { tokenHash: hashToken(token) },
        include: {
          user: {
            include: { role: true },
          },
        },
      });

      if (session) {
        if (session.revokedAt || session.expiresAt < new Date()) {
          return null;
        }
        if (!session.user.isActive) return null;
        return {
          id: session.user.id,
          email: session.user.email,
          name: session.user.name,
          phone: session.user.phone,
          avatarUrl: session.user.avatarUrl,
          role: session.user.role.name,
          emailVerified: session.user.emailVerified,
        };
      }

      const user = await prisma.user.findUnique({
        where: { id: claims.sub },
        include: { role: true },
      });
      if (!user || !user.isActive) return null;
      return {
        id: user.id,
        email: user.email,
        name: user.name,
        phone: user.phone,
        avatarUrl: user.avatarUrl,
        role: user.role.name,
        emailVerified: user.emailVerified,
      };
    } catch {
      if (
        process.env.NODE_ENV !== "production" &&
        claims.role === "ADMIN" &&
        claims.email ===
          (process.env.ADMIN_DEMO_EMAIL ?? "admin@celebrationtreasure.com")
      ) {
        return {
          id: claims.sub,
          email: claims.email,
          name: "Aarav (Platform Admin)",
          phone: null,
          avatarUrl: null,
          role: "ADMIN",
          emailVerified: true,
        };
      }
      return null;
    }
  }

  return null;
}

export async function requireAuth(): Promise<AuthUserDTO> {
  const user = await getCurrentUser();
  if (!user) {
    throw new Error("UNAUTHORIZED");
  }
  return user;
}

export async function requireAdmin(): Promise<AuthUserDTO> {
  const user = await requireAuth();
  if (user.role !== "ADMIN" && user.role !== "MODERATOR") {
    throw new Error("FORBIDDEN");
  }
  return user;
}
