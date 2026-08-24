import { v2 as cloudinary } from "cloudinary";
import crypto from "crypto";
import { NextResponse } from "next/server";
import { getAuthUser } from "@/server/lib/auth";
import { mutationRateLimit } from "@/server/lib/rateLimit";
import { uploadConfig } from "@/server/lib/upload";

export const runtime = "nodejs";

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});

const ALLOWED_FOLDERS = new Set(["equipment", "profiles"]);

function detectImageType(bytes) {
  if (bytes.length >= 8 && bytes.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) {
    return { mime: "image/png", format: "png" };
  }
  if (bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
    return { mime: "image/jpeg", format: "jpg" };
  }
  if (bytes.length >= 12 && bytes.subarray(0, 4).toString("ascii") === "RIFF" && bytes.subarray(8, 12).toString("ascii") === "WEBP") {
    return { mime: "image/webp", format: "webp" };
  }
  return null;
}

export async function POST(request) {
  const authUser = await getAuthUser();
  if (!authUser) {
    return NextResponse.json({ message: "Login required" }, { status: 401 });
  }
  const limited = await mutationRateLimit(request, authUser, "uploads:create", { limit: 15, windowMs: 10 * 60_000 });
  if (limited) return limited;

  if (!process.env.CLOUDINARY_CLOUD_NAME || !process.env.CLOUDINARY_API_KEY || !process.env.CLOUDINARY_API_SECRET) {
    return NextResponse.json({ message: "Cloudinary environment variables are missing" }, { status: 500 });
  }

  const formData = await request.formData();
  const file = formData.get(uploadConfig.imageField);
  const folder = String(formData.get("folder") || "").trim().toLowerCase();

  if (!file || typeof file === "string") {
    return NextResponse.json({ message: "Image file is required" }, { status: 400 });
  }

  const maxBytes = uploadConfig.maxImageSizeMb * 1024 * 1024;
  if (file.size > maxBytes) {
    return NextResponse.json({ message: `Image must be ${uploadConfig.maxImageSizeMb}MB or smaller` }, { status: 413 });
  }
  if (file.size < 16) {
    return NextResponse.json({ message: "Image file is invalid" }, { status: 400 });
  }
  if (!ALLOWED_FOLDERS.has(folder)) {
    return NextResponse.json({ message: "Upload destination is invalid" }, { status: 400 });
  }

  const bytes = Buffer.from(await file.arrayBuffer());
  const detected = detectImageType(bytes);
  if (!detected) {
    return NextResponse.json({ message: "Only valid JPEG, PNG, or WebP images are accepted" }, { status: 415 });
  }

  const result = await cloudinary.uploader.upload(`data:${detected.mime};base64,${bytes.toString("base64")}`, {
    folder: `pnwc/${folder}`,
    resource_type: "image",
    allowed_formats: [detected.format],
    public_id: crypto.randomUUID(),
    overwrite: false,
    unique_filename: false,
    use_filename: false,
  });

  return NextResponse.json({ url: result.secure_url, publicId: result.public_id });
}
