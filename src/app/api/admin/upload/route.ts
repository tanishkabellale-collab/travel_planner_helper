import { NextRequest, NextResponse } from "next/server";
import sharp from "sharp";
import { canAccessAdmin, getSessionUser } from "@/lib/auth/session";
import { apiError } from "@/lib/validation";

const MAX_BYTES = 5 * 1024 * 1024;
const ALLOWED_MIME = new Set(["image/jpeg", "image/png", "image/webp"]);

/**
 * Admin photo upload handler: validates MIME + size and strips ALL EXIF/GPS
 * metadata via sharp before returning/storing the sanitized WebP buffer metadata.
 * In Demo Mode without Supabase Storage configured, returns sanitized byte summary only.
 */
export async function POST(request: NextRequest) {
  try {
    const user = await getSessionUser();
    if (!user || !(await canAccessAdmin(user))) {
      return apiError(403, "not_allowed", "Admin access required for photo uploads.");
    }

    const form = await request.formData();
    const file = form.get("file");
    if (!(file instanceof File)) {
      return apiError(400, "invalid_input", "Please attach an image file.");
    }
    if (!ALLOWED_MIME.has(file.type)) {
      return apiError(400, "invalid_input", "Only JPEG, PNG, and WebP images are allowed.");
    }
    if (file.size === 0 || file.size > MAX_BYTES) {
      return apiError(400, "invalid_input", "Image must be between 1 byte and 5 MB.");
    }

    const inputBuffer = Buffer.from(await file.arrayBuffer());
    // sharp strips EXIF, GPS, IPTC, and XMP metadata by default when withMetadata() is NOT called.
    const sanitized = await sharp(inputBuffer)
      .rotate()
      .resize({ width: 1280, withoutEnlargement: true })
      .webp({ quality: 82 })
      .toBuffer();

    const meta = await sharp(sanitized).metadata();

    return NextResponse.json(
      {
        ok: true,
        strippedMetadata: true,
        format: meta.format ?? "webp",
        width: meta.width ?? null,
        height: meta.height ?? null,
        bytes: sanitized.length,
        hasExif: Boolean(meta.exif),
        storageMode: "demo_preview_only",
        message: "Image validated and all location/EXIF metadata stripped.",
      },
      { status: 200 }
    );
  } catch (err) {
    console.error("[POST /api/admin/upload]", err instanceof Error ? err.message : "unknown_error");
    return apiError(400, "invalid_input", "Could not process image file. Ensure it is a valid image.");
  }
}
