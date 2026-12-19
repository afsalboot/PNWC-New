import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import connectMongoDB from "@/server/lib/mongodb";
import { getAuthUser, requireRole } from "@/server/lib/auth";
import User from "@/server/models/User";
import Session from "@/server/models/Session";
import { deleteUserDeviceKeys } from "@/server/lib/deviceKeys";
import { mutationRateLimit } from "@/server/lib/rateLimit";
import { parseJson, userCreateSchema, userDeleteSchema, userRoleSchema } from "@/server/utils/requestValidation";

const USER_ROLES = ["super_admin", "manager", "volunteer"];

export async function POST(request) {
  await connectMongoDB();
  const authUser = await getAuthUser();
  if (!authUser) {
    return NextResponse.json({ message: "Login required" }, { status: 401 });
  }
  if (!requireRole(authUser, ["super_admin"])) {
    return NextResponse.json({ message: "Only a super admin can create volunteer accounts" }, { status: 403 });
  }

  const limited = await mutationRateLimit(request, authUser, "users:create", { limit: 20 });
  if (limited) return limited;
  const parsed = await parseJson(request, userCreateSchema);
  if (parsed.error) return parsed.error;
  const payload = parsed.data;
  const name = String(payload.name || "").trim();
  const username = String(payload.username || "").trim().toLowerCase();
  const password = String(payload.password || "");

  if (name.length < 2) {
    return NextResponse.json({ message: "Full name must be at least 2 characters" }, { status: 400 });
  }
  if (!/^[a-z0-9][a-z0-9._-]{2,23}$/.test(username)) {
    return NextResponse.json({ message: "Username must be 3-24 lowercase characters using letters, numbers, dot, dash, or underscore" }, { status: 400 });
  }
  if (!/(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{8,}/.test(password)) {
    return NextResponse.json({ message: "Password must be 8+ characters with uppercase, lowercase, and a number" }, { status: 400 });
  }

  const existingUser = await User.findOne({ username });
  if (existingUser) {
    return NextResponse.json({ message: "Username is already registered" }, { status: 409 });
  }

  const user = await User.create({
    name,
    username,
    email: String(payload.email || "").trim().toLowerCase(),
    phone: String(payload.phone || "").trim(),
    password: await bcrypt.hash(password, 12),
    role: "volunteer",
    status: "Active",
  });

  return NextResponse.json({
    id: user._id.toString(),
    name: user.name,
    username: user.username,
    email: user.email,
    phone: user.phone,
    role: user.role,
    status: user.status,
  }, { status: 201 });
}

export async function GET(request) {
  await connectMongoDB();
  const authUser = await getAuthUser();
  if (!authUser) {
    return NextResponse.json({ message: "Login required" }, { status: 401 });
  }
  if (!requireRole(authUser, ["super_admin"])) {
    return NextResponse.json({ message: "Super admin access required" }, { status: 403 });
  }
  const limited = await mutationRateLimit(request, authUser, "users:read", { limit: 120 });
  if (limited) return limited;
  const users = await User.find().sort({ createdAt: -1 }).select("-password").lean();
  return NextResponse.json(
    users.map((user) => ({
      id: user._id.toString(),
      name: user.name,
      username: user.username,
      email: user.email,
      phone: user.phone,
      profileImage: user.profileImage,
      role: user.role,
      status: user.status || "Active",
    })),
  );
}

export async function PATCH(request) {
  await connectMongoDB();
  const authUser = await getAuthUser();
  if (!authUser) {
    return NextResponse.json({ message: "Login required" }, { status: 401 });
  }
  if (!requireRole(authUser, ["super_admin"])) {
    return NextResponse.json({ message: "Super admin access required" }, { status: 403 });
  }

  const limited = await mutationRateLimit(request, authUser, "users:update", { limit: 30 });
  if (limited) return limited;
  const parsed = await parseJson(request, userRoleSchema);
  if (parsed.error) return parsed.error;
  const payload = parsed.data;
  const userId = String(payload.id || "");
  const role = String(payload.role || "");

  if (!userId) {
    return NextResponse.json({ message: "User is required" }, { status: 400 });
  }
  if (!USER_ROLES.includes(role)) {
    return NextResponse.json({ message: "Invalid user role" }, { status: 400 });
  }

  const user = await User.findById(userId);
  if (!user) {
    return NextResponse.json({ message: "User not found" }, { status: 404 });
  }

  if (user.role === "super_admin" && role !== "super_admin") {
    const superAdminCount = await User.countDocuments({ role: "super_admin" });
    if (superAdminCount <= 1) {
      return NextResponse.json({ message: "At least one super admin is required" }, { status: 400 });
    }
  }

  user.role = role;
  await user.save();
  await Session.deleteMany({ userId: user._id });

  return NextResponse.json({
    id: user._id.toString(),
    name: user.name,
    username: user.username,
    email: user.email,
    phone: user.phone,
    profileImage: user.profileImage,
    role: user.role,
    status: user.status || "Active",
  });
}

export async function DELETE(request) {
  await connectMongoDB();
  const authUser = await getAuthUser();
  if (!authUser) {
    return NextResponse.json({ message: "Login required" }, { status: 401 });
  }
  if (!requireRole(authUser, ["super_admin"])) {
    return NextResponse.json({ message: "Super admin access required" }, { status: 403 });
  }

  const limited = await mutationRateLimit(request, authUser, "users:delete", { limit: 20 });
  if (limited) return limited;
  const parsed = await parseJson(request, userDeleteSchema);
  if (parsed.error) return parsed.error;
  const payload = parsed.data;
  const userId = String(payload.id || "");
  if (!userId) {
    return NextResponse.json({ message: "User is required" }, { status: 400 });
  }
  if (userId === authUser.id) {
    return NextResponse.json({ message: "Delete your own account from the profile danger area" }, { status: 400 });
  }

  const user = await User.findById(userId);
  if (!user) {
    return NextResponse.json({ message: "User not found" }, { status: 404 });
  }
  if (!['manager', 'volunteer'].includes(user.role)) {
    return NextResponse.json({ message: "Super admin accounts cannot be deleted from team management" }, { status: 403 });
  }

  await User.deleteOne({ _id: user._id });
  await Session.deleteMany({ userId: user._id });
  await deleteUserDeviceKeys(user._id);
  return NextResponse.json({ ok: true });
}
