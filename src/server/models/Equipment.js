import mongoose from "mongoose";

const EquipmentSchema = new mongoose.Schema(
  {
    name: { type: String, default: "", trim: true },
    equipmentName: { type: String, default: "", trim: true },
    productName: { type: String, default: "", trim: true },
    code: { type: String, unique: true, index: true },
    inventoryCode: { type: String },
    category: { type: String, default: "" },
    totalStock: { type: Number, default: 1, min: 1, max: 10000 },
    quantity: { type: Number },
    availableStock: { type: Number, default: 1, min: 0, max: 10000 },
    availableQuantity: { type: Number },
    description: { type: String, default: "", maxlength: 2000 },
    image: { type: String, default: "" },
    model: { type: String, default: "" },
    serialNumber: { type: String, default: "" },
    condition: { type: String, enum: ["Excellent", "Good", "Fair", "Repair Needed"], default: "Good" },
    status: { type: String, enum: ["Available", "Rented", "Maintenance"], default: "Available", index: true },
    location: { type: String, default: "" },
    donationDate: { type: Date },
    donorName: { type: String, default: "" },
  },
  { timestamps: true, collection: "equipment" },
);

// Lists are sorted newest first.
EquipmentSchema.index({ createdAt: -1 });

const requiredEquipmentPaths = ["equipmentName", "inventoryCode", "quantity", "availableQuantity"];
const cachedEquipment = mongoose.models.Equipment;
const hasCurrentSchema = requiredEquipmentPaths.every((path) => cachedEquipment?.schema.path(path));

if (cachedEquipment && !hasCurrentSchema) {
  mongoose.deleteModel("Equipment");
}

export default mongoose.models.Equipment || mongoose.model("Equipment", EquipmentSchema, "equipment");
