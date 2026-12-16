import { NextRequest, NextResponse } from "next/server";
import fs from "fs";
import path from "path";
import { isAdminAuthenticated } from "@/lib/admin-auth";
import { getSupabaseAdminClient, isSupabaseConfigured } from "@/lib/supabase";

export async function POST(req: NextRequest) {
  const authed = await isAdminAuthenticated();
  if (!authed) {
    return NextResponse.json({ error: "Não autorizado." }, { status: 401 });
  }

  try {
    const formData = await req.formData();
    const file = formData.get("file") as File | null;
    if (!file) {
      return NextResponse.json(
        { error: "Nenhum arquivo enviado." },
        { status: 400 }
      );
    }

    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);
    const ext = file.name.split(".").pop()?.toLowerCase() || "jpg";
    const fileName = `prod-${Date.now()}-${Math.random().toString(36).slice(2, 7)}.${ext}`;

    if (isSupabaseConfigured()) {
      const supabase = getSupabaseAdminClient();
      if (supabase) {
        const { error } = await supabase.storage
          .from("product-images")
          .upload(fileName, buffer, {
            contentType: file.type || "image/jpeg",
            upsert: false,
          });
        if (!error) {
          const { data } = supabase.storage
            .from("product-images")
            .getPublicUrl(fileName);
          return NextResponse.json({ url: data.publicUrl });
        }
      }
    }

    // Fallback local em /public/uploads
    const uploadsDir = path.join(process.cwd(), "public", "uploads");
    if (!fs.existsSync(uploadsDir)) {
      fs.mkdirSync(uploadsDir, { recursive: true });
    }
    fs.writeFileSync(path.join(uploadsDir, fileName), buffer);
    return NextResponse.json({ url: `/uploads/${fileName}` });
  } catch (err) {
    console.error("Upload error:", err);
    return NextResponse.json(
      { error: "Erro ao fazer upload da imagem." },
      { status: 500 }
    );
  }
}
