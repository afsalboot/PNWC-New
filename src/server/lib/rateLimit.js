import crypto from "crypto";
import { NextResponse } from "next/server";
import connectMongoDB from "@/server/lib/mongodb";
import RateLimit from "@/server/models/RateLimit";

function digest(value) {
  return crypto.createHash("sha256").update(String(value)).digest("hex");
}

export function getClientIp(request) {
  return request.headers.get("x-forwarded-for")?.split(",")[0]?.trim()
    || request.headers.get("x-real-ip")?.trim()
    || "unknown";
}

export async function consumeRateLimit({ scope, identifier, limit, windowMs }) {
  await connectMongoDB();
  const windowId = Math.floor(Date.now() / windowMs);
  const key = digest(`${scope}:${identifier}:${windowId}`);
  const expiresAt = new Date((windowId + 2) * windowMs);
  const record = await RateLimit.findOneAndUpdate(
    { key },
    { $inc: { count: 1 }, $setOnInsert: { expiresAt } },
    { returnDocument: "after", upsert: true, setDefaultsOnInsert: true },
  ).lean();

  return {
    allowed: record.count <= limit,
    remaining: Math.max(0, limit - record.count),
    retryAfterSeconds: Math.max(1, Math.ceil(((windowId + 1) * windowMs - Date.now()) / 1000)),
  };
}

export async function rateLimitResponse(options) {
  const result = await consumeRateLimit(options);
  if (result.allowed) return null;

  return NextResponse.json(
    { message: "Too many requests. Please try again later." },
    {
      status: 429,
      headers: {
        "Retry-After": String(result.retryAfterSeconds),
        "X-RateLimit-Remaining": "0",
      },
    },
  );
}

export async function mutationRateLimit(request, user, scope, options = {}) {
  return rateLimitResponse({
    scope,
    identifier: `${user.id}:${getClientIp(request)}`,
    limit: options.limit || 90,
    windowMs: options.windowMs || 60_000,
  });
}
