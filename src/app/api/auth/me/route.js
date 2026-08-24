import { NextResponse } from "next/server";
import connectMongoDB from "@/server/lib/mongodb";
import { getAuthUser } from "@/server/lib/auth";
import { mutationRateLimit } from "@/server/lib/rateLimit";

export async function GET(request) {
  await connectMongoDB();
  const user = await getAuthUser();
  if (!user) {
    return NextResponse.json({ user: null }, { status: 401 });
  }
  const limited = await mutationRateLimit(request, user, "auth:me", { limit: 120 });
  if (limited) return limited;
  return NextResponse.json({ user });
}
