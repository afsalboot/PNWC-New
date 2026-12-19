import jwt from "jsonwebtoken";
import crypto from "crypto";
import { cookies } from "next/headers";
import connectMongoDB from "@/server/lib/mongodb";
import Session from "@/server/models/Session";
import User from "@/server/models/User";

const COOKIE_NAME = "pnwc_token";
const JWT_ALGORITHM = "HS256";
const JWT_ISSUER = "pnwc-app";
const JWT_AUDIENCE = "pnwc-workspace";

function getJwtSecret() {
  const secret = process.env.JWT_SECRET;
  if (!secret || Buffer.byteLength(secret) < 32) {
    throw new Error("JWT_SECRET must be at least 32 bytes");
  }
  return secret;
}

function hashTokenId(tokenId) {
  return crypto.createHash("sha256").update(tokenId).digest("hex");
}

export async function createAuthSession(user) {
  const tokenId = crypto.randomUUID();
  const token = jwt.sign({}, getJwtSecret(), {
    algorithm: JWT_ALGORITHM,
    audience: JWT_AUDIENCE,
    expiresIn: process.env.JWT_EXPIRES_IN || "8h",
    issuer: JWT_ISSUER,
    jwtid: tokenId,
    subject: user._id.toString(),
  });
  const decoded = jwt.decode(token);
  await Session.create({
    userId: user._id,
    tokenHash: hashTokenId(tokenId),
    expiresAt: new Date(decoded.exp * 1000),
  });
  return token;
}

export function cleanAuthUser(user) {
  return {
    id: user._id?.toString() || user.id,
    name: user.name,
    username: user.username,
    email: user.email,
    phone: user.phone,
    profileImage: user.profileImage,
    role: user.role,
    status: user.status || "Active",
  };
}

function isActiveUser(user) {
  return !["Inactive", "Disabled", "Blocked"].includes(user?.status);
}

export async function getAuthUser() {
  await connectMongoDB();
  const cookieStore = await cookies();
  const token = cookieStore.get(COOKIE_NAME)?.value;

  if (!token || !process.env.JWT_SECRET) {
    return null;
  }

  try {
    const payload = jwt.verify(token, getJwtSecret(), {
      algorithms: [JWT_ALGORITHM],
      audience: JWT_AUDIENCE,
      issuer: JWT_ISSUER,
    });
    if (!payload.sub || !payload.jti) return null;
    // Both lookups at once: every API request waits on this.
    const [session, user] = await Promise.all([
      Session.exists({
        userId: payload.sub,
        tokenHash: hashTokenId(payload.jti),
        revokedAt: null,
        expiresAt: { $gt: new Date() },
      }),
      User.findById(payload.sub).select("-password").lean(),
    ]);
    if (!session || !user || !isActiveUser(user)) {
      return null;
    }
    return cleanAuthUser(user);
  } catch {
    return null;
  }
}

export async function revokeCurrentSession() {
  await connectMongoDB();
  const cookieStore = await cookies();
  const token = cookieStore.get(COOKIE_NAME)?.value;
  if (!token || !process.env.JWT_SECRET) return;

  try {
    const payload = jwt.verify(token, getJwtSecret(), {
      algorithms: [JWT_ALGORITHM],
      audience: JWT_AUDIENCE,
      issuer: JWT_ISSUER,
    });
    if (payload.jti) {
      await Session.updateOne(
        { tokenHash: hashTokenId(payload.jti), revokedAt: null },
        { $set: { revokedAt: new Date() } },
      );
    }
  } catch {
    // Always clear an invalid or expired cookie without revealing verification details.
  }
}

export function setAuthCookie(response, token) {
  response.cookies.set(COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 7,
  });
  return response;
}

export function clearAuthCookie(response) {
  response.cookies.set(COOKIE_NAME, "", {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 0,
  });
  return response;
}

export function requireRole(user, allowedRoles = []) {
  return Boolean(user && allowedRoles.includes(user.role));
}

export function unauthorizedResponse() {
  return Response.json({ message: "Login required" }, { status: 401 });
}

export function forbiddenResponse() {
  return Response.json({ message: "You do not have permission to perform this action" }, { status: 403 });
}

export { isActiveUser };
