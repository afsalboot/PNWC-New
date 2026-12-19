import { z } from "zod";

const text = (max, min = 0) => z.string().trim().min(min).max(max);
const optionalText = (max) => text(max).optional();
const optionalEmail = z.union([z.literal(""), z.string().trim().email().max(254)]).optional();
const objectId = z.string().regex(/^[a-f\d]{24}$/i, "Invalid record identifier");
// Empty means "not given": the routes then create a code.
const code = z.union([z.literal(""), z.string().trim().regex(/^[A-Za-z0-9][A-Za-z0-9._-]{0,63}$/, "Use letters, numbers, dots, dashes or underscores, with no spaces")]).optional();
const dateValue = z.union([
  z.literal(""),
  z.string().trim().max(40).refine((value) => !Number.isNaN(Date.parse(value)), "Invalid date"),
]).optional();
const positiveQuantity = z.coerce.number().int().min(1).max(10_000);

export const loginSchema = z.object({
  username: optionalText(254),
  email: optionalText(254),
  password: z.string().min(1).max(256),
});

export const deviceLoginSchema = z.object({
  token: z.string().regex(/^[a-f\d]{24}\.[A-Za-z0-9_-]{43}$/, "Invalid device key"),
});

export const deviceKeyDeleteSchema = z.object({ keyId: objectId });

export const borrowerSchema = z.object({
  name: text(120, 2),
  code,
  borrowerId: code,
  phone: text(24, 5),
  alternatePhone: optionalText(24),
  address: optionalText(500),
  addressLine1: optionalText(200),
  addressLine2: optionalText(200),
  city: optionalText(100),
  state: optionalText(100),
  pincode: optionalText(16),
  ward: optionalText(100),
  medicalReason: optionalText(500),
  emergencyContact: optionalText(120),
  notes: optionalText(2_000),
});

export const borrowerUpdateSchema = borrowerSchema.partial().refine(
  (value) => Object.keys(value).length > 0,
  "At least one borrower field is required",
);

const equipmentFields = z.object({
  name: text(160, 2),
  equipmentName: optionalText(160),
  code,
  inventoryCode: code,
  category: text(100, 1),
  totalStock: positiveQuantity,
  quantity: positiveQuantity.optional(),
  availableStock: z.coerce.number().int().min(0).max(10_000).optional(),
  availableQuantity: z.coerce.number().int().min(0).max(10_000).optional(),
  description: optionalText(2_000),
  image: z.union([z.literal(""), z.string().url().max(2_048)]).optional(),
  model: optionalText(120),
  serialNumber: optionalText(120),
  condition: z.enum(["Excellent", "Good", "Fair", "Repair Needed"]).optional(),
  status: z.enum(["Available", "Rented", "Maintenance"]).optional(),
  location: optionalText(160),
  donationDate: dateValue,
  donorName: optionalText(160),
});

export const equipmentSchema = equipmentFields.refine(
  (value) => value.availableStock === undefined || value.availableStock <= value.totalStock,
  { path: ["availableStock"], message: "Available stock cannot exceed total stock" },
);

export const equipmentUpdateSchema = equipmentFields.partial()
  .refine((value) => Object.keys(value).length > 0, "At least one equipment field is required")
  .refine(
    (value) => value.availableStock === undefined || value.totalStock === undefined || value.availableStock <= value.totalStock,
    { path: ["availableStock"], message: "Available stock cannot exceed total stock" },
  );

const transactionItemSchema = z.object({
  equipmentId: objectId,
  quantity: positiveQuantity,
});

export const transactionCreateSchema = z.object({
  borrowerId: objectId,
  equipmentId: objectId.optional(),
  items: z.array(transactionItemSchema).min(1).max(100).optional(),
  quantity: positiveQuantity.optional(),
  code,
  notes: optionalText(2_000),
  remarks: optionalText(2_000),
  dateOut: dateValue,
}).refine((value) => value.items?.length || value.equipmentId, {
  message: "At least one equipment item is required",
  path: ["items"],
});

export const transactionUpdateSchema = z.object({
  items: z.array(transactionItemSchema).min(1).max(100).optional(),
  quantity: positiveQuantity.optional(),
  notes: optionalText(2_000),
  remarks: optionalText(2_000),
  returnCondition: z.enum(["Excellent", "Good", "Fair", "Repair Needed", ""]).optional(),
}).refine((value) => Object.keys(value).length > 0, "At least one transaction field is required");

const returnItemSchema = transactionItemSchema.extend({
  condition: z.enum(["Excellent", "Good", "Fair", "Repair Needed"]).optional(),
  selected: z.boolean().optional(),
});

export const transactionReturnSchema = z.object({
  items: z.array(returnItemSchema).min(1).max(100).optional(),
  condition: z.enum(["Excellent", "Good", "Fair", "Repair Needed"]).optional(),
  remarks: optionalText(2_000),
  returnDate: dateValue,
});

export const profileUpdateSchema = z.object({
  name: text(120, 2).optional(),
  username: z.string().trim().regex(/^[a-z0-9][a-z0-9._-]{2,23}$/).optional(),
  email: optionalEmail,
  phone: optionalText(24),
  profileImage: z.union([z.literal(""), z.string().url().max(2_048)]).optional(),
}).refine((value) => Object.keys(value).length > 0, "At least one profile field is required");

export const userCreateSchema = z.object({
  name: text(120, 2),
  username: text(24, 3),
  email: optionalEmail,
  phone: optionalText(24),
  password: z.string().min(8).max(128).regex(/(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/),
});

export const userRoleSchema = z.object({
  id: objectId,
  role: z.enum(["super_admin", "manager", "volunteer"]),
});

export const userDeleteSchema = z.object({ id: objectId });

export function validateRouteId(value) {
  return z.string().trim().min(1).max(64).regex(/^[A-Za-z0-9._-]+$/).safeParse(value);
}

export async function parseJson(request, schema) {
  const payload = await request.json().catch(() => null);
  if (!payload || Array.isArray(payload) || typeof payload !== "object") {
    return { error: Response.json({ message: "A valid JSON object is required" }, { status: 400 }) };
  }
  const result = schema.safeParse(payload);
  if (!result.success) {
    const issue = result.error.issues[0];
    const field = issue.path.length ? `${issue.path.join(".")}: ` : "";
    return { error: Response.json({ message: `${field}${issue.message}` }, { status: 400 }) };
  }
  return { data: result.data };
}
