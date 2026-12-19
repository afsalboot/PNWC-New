import { NextResponse } from "next/server";
import connectMongoDB from "@/server/lib/mongodb";
import { getAuthUser } from "@/server/lib/auth";
import { createDeviceKey, deleteDeviceKey } from "@/server/lib/deviceKeys";
import { mutationRateLimit } from "@/server/lib/rateLimit";
import { deviceKeyDeleteSchema, parseJson } from "@/server/utils/requestValidation";

/** Turns on fingerprint sign-in for the signed-in user on this phone. */
export async function POST(request) {
  await connectMongoDB();
  const user = await getAuthUser();
  if (!user) {
    return NextResponse.json({ message: "Login required" }, { status: 401 });
  }
  const limited = await mutationRateLimit(request, user, "device-key:create", { limit: 10, windowMs: 60 * 60_000 });
  if (limited) return limited;

  return NextResponse.json(await createDeviceKey(user.id));
}

/** Turns it off: removes one of the signed-in user's device keys. */
export async function DELETE(request) {
  await connectMongoDB();
  const user = await getAuthUser();
  if (!user) {
    return NextResponse.json({ message: "Login required" }, { status: 401 });
  }
  const limited = await mutationRateLimit(request, user, "device-key:delete", { limit: 20 });
  if (limited) return limited;
  const parsed = await parseJson(request, deviceKeyDeleteSchema);
  if (parsed.error) return parsed.error;

  await deleteDeviceKey(parsed.data.keyId, user.id);
  return NextResponse.json({ ok: true });
}
