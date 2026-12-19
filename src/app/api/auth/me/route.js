import { NextResponse } from "next/server";
import connectMongoDB from "@/server/lib/mongodb";
import { clearAuthCookie, getAuthUser } from "@/server/lib/auth";
import { mutationRateLimit } from "@/server/lib/rateLimit";

export async function GET(request) {
  await connectMongoDB();
  const user = await getAuthUser();
  if (!user) {
    // Clear a cookie whose session is gone, or proxy.js keeps sending the
    // login page back to the dashboard (it only checks the cookie exists).
    return clearAuthCookie(NextResponse.json({ user: null }, { status: 401 }));
  }
  const limited = await mutationRateLimit(request, user, "auth:me", { limit: 120 });
  if (limited) return limited;
  return NextResponse.json({ user });
}
