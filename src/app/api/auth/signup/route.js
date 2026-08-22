import { NextResponse } from "next/server";

export async function POST() {
  return NextResponse.json(
    { message: "Volunteer accounts can only be created by a super admin." },
    { status: 403 },
  );
}
