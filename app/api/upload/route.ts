import { NextRequest, NextResponse } from "next/server";
import { createServerSupabaseClient, createAdminClient } from "@/lib/supabase/server";

export async function POST(request: NextRequest) {
  try {
    const supabase = await createServerSupabaseClient();

    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // Check if admin
    const { data: profile } = await supabase
      .from("profiles")
      .select("role")
      .eq("id", user.id)
      .single() as { data: { role: string } | null };

    if (profile?.role !== "admin") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const formData = await request.formData();
    const file = formData.get("file") as File;
    const folder = (formData.get("folder") as string) || "products";

    if (!file) {
      return NextResponse.json({ error: "No file provided" }, { status: 400 });
    }

    // Validate file type
    const allowedTypes = ["image/jpeg", "image/png", "image/webp", "image/gif"];
    if (!allowedTypes.includes(file.type)) {
      return NextResponse.json(
        { error: "Invalid file type. Only JPEG, PNG, WebP, and GIF are allowed." },
        { status: 400 }
      );
    }

    // Validate file size (max 5MB)
    const maxSize = 5 * 1024 * 1024;
    if (file.size > maxSize) {
      return NextResponse.json(
        { error: "File too large. Maximum size is 5MB." },
        { status: 400 }
      );
    }

    // Generate unique filename
    const timestamp = Date.now();
    const randomStr = Math.random().toString(36).substring(2, 8);
    let extension = file.name.split(".").pop()?.toLowerCase() || "jpg";

    // Convert File to ArrayBuffer
    const arrayBuffer = await file.arrayBuffer();
    let buffer: Uint8Array = new Uint8Array(arrayBuffer);
    let contentType = file.type;

    // Blog slike idu i u og:image za dijeljenje; WhatsApp ne prikazuje
    // preview za slike veće od ~600 KB, pa fotografije iz fotoaparata (2+ MB)
    // smanjujemo na web veličinu već pri uploadu. GIF preskačemo (animacije).
    if (folder === "blog" && file.type !== "image/gif") {
      try {
        const sharp = (await import("sharp")).default;
        buffer = new Uint8Array(
          await sharp(Buffer.from(arrayBuffer))
            .rotate()
            .resize({ width: 1600, withoutEnlargement: true })
            .jpeg({ quality: 82 })
            .toBuffer()
        );
        extension = "jpg";
        contentType = "image/jpeg";
      } catch (resizeError) {
        // Ako obrada ne uspije, upload ide s originalom
        console.error("Blog image resize failed:", resizeError);
      }
    }

    const fileName = `${folder}/${timestamp}-${randomStr}.${extension}`;

    // Upload to Supabase Storage
    const adminClient = createAdminClient();
    const { data, error } = await adminClient.storage
      .from("images")
      .upload(fileName, buffer, {
        contentType,
        cacheControl: "3600",
        upsert: false,
      });

    if (error) {
      console.error("Upload error:", error);
      return NextResponse.json(
        { error: "Failed to upload file" },
        { status: 500 }
      );
    }

    // Get public URL
    const { data: urlData } = adminClient.storage
      .from("images")
      .getPublicUrl(fileName);

    return NextResponse.json({
      success: true,
      url: urlData.publicUrl,
      path: data.path,
    });
  } catch (error) {
    console.error("Upload error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
