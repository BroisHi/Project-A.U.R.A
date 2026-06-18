import { NextRequest, NextResponse } from "next/server";
import fs from "fs";
import path from "path";

export async function GET(request: NextRequest) {
  try {
    const files = fs.readdirSync(process.cwd());
    const envFiles = files.filter(f => f.startsWith(".env"));
    
    const envContents: Record<string, string> = {};
    for (const file of envFiles) {
      const content = fs.readFileSync(path.join(process.cwd(), file), "utf-8");
      // Mask database password
      envContents[file] = content.replace(/:[^:@\n]+@/g, ":***@");
    }

    return NextResponse.json({ envFiles, envContents });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
