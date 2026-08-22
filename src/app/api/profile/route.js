import { NextResponse } from "next/server";
import connectMongoDB from "@/server/lib/mongodb";
import { cleanAuthUser, clearAuthCookie, getAuthUser } from "@/server/lib/auth";
import User from "@/server/models/User";

export async function PATCH(request) {
  await connectMongoDB();
  const authUser = await getAuthUser();
  if (!authUser) {
    return NextResponse.json({ message: "Login required" }, { status: 401 });
  }

  const payload = await request.json();
  const user = await User.findById(authUser.id);
  if (!user) {
    return NextResponse.json({ message: "User not found" }, { status: 404 });
  }

  const username = String(payload.username || user.username).trim().toLowerCase();
  if (!/^[a-z0-9][a-z0-9._-]{2,23}$/.test(username)) {
    return NextResponse.json({ message: "Username must be 3-24 lowercase characters using letters, numbers, dot, dash, or underscore" }, { status: 400 });
  }
  const usernameOwner = await User.exists({ username, _id: { $ne: user._id } });
  if (usernameOwner) {
    return NextResponse.json({ message: "Username is already registered" }, { status: 409 });
  }

  user.name = payload.name || user.name;
  user.username = username;
  user.email = payload.email || "";
  user.phone = payload.phone || "";
  if (Object.prototype.hasOwnProperty.call(payload, "profileImage")) {
    user.profileImage = payload.profileImage || "";
  }
  try {
    await user.save();
  } catch (error) {
    if (error?.code === 11000 && error?.keyPattern?.username) {
      return NextResponse.json({ message: "Username is already registered" }, { status: 409 });
    }
    throw error;
  }

  return NextResponse.json({ user: cleanAuthUser(user) });
}

export async function DELETE() {
  await connectMongoDB();
  const authUser = await getAuthUser();
  if (!authUser) {
    return NextResponse.json({ message: "Login required" }, { status: 401 });
  }

  const user = await User.findById(authUser.id);
  if (!user) {
    return NextResponse.json({ message: "User not found" }, { status: 404 });
  }

  if (user.role === "super_admin") {
    const superAdminCount = await User.countDocuments({ role: "super_admin" });
    if (superAdminCount <= 1) {
      return NextResponse.json({ message: "Transfer super admin access before deleting the final super admin account" }, { status: 409 });
    }
  }

  await User.deleteOne({ _id: user._id });
  return clearAuthCookie(NextResponse.json({ ok: true }));
}
