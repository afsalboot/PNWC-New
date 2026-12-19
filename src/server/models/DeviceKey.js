import mongoose from "mongoose";

/**
 * A key that lets one phone sign a user in with their fingerprint. The phone
 * keeps the secret encrypted behind the fingerprint; only its hash is stored.
 * Unused keys expire (expiresAt moves forward each time the key is used).
 */
const DeviceKeySchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    secretHash: { type: String, required: true },
    lastUsedAt: { type: Date, default: null },
    expiresAt: { type: Date, required: true, index: { expires: 0 } },
  },
  { timestamps: true, collection: "device_keys" },
);

export default mongoose.models.DeviceKey || mongoose.model("DeviceKey", DeviceKeySchema, "device_keys");
