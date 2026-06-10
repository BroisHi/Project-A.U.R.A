import { NextRequest, NextResponse } from "next/server";
import fs from "fs";
import path from "path";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { filename, dataUrl } = body as { filename: string; dataUrl: string };

    if (!filename || !dataUrl) {
      console.error("Upload avatar: missing filename or dataUrl");
      return NextResponse.json({ error: "Missing data" }, { status: 400 });
    }

    const match = dataUrl.match(/^data:(image\/\w+);base64,(.+)$/);
    if (!match) {
      console.error("Upload avatar: invalid data URL format");
      return NextResponse.json({ error: "Invalid data URL" }, { status: 400 });
    }

    const ext = match[1].split("/")[1];
    const base64 = match[2];
    const buffer = Buffer.from(base64, "base64");

    const uploadsDir = path.join(process.cwd(), "public", "uploads");
    if (!fs.existsSync(uploadsDir)) fs.mkdirSync(uploadsDir, { recursive: true });

    const safeName = filename.replace(/[^a-z0-9.\-_]/gi, "_") + (filename.endsWith(`.${ext}`) ? "" : `.${ext}`);
    const filePath = path.join(uploadsDir, safeName);
    fs.writeFileSync(filePath, buffer);

    const url = `/uploads/${safeName}`;
    console.log("Avatar uploaded successfully:", { filename, url, filePath });
    return NextResponse.json({ url });
  } catch (error) {
    console.error("Upload avatar error:", error);
    return NextResponse.json({ error: "Upload failed", details: String(error) }, { status: 500 });
  }
}
