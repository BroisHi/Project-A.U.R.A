import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import bcrypt from "bcryptjs";

export async function PATCH(request: NextRequest) {
  try {
    const session = await auth();

    if (!session?.user?.email) {
      console.error("Update profile: no session or email");
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { name, password, image } = await request.json();
    console.log("Update profile request:", { name, password: !!password, image });

    const data: any = {};
    if (typeof name === "string") data.name = name;
    // allow explicit null to remove the image
    if (image === null) data.image = null;
    else if (typeof image === "string") data.image = image;
    if (typeof password === "string" && password.length > 0) {
      if (password.length < 8) {
        return NextResponse.json({ error: "Password must be at least 8 characters" }, { status: 400 });
      }
      const salt = await bcrypt.genSalt(10);
      const hash = await bcrypt.hash(password, salt);
      data.password = hash;
    }

    if (Object.keys(data).length === 0) {
      return NextResponse.json({ error: "No changes provided" }, { status: 400 });
    }

    console.log("Updating user:", { email: session.user.email, data });

    const updated = await db.user.update({
      where: { email: session.user.email },
      data,
    });

    console.log("User updated successfully:", { id: updated.id, email: updated.email });

    return NextResponse.json({ id: updated.id, email: updated.email, name: updated.name, image: updated.image });
  } catch (error) {
    console.error("Failed to update profile:", error);
    return NextResponse.json({ error: "Failed to update profile", details: String(error) }, { status: 500 });
  }
}
