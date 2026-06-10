import bcrypt from "bcryptjs";
import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { validatePassword } from "@/lib/security";
import { hashToken } from "@/lib/crypto-node";

export async function POST(
  req: Request,
  { params }: { params: Promise<{ token: string }> }
) {
  try {
    const { token } = await params;
    if (!token) {
      return NextResponse.json({ error: "Invalid reset token." }, { status: 400 });
    }

    const { password, confirm } = await req.json();

    if (typeof password !== "string" || typeof confirm !== "string") {
      return NextResponse.json({ error: "Missing password fields." }, { status: 400 });
    }

    if (password !== confirm) {
      return NextResponse.json({ error: "Passwords do not match." }, { status: 400 });
    }

    if (!validatePassword(password)) {
      return NextResponse.json(
        { error: "Password must be 16+ chars with one uppercase letter, one number, and one special character." },
        { status: 400 }
      );
    }

    const hashedToken = hashToken(token);
    const resetRecord = await db.passwordResetToken.findFirst({
      where: {
        hashedToken,
        used: false,
        expiresAt: {
          gt: new Date(),
        },
      },
      include: { user: true },
    });

    if (!resetRecord?.user) {
      return NextResponse.json({ error: "Invalid or expired reset token." }, { status: 400 });
    }

    const hashedPassword = await bcrypt.hash(password, 12);
    await db.user.update({
      where: { id: resetRecord.userId },
      data: { password: hashedPassword },
    });

    await db.passwordResetToken.updateMany({
      where: { userId: resetRecord.userId, used: false },
      data: { used: true },
    });

    return NextResponse.json({ success: true }, { status: 200 });
  } catch (error) {
    console.error("Reset password error:", error);
    return NextResponse.json({ error: "Unable to reset password." }, { status: 500 });
  }
}
