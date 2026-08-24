import ActivityLog from "@/server/models/ActivityLog";

export function recordActivity({ action, user, entityType, entityId }) {
  return ActivityLog.create({
    action,
    actorUserId: user.id,
    entityType,
    entityId: String(entityId || "").slice(0, 100),
  });
}
