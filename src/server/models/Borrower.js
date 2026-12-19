import mongoose from "mongoose";

const BorrowerSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 120 },
    code: { type: String, unique: true, index: true },
    phone: { type: String, required: true, trim: true, maxlength: 24 },
    address: { type: String, default: "", maxlength: 500 },
    addressLine1: { type: String, default: "" },
    addressLine2: { type: String, default: "" },
    city: { type: String, default: "" },
    state: { type: String, default: "" },
    pincode: { type: String, default: "" },
    borrowerId: { type: String, sparse: true },
    alternatePhone: { type: String, default: "" },
    ward: { type: String, default: "" },
    medicalReason: { type: String, default: "" },
    emergencyContact: { type: String, default: "" },
    notes: { type: String, default: "", maxlength: 2000 },
  },
  { timestamps: true, collection: "borrowers" },
);

// Lists are sorted newest first.
BorrowerSchema.index({ createdAt: -1 });

export default mongoose.models.Borrower || mongoose.model("Borrower", BorrowerSchema, "borrowers");
