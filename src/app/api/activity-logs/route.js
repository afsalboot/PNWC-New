import { NextResponse } from "next/server";
import connectMongoDB from "@/server/lib/mongodb";
import ActivityLog from "@/server/models/ActivityLog";
import { getAuthUser, requireRole } from "@/server/lib/auth";
import { mutationRateLimit } from "@/server/lib/rateLimit";

export async function GET(request) {
  await connectMongoDB();
  const authUser = await getAuthUser();
  if (!authUser) return NextResponse.json({ message: "Login required" }, { status: 401 });
  if (!requireRole(authUser, ["super_admin", "manager"])) {
    return NextResponse.json({ message: "Manager access required" }, { status: 403 });
  }
  const limited = await mutationRateLimit(request, authUser, "activity-logs:read", { limit: 120 });
  if (limited) return limited;
  const logs = await ActivityLog.find()
    .populate("actorUserId", "name username")
    .sort({ createdAt: -1 })
    .limit(50)
    .lean();
  return NextResponse.json(
    logs.map((log) => ({
      id: log._id.toString(),
      action: log.action,
      actor: log.actorUserId?.name || log.actor || "Former team member",
      actorId: log.actorUserId?._id?.toString(),
      createdAt: log.createdAt,
    })),
  );
}
