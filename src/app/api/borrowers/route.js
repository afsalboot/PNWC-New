import { NextResponse } from "next/server";
import connectMongoDB from "@/server/lib/mongodb";
import Borrower from "@/server/models/Borrower";
import { getAuthUser } from "@/server/lib/auth";
import { recordActivity } from "@/server/lib/audit";
import { mutationRateLimit } from "@/server/lib/rateLimit";
import { borrowerSchema, parseJson } from "@/server/utils/requestValidation";

function buildAddress(borrower) {
  return borrower.address || [borrower.addressLine1, borrower.addressLine2, borrower.city, borrower.state, borrower.pincode]
    .filter(Boolean)
    .join(", ");
}

function cleanBorrower(borrower) {
  const code = borrower.code || borrower.borrowerId || borrower.customerId;
  return {
    id: borrower._id.toString(),
    code,
    borrowerId: code,
    name: borrower.name,
    phone: borrower.phone,
    alternatePhone: borrower.alternatePhone,
    address: buildAddress(borrower),
    addressLine1: borrower.addressLine1,
    addressLine2: borrower.addressLine2,
    city: borrower.city,
    state: borrower.state,
    pincode: borrower.pincode,
    ward: borrower.ward,
    medicalReason: borrower.medicalReason,
    emergencyContact: borrower.emergencyContact,
    notes: borrower.notes,
    createdAt: borrower.createdAt,
  };
}

export async function GET(request) {
  await connectMongoDB();
  const authUser = await getAuthUser();
  if (!authUser) return NextResponse.json({ message: "Login required" }, { status: 401 });
  const limited = await mutationRateLimit(request, authUser, "borrowers:read", { limit: 180 });
  if (limited) return limited;
  const borrowers = await Borrower.find().sort({ createdAt: -1 }).lean();
  return NextResponse.json(borrowers.map(cleanBorrower));
}

export async function POST(request) {
  await connectMongoDB();
  const authUser = await getAuthUser();
  if (!authUser) {
    return NextResponse.json({ message: "Login required" }, { status: 401 });
  }
  const limited = await mutationRateLimit(request, authUser, "borrowers:create", { limit: 30 });
  if (limited) return limited;
  const parsed = await parseJson(request, borrowerSchema);
  if (parsed.error) return parsed.error;
  const payload = parsed.data;
  const count = await Borrower.countDocuments();
  const code = payload.code || payload.borrowerId || `BR-${String(count + 1).padStart(6, "0")}`;
  const existingBorrower = await Borrower.findOne({
    $or: [
      { code },
      { borrowerId: code },
      ...(payload.phone ? [{ phone: payload.phone }] : []),
    ],
  }).lean();

  if (existingBorrower) {
    return NextResponse.json({ message: "A borrower with this code or phone already exists" }, { status: 409 });
  }

  const addressLine1 = payload.addressLine1 || payload.address || "";
  const addressLine2 = payload.addressLine2 || "";
  const address = payload.address || [addressLine1, addressLine2, payload.city, payload.state, payload.pincode]
    .filter(Boolean)
    .join(", ");
  let borrower;
  try {
    borrower = await Borrower.create({
      name: payload.name,
      code,
      borrowerId: code,
      phone: payload.phone,
      address,
      addressLine1,
      addressLine2,
      city: payload.city || "",
      state: payload.state || "",
      pincode: payload.pincode || "",
      alternatePhone: payload.alternatePhone || "",
      emergencyContact: payload.emergencyContact || "",
      ward: payload.ward || "",
      medicalReason: payload.medicalReason || "",
      notes: payload.notes || "",
    });
  } catch (error) {
    if (error?.code === 11000) {
      const duplicateValue = error.keyValue?.borrowerId || error.keyValue?.code || error.keyValue?.phone || code;
      const duplicateBorrower = await Borrower.findOne({
        $or: [{ code: duplicateValue }, { borrowerId: duplicateValue }, { phone: duplicateValue }],
      }).lean();
      if (duplicateBorrower) return NextResponse.json({ message: "A borrower with this code or phone already exists" }, { status: 409 });
      return NextResponse.json({ message: `Borrower ${duplicateValue} already exists` }, { status: 409 });
    }
    throw error;
  }
  await recordActivity({
    action: "borrower.created",
    user: authUser,
    entityType: "borrower",
    entityId: borrower.code,
  });
  return NextResponse.json(cleanBorrower(borrower), { status: 201 });
}
