import { NextRequest, NextResponse } from "next/server";
import { v2 as cloudinary } from "cloudinary";

export const dynamic = "force-dynamic";

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});

export async function POST(req: NextRequest) {
  try {
    let formData: FormData;
    try {
      formData = await req.formData();
    } catch (parseErr) {
      console.error("FormData parse error:", parseErr);
      return NextResponse.json({ error: "Failed to parse form data" }, { status: 400 });
    }

    const entries = formData.getAll("files");

    if (!entries || entries.length === 0) {
      return NextResponse.json({ error: "No files provided" }, { status: 400 });
    }

    const urls: string[] = [];

    for (const entry of entries) {
      if (typeof entry === "string" || !("arrayBuffer" in entry)) {
        continue;
      }

      const file = entry as File;

      const ext = (file.name.split(".").pop() || "").toLowerCase();
      const imageExts = ["jpg", "jpeg", "png", "gif", "webp", "svg", "bmp", "avif", "heic", "heif"];
      const videoExts = ["mp4", "webm", "mov", "avi", "mkv"];
      const isImage = file.type.startsWith("image/") || imageExts.includes(ext);
      const isVideo = file.type.startsWith("video/") || videoExts.includes(ext);
      if (!isImage && !isVideo) continue;

      // Limit: 10MB for images, 100MB for videos
      const maxSize = isVideo ? 100 * 1024 * 1024 : 10 * 1024 * 1024;
      if (file.size > maxSize) continue;

      const bytes = await file.arrayBuffer();
      const buffer = Buffer.from(bytes);

      const resourceType = isVideo ? "video" : "image";
      const result = await new Promise<{ secure_url: string }>((resolve, reject) => {
        cloudinary.uploader.upload_stream(
          { folder: "products", resource_type: resourceType },
          (error, result) => {
            if (error || !result) reject(error || new Error("No result"));
            else resolve(result);
          }
        ).end(buffer);
      });

      urls.push(result.secure_url);
    }

    if (urls.length === 0) {
      return NextResponse.json({ error: "No valid files uploaded. Supported: images (jpg, png, webp, etc.) and videos (mp4, webm, mov). Max 10MB images, 100MB videos." }, { status: 400 });
    }

    return NextResponse.json({ urls });
  } catch (error) {
    console.error("Upload error:", error);
    const msg = error instanceof Error ? error.message : "Unknown error";
    return NextResponse.json({ error: `Upload failed: ${msg}` }, { status: 500 });
  }
}
