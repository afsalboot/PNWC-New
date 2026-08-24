import bcrypt from "bcryptjs";
import { NextResponse } from "next/server";
import connectMongoDB from "@/server/lib/mongodb";
import { cleanAuthUser, createAuthSession, isActiveUser, setAuthCookie } from "@/server/lib/auth";
import { getClientIp, rateLimitResponse } from "@/server/lib/rateLimit";
import User from "@/server/models/User";

const DUMMY_PASSWORD_HASH = "$2b$12$Knwdim1XB6c6AxpF4DzuXOgKz0gXFL7kB1qrDJOCDNNTKNAnzkNNS";

export async function POST(request) {
  await connectMongoDB();
  const payload = await request.json().catch(() => ({}));
  const username = String(payload.username || payload.email || "").trim().toLowerCase();
  const clientIp = getClientIp(request);
  const ipLimit = await rateLimitResponse({ scope: "login-ip", identifier: clientIp, limit: 20, windowMs: 15 * 60_000 });
  if (ipLimit) return ipLimit;
  const accountLimit = await rateLimitResponse({ scope: "login-account", identifier: username || "missing", limit: 8, windowMs: 15 * 60_000 });
  if (accountLimit) return accountLimit;
  if (!username || typeof payload.password !== "string" || payload.password.length > 256) {
    return NextResponse.json({ message: "Invalid login details" }, { status: 401 });
  }
  const user = await User.findOne({ username }).select("+password").lean();

  const isValidPassword = await bcrypt.compare(payload.password, user?.password || DUMMY_PASSWORD_HASH);
  if (!user || !isActiveUser(user) || !isValidPassword) {
    return NextResponse.json({ message: "Invalid login details" }, { status: 401 });
  }

  const token = await createAuthSession(user);
  const response = NextResponse.json({ user: cleanAuthUser(user) });
  return setAuthCookie(response, token);
}
