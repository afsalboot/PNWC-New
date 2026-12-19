import crypto from "crypto";
import mongoose from "mongoose";
import DeviceKey from "@/server/models/DeviceKey";

// A device key unused for this long stops working; each use extends it.
const KEY_LIFETIME_MS = 90 * 24 * 60 * 60_000;

function hashSecret(secret) {
  return crypto.createHash("sha256").update(secret).digest();
}

function expiry() {
  return new Date(Date.now() + KEY_LIFETIME_MS);
}

/** Creates a key for this user and returns the token the phone stores: "<keyId>.<secret>". */
export async function createDeviceKey(userId) {
  const secret = crypto.randomBytes(32).toString("base64url");
  const key = await DeviceKey.create({ userId, secretHash: hashSecret(secret).toString("hex"), expiresAt: expiry() });
  return { keyId: key._id.toString(), token: `${key._id}.${secret}` };
}

/** Returns the key's userId when the token is valid (and extends the key), otherwise null. */
export async function redeemDeviceKey(token) {
  const [keyId, secret] = String(token).split(".");
  if (!mongoose.isValidObjectId(keyId) || !secret) return null;

  const key = await DeviceKey.findOne({ _id: keyId, expiresAt: { $gt: new Date() } }).lean();
  const expected = Buffer.from(key?.secretHash || "0".repeat(64), "hex");
  const matches = crypto.timingSafeEqual(hashSecret(secret), expected);
  if (!key || !matches) return null;

  await DeviceKey.updateOne({ _id: key._id }, { $set: { lastUsedAt: new Date(), expiresAt: expiry() } });
  return key.userId;
}

export async function deleteDeviceKey(keyId, userId) {
  if (!mongoose.isValidObjectId(keyId)) return;
  await DeviceKey.deleteOne({ _id: keyId, userId });
}

export async function deleteUserDeviceKeys(userId) {
  await DeviceKey.deleteMany({ userId });
}
