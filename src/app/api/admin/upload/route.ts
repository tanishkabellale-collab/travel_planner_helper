import { NextRequest, NextResponse } from "next/server";
import sharp from "sharp";
import { canAccessAdmin, getSessionUser } from "@/lib/auth/session";
import { isDemoMode } from "@/lib/db/env";
import { createSupabaseAdminClient } from "@/lib/db/supabase-admin";
import { checkRateLimit } from "@/lib/rate-limit";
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
    const rate = checkRateLimit(`upload:${user.id}`, 10, 60_000);
    if (!rate.allowed) {
      return apiError(429, "rate_limited", `Too many uploads. Please wait ${rate.retryAfterSeconds} seconds.`);
    }

    const form = await request.formData();
    const file = form.get("file");
    const placeIdRaw = form.get("place_id");
    const altText = typeof form.get("alt_text") === "string" ? String(form.get("alt_text")).trim().slice(0, 200) : "";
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

    if (!isDemoMode() && !user.isDemo && typeof placeIdRaw === "string" && placeIdRaw.trim()) {
      const admin = createSupabaseAdminClient();
      const objectPath = `places/${placeIdRaw.trim()}/${crypto.randomUUID()}.webp`;
      const { error: uploadErr } = await admin.storage
        .from("place-media")
        .upload(objectPath, sanitized, { contentType: "image/webp", upsert: false });
      if (uploadErr) {
        return apiError(500, "server_error", "Could not upload sanitized image to storage.");
      }
      await admin.from("media").insert({
        place_id: placeIdRaw.trim(),
        uploaded_by: user.id,
        path: objectPath,
        alt_text: altText,
        status: "approved",
      });
      return NextResponse.json(
        {
          ok: true,
          saved: true,
          strippedMetadata: true,
          format: meta.format ?? "webp",
          width: meta.width ?? null,
          height: meta.height ?? null,
          bytes: sanitized.length,
          hasExif: Boolean(meta.exif),
          path: objectPath,
          storageMode: "supabase_storage",
          message: "Photo sanitized (EXIF/GPS stripped) and saved to Supabase Storage.",
        },
        { status: 201 }
      );
    }

    return NextResponse.json(
      {
        ok: true,
        saved: false,
        strippedMetadata: true,
        format: meta.format ?? "webp",
        width: meta.width ?? null,
        height: meta.height ?? null,
        bytes: sanitized.length,
        hasExif: Boolean(meta.exif),
        storageMode: "demo_not_saved",
        message: "Photo validated and EXIF/GPS metadata stripped. Demo mode: photo is NOT saved.",
      },
      { status: 200 }
    );
  } catch (err) {
    console.error("[POST /api/admin/upload]", err instanceof Error ? err.message : "unknown_error");
    return apiError(400, "invalid_input", "Could not process image file. Ensure it is a valid image.");
  }
}
