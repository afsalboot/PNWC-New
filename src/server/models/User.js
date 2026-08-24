import mongoose from "mongoose";

const UserSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 120 },
    username: { type: String, required: true, unique: true, index: true, trim: true, maxlength: 24 },
    email: { type: String, default: "", trim: true, maxlength: 254 },
    password: { type: String, default: "", select: false },
    role: { type: String, enum: ["super_admin", "manager", "volunteer"], default: "volunteer" },
    phone: { type: String, default: "", trim: true, maxlength: 24 },
    profileImage: { type: String, default: "", maxlength: 2048 },
    status: { type: String, enum: ["Active", "Inactive", "Disabled", "Blocked"], default: "Active" },
  },
  { timestamps: true, collection: "users" },
);

export default mongoose.models.User || mongoose.model("User", UserSchema, "users");
