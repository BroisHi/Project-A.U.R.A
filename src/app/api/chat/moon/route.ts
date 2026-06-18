import { NextRequest, NextResponse } from "next/server";
import { getClientIp, rateLimit } from "@/lib/security";
import { groqClient, getSystemPrompt } from "@/lib/gemini";
import { checkContentSafety, REFUSAL_RESPONSES } from "@/lib/moderation";
import { getUserLocation } from "@/lib/location";
import { db } from "@/lib/db";
import { auth } from "@/lib/auth";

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

    const { message, mode = "moon", conversationId, history } = await request.json();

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

    // Check user session for authenticated requests
    const session = await auth();
    const userEmail = session?.user?.email;

    // Self-healing database check: ensure preferences column exists in User table
    if (userEmail) {
      try {
        await db.$executeRawUnsafe(`ALTER TABLE "User" ADD COLUMN IF NOT EXISTS "preferences" TEXT`);
      } catch (err) {
        console.error("Error ensuring preferences column exists:", err);
      }
    }

    // Fetch user preferences if authenticated
    let userPreferences = "";
    if (userEmail) {
      try {
        const result = await db.$queryRaw<{ preferences: string | null }[]>`
          SELECT "preferences" FROM "User" WHERE "email" = ${userEmail} LIMIT 1
        `;
        if (result && result.length > 0 && result[0].preferences) {
          userPreferences = result[0].preferences;
        }
      } catch (err) {
        console.error("Error fetching user preferences:", err);
      }
    }

    // Load conversation history for context
    let historyMessages: { role: "user" | "assistant"; content: string }[] = [];

    if (userEmail && conversationId) {
      try {
        const dbMessages = await db.message.findMany({
          where: { conversationId },
          orderBy: { createdAt: "desc" },
          take: 15,
        });
        historyMessages = dbMessages.reverse().map((msg) => ({
          role: msg.role === "user" ? "user" : "assistant",
          content: msg.content,
        }));
      } catch (err) {
        console.error("Error fetching conversation history:", err);
      }
    } else if (history && Array.isArray(history)) {
      // Guest mode or fallback history
      historyMessages = history.map((msg: any) => ({
        role: msg.role === "user" ? "user" : "assistant",
        content: msg.content,
      }));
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

    const baseSystemPrompt = getSystemPrompt(mode as "moon" | "chen");
    let finalSystemPrompt = `${baseSystemPrompt}\n\n${locationContext}`;

    if (userPreferences) {
      finalSystemPrompt += `\n\n[USER PROFILE & PREFERENCES]\nThe user has the following remembered preferences, likes, dislikes, and characteristics:\n${userPreferences}\nUse these to personalize your responses. Do not explicitly state you are reading this from a profile unless asked; just naturally align your recommendations and tone.`;
    }

    const completion = await groqClient.chat.completions.create({
      model: "llama-3.3-70b-versatile",
      messages: [
        {
          role: "system",
          content: finalSystemPrompt,
        },
        ...historyMessages,
        {
          role: "user",
          content: message,
        },
      ],
      max_tokens: 1024,
      temperature: 0.7,
    });

    const text = completion.choices[0]?.message?.content || "I apologize, I could not process that request.";

    // Asynchronously or synchronously extract/update user preferences if authenticated
    if (userEmail) {
      try {
        const currentPrefs = userPreferences || "No preferences recorded yet.";
        const extractionPrompt = `You are a user profile and memory assistant.
Analyze the user's new message and the current profile, and determine if the user has shared any new preferences, likes, dislikes, hobbies, interests, or personal facts about themselves.
If so, update the profile to include them. If the new message contradicts the existing profile, update it to reflect the new information.
Keep the profile as a concise list of bullet points (maximum 10 key points).
If the user's message does not contain any new personal information or preferences, output the current profile exactly.

Current Profile:
${currentPrefs}

User's New Message:
"${message}"

Output ONLY the updated profile (as bullet points) with no other text, commentary, or explanation.`;

        const extractionCompletion = await groqClient.chat.completions.create({
          model: "llama-3.3-70b-versatile",
          messages: [
            {
              role: "system",
              content: "You are a precise utility that extracts and updates user profile preferences.",
            },
            {
              role: "user",
              content: extractionPrompt,
            },
          ],
          max_tokens: 300,
          temperature: 0.1,
        });

        const newPrefs = extractionCompletion.choices[0]?.message?.content?.trim();
        if (newPrefs && newPrefs !== currentPrefs) {
          await db.$executeRaw`
            UPDATE "User" SET "preferences" = ${newPrefs} WHERE "email" = ${userEmail}
          `;
        }
      } catch (err) {
        console.error("Error updating user preferences:", err);
      }
    }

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
