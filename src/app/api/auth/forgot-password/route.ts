import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getClientIp, rateLimit, validateEmail } from "@/lib/security";
import { generateSecureToken, hashToken } from "@/lib/crypto-node";

export async function POST(req: Request) {
  try {
    const ip = getClientIp(req);
    const rate = rateLimit(`forgot:${ip}`, 5, 15 * 60 * 1000);
    if (!rate.allowed) {
      return NextResponse.json(
        { error: "Too many password reset requests. Try again later." },
        {
          status: 429,
          headers: { "Retry-After": String(Math.ceil(rate.reset / 1000)) },
        }
      );
    }

    const { email } = await req.json();
    const normalizedEmail = typeof email === "string" ? email.trim().toLowerCase() : "";

    if (!validateEmail(normalizedEmail)) {
      return NextResponse.json({ success: true }, { status: 200 });
    }

    const user = await db.user.findUnique({ where: { email: normalizedEmail } });

    if (user) {
      const token = generateSecureToken(32);
      const hashedToken = hashToken(token);
      const expiresAt = new Date(Date.now() + 60 * 60 * 1000);

      await db.passwordResetToken.create({
        data: {
          hashedToken,
          userId: user.id,
          expiresAt,
          used: false,
        },
      });

      const baseUrl = (process.env.NEXTAUTH_URL || "http://localhost:3000").replace(/\/$/, "");
      const resetUrl = `${baseUrl}/auth/reset-password/${token}`;
      console.info(`Password reset link for ${normalizedEmail}: ${resetUrl}`);
    }

    return NextResponse.json(
      { success: true, message: "If that email exists, a reset link has been sent." },
      { status: 200 }
    );
  } catch (error) {
    console.error("Forgot password error:", error);
    return NextResponse.json({ error: "Unable to process request." }, { status: 500 });
  }
}
