import { NextRequest, NextResponse } from "next/server";
import { getClientIp, rateLimit } from "@/lib/security";
import { groqClient, getSystemPrompt } from "@/lib/gemini";
import { checkContentSafety, REFUSAL_RESPONSES } from "@/lib/moderation";
import { getUserLocation } from "@/lib/location";

const ALLOWED_MODES = ["moon", "chen"] as const;

export async function POST(request: NextRequest) {
  try {
    const ip = getClientIp(request)
    const rate = rateLimit(`chat:${ip}`, 20, 60 * 1000)
    if (!rate.allowed) {
      return NextResponse.json(
        { error: "Too many requests. Slow down and try again." },
        {
          status: 429,
          headers: { "Retry-After": String(Math.ceil(rate.reset / 1000)) },
        }
      )
    }

    const { message, mode = "moon" } = await request.json();

    if (!message || typeof message !== "string" || message.trim().length === 0) {
      return NextResponse.json(
        { error: "Invalid message format" },
        { status: 400 }
      );
    }

    if (message.length > 2000) {
      return NextResponse.json(
        { error: "Message exceeds maximum length." },
        { status: 400 }
      );
    }

    if (!ALLOWED_MODES.includes(mode as typeof ALLOWED_MODES[number])) {
      return NextResponse.json(
        { error: "Invalid mode." },
        { status: 400 }
      );
    }

    // Safety checks
    const safety = await checkContentSafety(message);
    if (!safety.allowed) {
      const refusal = REFUSAL_RESPONSES[mode as "moon" | "chen"][safety.category as "personality" | "illegal"];
      return NextResponse.json({
        message: refusal,
        mode,
        timestamp: new Date().toISOString(),
      });
    }

    const locationData = await getUserLocation(ip);
    const localTime = new Date().toLocaleString("en-US", {
      timeZone: locationData.timezone || undefined,
      dateStyle: "full",
      timeStyle: "medium",
    });

    const locationContext = `
[ENVIRONMENT & USER LOCATION CONTEXT]
- Current Local Date & Time: ${localTime}
- User Location: ${locationData.city}, ${locationData.regionName}, ${locationData.country}
- Timezone: ${locationData.timezone}
- Instructions: Use this context to answer queries about the current time, date, location, holidays, or weather. If asked about the weather, note that you know their location but do not have live access to current temperature sensors.
`;

    const systemPrompt = getSystemPrompt(mode as "moon" | "chen");
    const finalSystemPrompt = `${systemPrompt}\n\n${locationContext}`;

    const completion = await groqClient.chat.completions.create({
      model: "llama-3.3-70b-versatile",
      messages: [
        {
          role: "system",
          content: finalSystemPrompt,
        },
        {
          role: "user",
          content: message,
        },
      ],
      max_tokens: 1024,
      temperature: 0.7,
    });

    const text = completion.choices[0]?.message?.content || "I apologize, I could not process that request.";

    return NextResponse.json({
      message: text,
      mode,
      timestamp: new Date().toISOString(),
    });

  } catch (error) {
    console.error("Chat API error:", error);
    return NextResponse.json(
      { error: "Failed to process request" },
      { status: 500 }
    );
  }
}
