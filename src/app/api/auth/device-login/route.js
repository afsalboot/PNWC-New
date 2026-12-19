import { NextResponse } from "next/server";
import connectMongoDB from "@/server/lib/mongodb";
import { cleanAuthUser, createAuthSession, isActiveUser, setAuthCookie } from "@/server/lib/auth";
import { redeemDeviceKey } from "@/server/lib/deviceKeys";
import { getClientIp, rateLimitResponse } from "@/server/lib/rateLimit";
import { deviceLoginSchema } from "@/server/utils/requestValidation";
import User from "@/server/models/User";

/** Fingerprint sign-in: the phone sends the device key it unlocked with the fingerprint. */
export async function POST(request) {
  await connectMongoDB();
  const ipLimit = await rateLimitResponse({ scope: "device-login-ip", identifier: getClientIp(request), limit: 20, windowMs: 15 * 60_000 });
  if (ipLimit) return ipLimit;
  // A malformed key is treated like an unknown one: the app turns fingerprint
  // sign-in off and asks for the password.
  const parsed = deviceLoginSchema.safeParse(await request.json().catch(() => null));
  const userId = parsed.success ? await redeemDeviceKey(parsed.data.token) : null;
  const user = userId ? await User.findById(userId).lean() : null;
  if (!user || !isActiveUser(user)) {
    return NextResponse.json({ message: "Fingerprint sign-in is no longer set up for this account", code: "device_key_invalid" }, { status: 401 });
  }

  const token = await createAuthSession(user);
  return setAuthCookie(NextResponse.json({ user: cleanAuthUser(user) }), token);
}
