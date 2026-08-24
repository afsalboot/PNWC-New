import { NextResponse } from "next/server";
import { clearAuthCookie, revokeCurrentSession } from "@/server/lib/auth";

export async function POST() {
  await revokeCurrentSession();
  return clearAuthCookie(NextResponse.json({ ok: true }));
}
